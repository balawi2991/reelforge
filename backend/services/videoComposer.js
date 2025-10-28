import ffmpeg from 'fluent-ffmpeg';
import fs from 'fs';
import path from 'path';
import axios from 'axios';
import { exec } from 'child_process';
import { promisify } from 'util';

const fsPromises = fs.promises;
const execPromise = promisify(exec);

const STORAGE_PATH = process.env.STORAGE_PATH || './storage';

/**
 * Map interval-based assets to scenes based on timing
 */
function mapAssetsToScenes(scenes, intervalAssets, imageIntervals) {
  const sceneAssets = [];
  
  let sceneStartTime = 0;
  for (let sceneIndex = 0; sceneIndex < scenes.length; sceneIndex++) {
    const scene = scenes[sceneIndex];
    const sceneMidpoint = sceneStartTime + (scene.estDurationSec / 2);
    
    // Find which interval this scene belongs to
    let intervalIndex = 0;
    for (let i = 0; i < imageIntervals.length; i++) {
      if (sceneMidpoint >= imageIntervals[i].startTime && sceneMidpoint < imageIntervals[i].endTime) {
        intervalIndex = i;
        break;
      }
    }
    
    // Use the asset from the matching interval
    sceneAssets.push(intervalAssets[intervalIndex]);
    sceneStartTime += scene.estDurationSec;
  }
  
  console.log(`✅ Mapped ${intervalAssets.length} interval assets to ${scenes.length} scenes`);
  return sceneAssets;
}

// Caption styles
const CAPTION_STYLES = {
  tiktok: "FontName=Arial Black,FontSize=32,Bold=1,PrimaryColour=&HFFFFFF,OutlineColour=&H000000,Outline=4,Alignment=2,MarginV=100",
  youtube: "FontName=Roboto,FontSize=28,PrimaryColour=&HFFFFFF,BackColour=&H80000000,BorderStyle=4,Alignment=2,MarginV=80",
  minimal: "FontName=Helvetica,FontSize=24,PrimaryColour=&HFFFFFF,OutlineColour=&H000000,Outline=2,Alignment=2,MarginV=70"
};

// Set FFmpeg path if provided
if (process.env.FFMPEG_PATH) {
  ffmpeg.setFfmpegPath(process.env.FFMPEG_PATH);
}

export async function downloadAsset(url, filename) {
  const filepath = path.join(STORAGE_PATH, 'temp', filename);
  await fsPromises.mkdir(path.dirname(filepath), { recursive: true });

  const response = await axios({
    url,
    method: 'GET',
    responseType: 'stream',
    timeout: 30000,
  });

  const writer = fs.createWriteStream(filepath);
  response.data.pipe(writer);

  return new Promise((resolve, reject) => {
    writer.on('finish', () => resolve(filepath));
    writer.on('error', reject);
  });
}

export async function composeVideo(job, scenes, intervalAssets, srtPath, audioPath, wordTimestamps = null, imageIntervals = null) {
  const outputPath = path.join(STORAGE_PATH, 'outputs', `${job.id}.mp4`);
  await fsPromises.mkdir(path.dirname(outputPath), { recursive: true });

  console.log('🎬 Creating video for job:', job.id);
  
  // Map interval assets to scenes if intervals are provided
  let sceneAssets;
  if (imageIntervals && imageIntervals.length > 0) {
    console.log(`📊 Mapping ${intervalAssets.length} interval assets to ${scenes.length} scenes`);
    sceneAssets = mapAssetsToScenes(scenes, intervalAssets, imageIntervals);
  } else {
    // Legacy: direct scene-to-asset mapping
    sceneAssets = intervalAssets;
  }
  
  console.log(`📊 Scenes: ${scenes.length} | Assets: ${sceneAssets.length} | Audio: ${!!audioPath}`);
  
  try {
    // Download unique assets only (avoid duplicates)
    const assetCache = new Map(); // URL → {filepath, asset}
    const downloadedAssets = [];
    
    // First pass: identify unique assets
    const uniqueUrls = new Set();
    sceneAssets.forEach(asset => {
      if (asset && asset.url) {
        uniqueUrls.add(asset.url);
      }
    });
    
    console.log(`📥 Downloading ${uniqueUrls.size} unique assets for ${scenes.length} scenes`);
    
    // Second pass: download and map to scenes
    let downloadCount = 0;
    let cacheHits = 0;
    
    for (let i = 0; i < Math.min(scenes.length, sceneAssets.length); i++) {
      const asset = sceneAssets[i];
      if (asset && asset.url) {
        try {
          // Check if already downloaded
          if (assetCache.has(asset.url)) {
            const cached = assetCache.get(asset.url);
            downloadedAssets.push({
              path: cached.filepath,
              type: asset.type,
              duration: scenes[i].estDurationSec,
              text: scenes[i].text,
            });
            cacheHits++;
            console.log(`♻️  Scene ${i + 1}/${scenes.length}: Using cached ${asset.type} (cache hit #${cacheHits})`);
          } else {
            // Download new asset
            downloadCount++;
            console.log(`📥 Scene ${i + 1}/${scenes.length}: Downloading ${asset.type} (${downloadCount}/${uniqueUrls.size})`);
            const ext = asset.type === 'video' ? 'mp4' : 'jpg';
            const filename = `scene_${job.id}_${i}.${ext}`;
            const filepath = await downloadAsset(asset.url, filename);
            
            assetCache.set(asset.url, { filepath, asset });
            downloadedAssets.push({
              path: filepath,
              type: asset.type,
              duration: scenes[i].estDurationSec,
              text: scenes[i].text,
            });
            console.log(`✅ Downloaded: ${filename}`);
          }
        } catch (error) {
          console.error(`❌ Failed to download asset ${i}:`, error.message);
          downloadedAssets.push(null);
        }
      } else {
        downloadedAssets.push(null);
      }
    }
    
    // Check if we have any assets
    const validAssets = downloadedAssets.filter(a => a !== null);
    if (validAssets.length === 0) {
      console.log('⚠️ No assets downloaded, using solid color fallback');
      return await createSimpleVideo(job, scenes, audioPath, outputPath);
    }
    
    // Compose video from assets
    console.log(`🎬 Composing video from ${validAssets.length} assets`);
    await composeFromAssets(job, scenes, downloadedAssets, audioPath, srtPath, outputPath, wordTimestamps);
    
    // Clean up
    for (const asset of downloadedAssets) {
      if (asset) {
        await fsPromises.unlink(asset.path).catch(() => {});
      }
    }
    
    console.log('✅ Video composition complete:', outputPath);
    return outputPath;
  } catch (error) {
    console.error('❌ Video composition error:', error);
    throw new Error('RENDER_FAIL');
  }
}

async function composeFromAssets(job, scenes, assets, audioPath, srtPath, outputPath, wordTimestamps = null) {
  const processedClips = [];
  
  // Process each asset
  for (let i = 0; i < assets.length; i++) {
    const asset = assets[i];
    if (!asset) continue;
    
    const clipPath = path.join(STORAGE_PATH, 'temp', `clip_${job.id}_${i}.mp4`);
    console.log(`🎞️ Processing clip ${i + 1}/${assets.length}: ${asset.type} - ${asset.duration}s`);
    
    if (asset.type === 'image') {
      // For images: convert to raw frames first to avoid FFmpeg 8.0 bug
      try {
        const absoluteInputPath = path.resolve(asset.path);
        const absoluteOutputPath = path.resolve(clipPath);
        
        // Two-step process: 1) Create raw video 2) Encode
        const rawPath = path.join(STORAGE_PATH, 'temp', `raw_${job.id}_${i}.yuv`);
        
        // Step 1: Convert image to raw frames with high-quality upscaling
        const step1Cmd = `ffmpeg -loop 1 -i "${absoluteInputPath}" -vf "scale=1080:1920:force_original_aspect_ratio=increase:flags=lanczos,crop=1080:1920" -t ${asset.duration} -r 25 -f rawvideo -pix_fmt yuv420p -y "${rawPath}"`;
        
        console.log(`🎬 Processing image ${i + 1} (step 1/2 - upscaling to 1080×1920)...`);
        await execPromise(step1Cmd, { maxBuffer: 50 * 1024 * 1024 });
        
        // Step 2: Encode raw to MP4
        const step2Cmd = `ffmpeg -f rawvideo -pix_fmt yuv420p -s 1080x1920 -r 25 -i "${rawPath}" -c:v libx264 -preset ultrafast -crf 23 -an -y "${absoluteOutputPath}"`;
        
        console.log(`🎬 Processing image ${i + 1} (step 2/2)...`);
        await execPromise(step2Cmd, { maxBuffer: 50 * 1024 * 1024 });
        
        // Cleanup raw file
        await fsPromises.unlink(rawPath).catch(() => {});
        
        console.log(`✅ Clip ${i + 1} processed: ${clipPath}`);
        processedClips.push(clipPath);
      } catch (error) {
        console.error(`❌ Clip ${i + 1} error:`, error.message);
        throw error;
      }
    } else {
      // For videos: use fluent-ffmpeg (works fine)
      await new Promise((resolve, reject) => {
        const cmd = ffmpeg(asset.path);
        
        const filters = [
          'scale=1080:1920:force_original_aspect_ratio=increase',
          'crop=1080:1920'
        ];
        
        cmd
          .videoFilters(filters)
          .duration(asset.duration)
          .outputOptions([
            '-c:v', 'libx264',
            '-preset', 'ultrafast',
            '-crf', '23',
            '-pix_fmt', 'yuv420p',
            '-an'
          ])
          .output(clipPath)
          .on('end', () => {
            console.log(`✅ Clip ${i + 1} processed: ${clipPath}`);
            processedClips.push(clipPath);
            resolve();
          })
          .on('error', (err) => {
            console.error(`❌ Clip ${i + 1} error:`, err.message);
            reject(err);
          })
          .run();
      });
    }
  }
  
  // Concat clips with smooth transitions
  // Note: Images are now grouped (7-10s each), so transitions are less frequent
  const concatFile = path.join(STORAGE_PATH, 'temp', `concat_${job.id}.txt`);
  // Convert to absolute paths and use forward slashes for FFmpeg
  const concatContent = processedClips.map(p => {
    const absolutePath = path.resolve(p);
    return `file '${absolutePath.replace(/\\/g, '/')}'`;
  }).join('\n');
  await fsPromises.writeFile(concatFile, concatContent);
  console.log(`📝 Concat file created: ${concatFile}`);
  console.log(`📝 Concat content:\n${concatContent}`);
  
  // Check if captions are enabled
  const captionsEnabled = job.captions !== false; // default true
  const captionStyle = job.captionStyle || 'tiktok';
  
  // Concat clips first (without captions)
  const tempOutputPath = path.join(STORAGE_PATH, 'temp', `temp_${job.id}.mp4`);
  
  await new Promise((resolve, reject) => {
    const absoluteConcatFile = path.resolve(concatFile);
    const absoluteAudioPath = audioPath ? path.resolve(audioPath) : null;
    const absoluteTempOutput = path.resolve(tempOutputPath);
    
    // Build command WITHOUT captions first
    let ffmpegCmd = `ffmpeg -f concat -safe 0 -i "${absoluteConcatFile}"`;
    
    if (absoluteAudioPath) {
      ffmpegCmd += ` -i "${absoluteAudioPath}"`;
    }
    
    ffmpegCmd += ` -c:v libx264 -preset ultrafast -crf 23 -pix_fmt yuv420p`;
    
    if (absoluteAudioPath) {
      ffmpegCmd += ` -c:a aac -b:a 128k`;
    }
    
    ffmpegCmd += ` -movflags +faststart -y "${absoluteTempOutput}"`;
    
    console.log('🎬 FFmpeg concat command (step 1/2):', ffmpegCmd.substring(0, 200) + '...');
    
    exec(ffmpegCmd, (error, stdout, stderr) => {
      if (error) {
        console.error('❌ Concat error:', error.message);
        reject(error);
      } else {
        console.log('✅ Concat complete (step 1/2)');
        fsPromises.unlink(concatFile).catch(() => {});
        processedClips.forEach(p => fsPromises.unlink(p).catch(() => {}));
        resolve();
      }
    });
  });
  
  // Add captions using fluent-ffmpeg (better Windows support)
  if (captionsEnabled && srtPath) {
    console.log(`📝 Adding captions with style: ${captionStyle} (step 2/2)`);
    
    // Convert SRT to ASS with styling
    const srtContent = await fsPromises.readFile(srtPath, 'utf-8');
    const assContent = srtToAss(srtContent, captionStyle, wordTimestamps);
    const assPath = srtPath.replace('.srt', '.ass');
    await fsPromises.writeFile(assPath, assContent, 'utf-8');
    console.log(`📝 ASS file created with ${captionStyle} style`);
    
    await new Promise((resolve, reject) => {
      ffmpeg(tempOutputPath)
        .outputOptions([
          `-vf subtitles=${assPath.replace(/\\/g, '/')}`,
          '-c:a copy'
        ])
        .output(outputPath)
        .on('end', () => {
          console.log('✅ Captions added (step 2/2)');
          fsPromises.unlink(tempOutputPath).catch(() => {});
          fsPromises.unlink(assPath).catch(() => {});
          resolve();
        })
        .on('error', (err) => {
          console.error('❌ Captions error:', err.message);
          console.log('⚠️ Falling back to video without captions');
          // Fallback: use video without captions
          fs.renameSync(tempOutputPath, outputPath);
          resolve();
        })
        .run();
    });
  } else {
    // No captions: just rename temp to final
    await fsPromises.rename(tempOutputPath, outputPath);
  }
}

async function createSimpleVideo(job, scenes, audioPath, outputPath) {
  const duration = Math.min(job.lengthSec || 45, 60);
  
  return new Promise((resolve, reject) => {
    const cmd = ffmpeg();
    
    // Use lavfi input for solid color video
    cmd
      .input(`color=c=#6366f1:s=1080x1920:d=${duration}`)
      .inputOptions(['-f', 'lavfi']);
    
    if (audioPath) {
      cmd.input(audioPath);
      cmd.outputOptions(['-c:a', 'aac', '-b:a', '128k', '-shortest']);
    }
    
    cmd
      .outputOptions([
        '-c:v', 'libx264',
        '-preset', 'ultrafast',
        '-crf', '23',
        '-pix_fmt', 'yuv420p',
        '-movflags', '+faststart'
      ])
      .output(outputPath)
      .on('end', () => resolve(outputPath))
      .on('error', reject)
      .run();
  });
}

export async function generateThumbnail(videoPath, jobId) {
  const thumbnailPath = path.join(STORAGE_PATH, 'thumbnails', `${jobId}.jpg`);
  await fsPromises.mkdir(path.dirname(thumbnailPath), { recursive: true });

  return new Promise((resolve, reject) => {
    ffmpeg(videoPath)
      .screenshots({
        timestamps: ['00:00:01'],
        filename: `${jobId}.jpg`,
        folder: path.join(STORAGE_PATH, 'thumbnails'),
        size: '1080x1920',
      })
      .on('end', () => {
        console.log('✅ Thumbnail generated:', thumbnailPath);
        resolve(thumbnailPath);
      })
      .on('error', reject);
  });
}

export async function createSRTFile(srtContent, jobId) {
  const srtPath = path.join(STORAGE_PATH, 'temp', `${jobId}.srt`);
  await fsPromises.mkdir(path.dirname(srtPath), { recursive: true });
  await fsPromises.writeFile(srtPath, srtContent, 'utf-8');
  return srtPath;
}

// Generate Devin style with word timestamps - FIXED position, perfect sync!
// IMPROVED: Precise timing with floor instead of round
function generateDevinWithTimestamps(words, styleConfig, assHeader) {
  let ass = assHeader;
  
  const wordsPerLine = 6; // Max 6 words per line
  const maxLines = 3; // Max 3 lines
  const wordsPerGroup = wordsPerLine * maxLines; // 18 words total
  
  // Group words into chunks (max 18 words = 3 lines × 6 words)
  for (let i = 0; i < words.length; i += wordsPerGroup) {
    const group = words.slice(i, Math.min(i + wordsPerGroup, words.length));
    
    if (group.length === 0) continue;
    
    // Calculate group timing
    const groupStart = group[0].start;
    const groupEnd = group[group.length - 1].end;
    
    // Build text with ALL words, using \alpha for timing
    let devinText = '';
    
    for (let w = 0; w < group.length; w++) {
      const wordObj = group[w];
      const wordText = wordObj.word.toUpperCase(); // ALL CAPS
      
      // Calculate timing relative to group start (in milliseconds)
      // Use floor for precise timing (no rounding up)
      const wordStartMs = Math.floor((wordObj.start - groupStart) * 1000);
      const wordEndMs = Math.floor((wordObj.end - groupStart) * 1000);
      const fadeInDuration = Math.min(50, wordEndMs - wordStartMs); // Max 50ms fade
      
      // Add line break every 6 words
      if (w > 0 && w % wordsPerLine === 0) {
        devinText += '\\N';
      }
      
      // Each word starts invisible then becomes visible at its exact time
      if (w === 0) {
        // First word: visible from start
        devinText += `${wordText} `;
      } else {
        // Other words: invisible until their time, then quick fade in
        // Using precise timing with floor instead of round
        devinText += `{\\alpha&HFF&\\t(${wordStartMs},${wordStartMs + fadeInDuration},\\alpha&H00&)}${wordText} `;
      }
    }
    
    // ONE dialogue for the entire group - FIXED position!
    ass += `Dialogue: 0,${formatAssTime(groupStart)},${formatAssTime(groupEnd)},Default,,0,0,0,,${devinText.trim()}\n`;
  }
  
  return ass;
}

// Generate Progressive Karaoke style captions - ONE dialogue with \k tags!
// IMPROVED: Fewer words, bigger font, precise timing
function generateProgressiveKaraoke(words, styleConfig, assHeader) {
  let ass = assHeader;
  
  // OPTIMIZED: Fewer words for better readability
  const wordsPerLine = 3; // Reduced from 6 to 3
  const maxLines = 1; // Single line for clarity (TikTok style)
  const wordsPerGroup = wordsPerLine * maxLines; // 3 words total
  
  // Group words into chunks (max 3 words = 1 line × 3 words)
  for (let i = 0; i < words.length; i += wordsPerGroup) {
    const group = words.slice(i, Math.min(i + wordsPerGroup, words.length));
    
    if (group.length === 0) continue;
    
    // Calculate group timing
    const groupStart = group[0].start;
    const groupEnd = group[group.length - 1].end;
    
    // Build karaoke text with COMBO timing optimization
    let karaokeText = '';
    let currentTime = 0; // Track cumulative time in centiseconds
    
    // COMBO SETTINGS
    const PRE_HIGHLIGHT_OFFSET = 3; // 30ms before speech (in centiseconds)
    const DURATION_EXTENSION = 5;   // 50ms after speech (in centiseconds)
    const FADE_IN_DURATION = 15;    // 15ms smooth fade-in
    
    for (let w = 0; w < group.length; w++) {
      const wordObj = group[w];
      const wordText = wordObj.word;
      
      // Calculate exact timing in centiseconds (1/100 second)
      const originalStartCs = Math.floor((wordObj.start - groupStart) * 100);
      const originalEndCs = Math.floor((wordObj.end - groupStart) * 100);
      
      // COMBO FIX 1: Pre-highlight offset (start earlier)
      const adjustedStartCs = Math.max(0, originalStartCs - PRE_HIGHLIGHT_OFFSET);
      
      // COMBO FIX 2: Extend duration (end later)
      const adjustedEndCs = originalEndCs + DURATION_EXTENSION;
      const wordDurationCs = Math.max(10, adjustedEndCs - adjustedStartCs);
      
      // Add line break after wordsPerLine words
      if (w === wordsPerLine && group.length > wordsPerLine) {
        karaokeText += '\\N'; // Line break in ASS
      }
      
      // Add wait time if there's a gap between words
      const waitTime = adjustedStartCs - currentTime;
      if (waitTime > 0) {
        // Invisible wait period (no text, just timing)
        karaokeText += `{\\k${waitTime}}`;
      }
      
      // COMBO FIX 3: Smooth fade-in + karaoke effect
      // \t creates smooth transition, \k handles karaoke timing
      karaokeText += `{\\t(0,${FADE_IN_DURATION},\\alpha&H00&)\\k${wordDurationCs}}${wordText} `;
      
      // Update current time to end of this word
      currentTime = adjustedEndCs;
    }
    
    // ONE dialogue line for the entire group!
    // The \k tags handle the color transitions automatically
    ass += `Dialogue: 0,${formatAssTime(groupStart)},${formatAssTime(groupEnd)},Default,,0,0,0,,${karaokeText.trim()}\n`;
  }
  
  return ass;
}

// Convert SRT to ASS with styling and word highlighting
function srtToAss(srtContent, style = 'tiktok', wordTimestamps = null) {
  const styles = {
    tiktok: {
      fontname: 'Arial Black',
      fontsize: 78,               // Increased from 36 to 78 (+117% bigger!)
      bold: -1,
      italic: 0,
      primaryColour: '&HFFFFFF',      // White
      highlightColour: '&H00D7FF',    // Cyan highlight
      outlineColour: '&H000000',      // Black outline
      outline: 7,                 // Thicker outline (from 4 to 7)
      shadow: 2,                  // Added shadow for depth
      alignment: 2,               // Bottom center
      marginV: 120,               // Slightly more margin (from 100)
      spacing: 1                  // Letter spacing for readability
    },
    devin: {
      fontname: 'Arial Black',  // Bold sans (widely available)
      fontsize: 120,            // Large but fits screen (was 160)
      bold: -1,                 // Extra bold
      italic: 0,
      primaryColour: '&HFFFFFF',      // Pure white
      highlightColour: '&HFFFFFF',    // White (no color change)
      outlineColour: '&H000000',      // Black stroke
      outline: 10,              // Thick stroke (8-12px)
      alignment: 5,             // Center middle
      marginV: 0,
      marginL: 80,              // Safety margin
      marginR: 80,
      spacing: 1,               // Letter spacing +1 (was 2)
      uppercase: true           // ALL CAPS flag
    },
    minimal: {
      fontname: 'Helvetica',
      fontsize: 28,
      bold: 0,
      italic: 0,
      primaryColour: '&HFFFFFF',
      highlightColour: '&H00D7FF',
      outlineColour: '&H000000',
      outline: 2,
      alignment: 2,
      marginV: 70
    },
    karaoke: {
      fontname: 'Arial Black',
      fontsize: 96,               // Increased from 72 to 96 (33% bigger!)
      bold: -1,
      italic: 0,                  // No italic for better readability
      primaryColour: '&HFFFFFF',      // White (after karaoke)
      secondaryColour: '&H00FFFF',    // Yellow (during karaoke) - BGR format
      highlightColour: '&H00FFFF',    // Yellow for reference
      outlineColour: '&H000000',      // Black outline
      outline: 8,                 // Thicker outline (from 6 to 8)
      alignment: 5,               // Center middle
      marginV: 0,
      marginL: 60,                // Slightly more margin
      marginR: 60,
      spacing: 2                  // Letter spacing for better readability
    }
  };

  const s = styles[style] || styles.tiktok;

  // ASS header - SecondaryColour is used for karaoke effect
  let ass = `[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Default,${s.fontname},${s.fontsize},${s.primaryColour},${s.secondaryColour || '&H000000FF'},${s.outlineColour},${s.backColour || '&H00000000'},${s.bold},0,0,0,100,100,${s.spacing || 0},0,1,${s.outline},0,${s.alignment},${s.marginL || 10},${s.marginR || 10},${s.marginV},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
`;

  // Check if we should use word timestamps for perfect sync
  const useWordTimestamps = (style === 'karaoke' || style === 'devin') && wordTimestamps && wordTimestamps.length > 0;
  
  if (useWordTimestamps) {
    if (style === 'karaoke') {
      // Progressive Karaoke: Use word timestamps for perfect sync
      return generateProgressiveKaraoke(wordTimestamps, s, ass);
    } else if (style === 'devin') {
      // Devin with word timestamps: Perfect sync!
      return generateDevinWithTimestamps(wordTimestamps, s, ass);
    }
  }
  
  // Parse SRT and convert to ASS
  const lines = srtContent.trim().split('\n');
  let i = 0;
  
  // Check if word-by-word animation should be enabled
  const useWordByWord = style === 'tiktok' || style === 'devin';
  
  while (i < lines.length) {
    // Skip subtitle number
    if (lines[i].match(/^\d+$/)) {
      i++;
      
      // Parse timestamp
      if (i < lines.length && lines[i].includes('-->')) {
        const [start, end] = lines[i].split('-->').map(t => t.trim());
        const startTime = srtTimeToAss(start);
        const endTime = srtTimeToAss(end);
        const duration = parseTime(end) - parseTime(start);
        i++;
        
        // Get text (may be multiple lines)
        let text = '';
        while (i < lines.length && lines[i].trim() !== '') {
          if (text) text += ' ';
          text += lines[i].trim();
          i++;
        }
        
        if (text) {
          // Convert to uppercase if needed
          if (s.uppercase) {
            text = text.toUpperCase();
          }
          
          if (style === 'devin') {
            // Devin: Word-by-word build-up with FIXED position
            const words = text.split(/\s+/).filter(w => w.length > 0);
            const wordDuration = duration / words.length;
            
            // Max 18 words (3 lines × 6 words)
            const maxWords = 18;
            const displayWords = words.slice(0, maxWords);
            
            // ONE dialogue with ALL words
            // Words appear one by one using \alpha (transparency) tags
            let devinText = '';
            
            for (let w = 0; w < displayWords.length; w++) {
              const wordStartMs = Math.round(w * wordDuration * 1000);
              const word = displayWords[w];
              
              // Add line break every 6 words
              if (w > 0 && w % 6 === 0) {
                devinText += '\\N';
              }
              
              // Each word starts invisible (alpha=FF) then becomes visible (alpha=00) at its time
              // \t(start,end,\alpha) = transform alpha from FF to 00
              if (w === 0) {
                // First word: visible from start
                devinText += `${word} `;
              } else {
                // Other words: invisible until their time, then instant fade in
                devinText += `{\\alpha&HFF&\\t(${wordStartMs},${wordStartMs + 1},\\alpha&H00&)}${word} `;
              }
            }
            
            // ONE dialogue for entire caption - text position is FIXED!
            ass += `Dialogue: 0,${startTime},${endTime},Default,,0,0,0,,${devinText.trim()}\n`;
          } else if (style === 'tiktok') {
            // TikTok: Word-by-word highlighting (separate dialogues)
            const words = text.split(/\s+/).filter(w => w.length > 0);
            const wordDuration = duration / words.length;
            const maxWords = 4;
            const displayWords = words.slice(0, maxWords);
            
            for (let w = 0; w < displayWords.length; w++) {
              const wordStart = parseTime(start) + (w * wordDuration);
              const wordEnd = wordStart + wordDuration;
              
              let highlightedText = displayWords.map((word, idx) => {
                if (idx === w) {
                  return `{\\c${s.highlightColour}&\\fscx110\\fscy110}${word}{\\c${s.primaryColour}&\\fscx100\\fscy100}`;
                } else {
                  return `{\\alpha&H40&}${word}{\\alpha&H00&}`;
                }
              }).join(' ');
              
              ass += `Dialogue: 0,${formatAssTime(wordStart)},${formatAssTime(wordEnd)},Default,,0,0,0,,${highlightedText}\n`;
            }
          } else {
            // Minimal style: Simple full-line captions
            ass += `Dialogue: 0,${startTime},${endTime},Default,,0,0,0,,${text}\n`;
          }
        }
      }
    }
    i++;
  }

  return ass;
}

// Parse time string to seconds
function parseTime(timeStr) {
  const match = timeStr.match(/(\d{2}):(\d{2}):(\d{2}),(\d{3})/);
  if (!match) return 0;
  const [, h, m, s, ms] = match;
  return parseInt(h) * 3600 + parseInt(m) * 60 + parseInt(s) + parseInt(ms) / 1000;
}

// Format seconds to ASS time format
function formatAssTime(seconds) {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const cs = Math.floor((seconds % 1) * 100);
  return `${h}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}.${cs.toString().padStart(2, '0')}`;
}

// Convert SRT timestamp to ASS format
function srtTimeToAss(srtTime) {
  // SRT: 00:00:01,500 -> ASS: 0:00:01.50
  const match = srtTime.match(/(\d{2}):(\d{2}):(\d{2}),(\d{3})/);
  if (!match) return '0:00:00.00';
  
  const [, h, m, s, ms] = match;
  const hours = parseInt(h);
  const centiseconds = Math.floor(parseInt(ms) / 10);
  
  return `${hours}:${m}:${s}.${centiseconds.toString().padStart(2, '0')}`;
}
