import db from '../config/database.js';
import { generateScript, generateTitleAndHashtags, extractSceneContext, generateTTS, analyzeMainTopic } from './groq.js';
import { findBestAsset } from './pexels.js';
import { generateMultipleImages } from './picsart.js';
import { planScenes, generateSRT, createImageIntervals } from './scenePlanner.js';
import { composeVideo, generateThumbnail, createSRTFile } from './videoComposer.js';
import { v4 as uuidv4 } from 'uuid';

const activeJobs = new Map();

export async function processJob(jobId) {
  if (activeJobs.has(jobId)) {
    console.log(`Job ${jobId} already processing`);
    return;
  }

  activeJobs.set(jobId, true);

  try {
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);
    if (!job) throw new Error('Job not found');

    // Step 1: Voice generation (Script + TTS)
    updateJob(jobId, { status: 'running', currentStep: 'voice_generation', progress: 10 });
    
    let finalScript = job.text;
    if (job.inputMode === 'prompt') {
      finalScript = await generateScript(job.text, job.lengthSec, job.scriptStyle);
    }

    const scenes = planScenes(finalScript, job.lengthSec);
    const ttsResult = await generateTTS(finalScript, job.voiceId);
    
    // Get word-level timestamps from Gladia STT
    let wordTimestamps = null;
    try {
      const { transcribeAudioWithTimestamps } = await import('./gladia.js');
      const gladiaResult = await transcribeAudioWithTimestamps(ttsResult.audioPath);
      wordTimestamps = gladiaResult.words;
      console.log(`✅ Got ${wordTimestamps.length} word timestamps from Gladia`);
    } catch (error) {
      console.warn('⚠️ Gladia STT failed, using estimated timing:', error.message);
    }
    
    // Adjust scene durations based on actual audio duration
    const totalEstimatedDuration = scenes.reduce((sum, s) => sum + s.estDurationSec, 0);
    const scaleFactor = ttsResult.duration / totalEstimatedDuration;
    
    console.log(`📊 Duration adjustment: estimated=${totalEstimatedDuration.toFixed(2)}s, actual=${ttsResult.duration.toFixed(2)}s, scale=${scaleFactor.toFixed(2)}`);
    
    scenes.forEach(scene => {
      scene.estDurationSec = scene.estDurationSec * scaleFactor;
    });
    
    updateJob(jobId, { progress: 25, finalScript });

    // Step 2: Images generation (B-roll search or AI generation)
    updateJob(jobId, { currentStep: 'images_generation', progress: 30 });
    
    const sceneAssets = [];
    
    if (job.imageSource === 'ai_generated') {
      // TEMPORARY: Using Pexels instead of Picsart to save credits during testing
      console.log('🔍 Using Pexels images (Picsart temporarily disabled for testing)');
      
      // Create time-based intervals (7-10s each)
      const imageIntervals = createImageIntervals(scenes);
      
      // Extract contexts for each interval
      const contexts = [];
      for (let i = 0; i < imageIntervals.length; i++) {
        const interval = imageIntervals[i];
        const combinedText = interval.scenes.map(s => s.text).join(' ');
        const context = await extractSceneContext(combinedText);
        contexts.push(context);
      }
      
      // Use Pexels for each interval (temporary)
      const aiImages = [];
      for (let i = 0; i < imageIntervals.length; i++) {
        const interval = imageIntervals[i];
        const combinedText = interval.scenes.map(s => s.text).join(' ');
        const context = contexts[i];
        
        const asset = await findBestAsset(context, 'stock_images', combinedText, i);
        
        if (asset && asset.primary) {
          aiImages.push(asset.primary);
        } else {
          console.warn(`⚠️ No Pexels image found for interval ${i}`);
          aiImages.push(null);
        }
      }
      
      // ORIGINAL CODE (commented out for testing):
      // const mainTopic = await analyzeMainTopic(finalScript);
      // const intervalScenes = imageIntervals.map(interval => ({
      //   text: interval.scenes.map(s => s.text).join(' '),
      //   estDurationSec: interval.duration
      // }));
      // const aiImages = await generateMultipleImages(intervalScenes, contexts, mainTopic);
      
      // Save interval assets to DB (one asset per interval, not per scene)
      for (let i = 0; i < imageIntervals.length; i++) {
        const interval = imageIntervals[i];
        const image = aiImages[i];
        
        if (image) {
          sceneAssets.push(image);
          
          // Save asset to DB with interval metadata
          db.prepare(`
            INSERT INTO assets (id, jobId, sceneIndex, type, provider, sourceUrl, licenseMeta, selectedRank)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            uuidv4(),
            jobId,
            i, // Use interval index as sceneIndex
            image.type || 'image',
            'Pexels (Testing)', // Updated provider name
            image.url,
            JSON.stringify({ 
              photographer: image.photographer || 'Pexels',
              intervalIndex: i,
              intervalStartTime: interval.startTime,
              intervalEndTime: interval.endTime,
              intervalDuration: interval.duration,
              scenesInInterval: interval.scenes.length
            }),
            0
          );
        } else {
          console.warn(`⚠️ Interval ${i} has no image`);
        }
      }
      
      // Store imageIntervals for video composition
      job.imageIntervals = imageIntervals;
    } else {
      // Pexels images/videos - sequential search
      console.log(`🔍 Using Pexels (${job.imageSource})`);
      
      for (let i = 0; i < scenes.length; i++) {
        const context = await extractSceneContext(scenes[i].text);
        const asset = await findBestAsset(context, job.imageSource, scenes[i].text, i);
        
        if (asset && asset.primary) {
          sceneAssets.push(asset.primary);
          
          // Save asset to DB
          db.prepare(`
            INSERT INTO assets (id, jobId, sceneIndex, type, provider, sourceUrl, licenseMeta, selectedRank)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            uuidv4(),
            jobId,
            i,
            asset.primary.type,
            'Pexels',
            asset.primary.url,
            JSON.stringify({ photographer: asset.primary.photographer }),
            0
          );
        }
      }
    }

    updateJob(jobId, { progress: 50 });

    // Step 3: Subtitle integration
    updateJob(jobId, { currentStep: 'subtitle_integration', progress: 60 });
    
    let srtContent;
    if (wordTimestamps && wordTimestamps.length > 0) {
      // Use Gladia word timestamps for accurate captions
      const { generateSRTFromWords } = await import('./gladia.js');
      srtContent = generateSRTFromWords(wordTimestamps, 4); // 4 words per caption
      console.log('✅ Using Gladia word timestamps for SRT');
    } else {
      // Fallback to estimated timing
      srtContent = generateSRT(scenes);
      console.log('⚠️ Using estimated timing for SRT');
    }
    
    const srtPath = await createSRTFile(srtContent, jobId);
    
    updateJob(jobId, { progress: 70 });

    // Step 4: Finalizing video edits
    updateJob(jobId, { currentStep: 'finalizing_video_edits', progress: 75 });
    
    // Pass imageIntervals if using AI-generated images
    const imageIntervals = job.imageIntervals || null;
    const videoPath = await composeVideo(job, scenes, sceneAssets, srtPath, ttsResult.audioPath, wordTimestamps, imageIntervals);
    const thumbnailPath = await generateThumbnail(videoPath, jobId);

    // Generate metadata
    const metadata = await generateTitleAndHashtags(finalScript);

    // Calculate actual duration
    const totalDuration = scenes.reduce((sum, s) => sum + s.estDurationSec, 0);

    updateJob(jobId, {
      status: 'done',
      progress: 100,
      currentStep: 'finalizing_video_edits',
      outputUrl: `/api/videos/${jobId}.mp4`,
      thumbnailUrl: `/api/thumbnails/${jobId}.jpg`,
      durationSec: Math.round(totalDuration),
      title: metadata.title,
      hashtags: JSON.stringify(metadata.hashtags),
    });

    console.log(`Job ${jobId} completed successfully`);
  } catch (error) {
    console.error(`Job ${jobId} failed:`, error);
    updateJob(jobId, {
      status: 'failed',
      errorCode: error.message,
      errorMessage: getErrorMessage(error.message),
    });
  } finally {
    activeJobs.delete(jobId);
  }
}

function updateJob(jobId, updates) {
  const fields = Object.keys(updates).map((key) => `${key} = ?`).join(', ');
  const values = [...Object.values(updates), Date.now(), jobId];
  
  db.prepare(`UPDATE jobs SET ${fields}, updatedAt = ? WHERE id = ?`).run(...values);
}

function getErrorMessage(errorCode) {
  const messages = {
    LLM_TIMEOUT: 'Script generation timed out — try shorter input or try again.',
    TTS_TIMEOUT: 'Voice generation timed out — try another voice or retry.',
    STOCK_NO_MATCH: 'No strong visuals found — we used neutral visuals for continuity.',
    RENDER_FAIL: 'Something went wrong during rendering — please Retry.',
  };
  return messages[errorCode] || 'An unexpected error occurred. Please try again.';
}

// Start processing jobs in queue
export function startJobQueue() {
  setInterval(() => {
    const queuedJobs = db.prepare('SELECT id FROM jobs WHERE status = ? LIMIT 1').all('queued');
    
    for (const job of queuedJobs) {
      processJob(job.id);
    }
  }, 2000);
}
