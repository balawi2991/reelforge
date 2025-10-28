export function planScenes(script, targetLengthSec) {
  // Split script into sentences
  const sentences = script
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

  const totalWords = script.split(/\s+/).length;
  const wordsPerSecond = 2.5; // Average speaking rate
  const estimatedDuration = totalWords / wordsPerSecond;

  console.log(`📝 Script: ${totalWords} words, estimated ${estimatedDuration.toFixed(1)}s, ${sentences.length} sentences`);

  // Calculate duration per scene (accurate estimation)
  const scenes = sentences.map((text) => {
    const words = text.split(/\s+/).length;
    const duration = words / wordsPerSecond;
    
    return {
      text,
      estDurationSec: duration, // Keep accurate duration
    };
  });

  // Merge very short scenes (< 2s)
  const mergedScenes = [];
  let currentScene = null;

  for (const scene of scenes) {
    if (!currentScene) {
      currentScene = { ...scene };
    } else if (currentScene.estDurationSec < 2) {
      // Merge short scenes
      currentScene.text += ' ' + scene.text;
      currentScene.estDurationSec += scene.estDurationSec;
    } else {
      mergedScenes.push(currentScene);
      currentScene = { ...scene };
    }
  }
  if (currentScene) mergedScenes.push(currentScene);

  // Split overly long scenes (> 10s)
  const finalScenes = [];
  for (const scene of mergedScenes) {
    if (scene.estDurationSec > 10) {
      const words = scene.text.split(/\s+/);
      const numChunks = Math.ceil(scene.estDurationSec / 7); // Split into ~7s chunks
      const wordsPerChunk = Math.ceil(words.length / numChunks);
      
      for (let i = 0; i < numChunks; i++) {
        const chunkWords = words.slice(i * wordsPerChunk, (i + 1) * wordsPerChunk);
        if (chunkWords.length > 0) {
          finalScenes.push({
            text: chunkWords.join(' '),
            estDurationSec: chunkWords.length / wordsPerSecond,
          });
        }
      }
    } else {
      finalScenes.push(scene);
    }
  }

  console.log(`📊 Created ${finalScenes.length} scenes (${finalScenes.reduce((sum, s) => sum + s.estDurationSec, 0).toFixed(1)}s total)`);
  
  return finalScenes;
}

/**
 * Divide video timeline into intervals (7-10s each) for image generation
 * Each interval gets one image based on the context of scenes within it
 */
export function createImageIntervals(scenes) {
  const MIN_INTERVAL = 7;
  const MAX_INTERVAL = 10;
  const AVG_INTERVAL = 8.5; // average of 7-10
  
  // Calculate total video duration
  const totalDuration = scenes.reduce((sum, s) => sum + s.estDurationSec, 0);
  
  // Calculate optimal number of intervals
  const numIntervals = Math.max(2, Math.round(totalDuration / AVG_INTERVAL));
  const optimalDuration = totalDuration / numIntervals;
  
  console.log(`📊 Total: ${totalDuration.toFixed(1)}s → ${numIntervals} intervals (${optimalDuration.toFixed(1)}s each)`);
  
  // Create intervals with optimized distribution
  const intervals = [];
  let currentTime = 0;
  
  for (let i = 0; i < numIntervals; i++) {
    let duration;
    
    // Last interval: use remaining time
    if (i === numIntervals - 1) {
      duration = totalDuration - currentTime;
      
      // If remaining time < MIN_INTERVAL, merge with previous
      if (duration < MIN_INTERVAL && intervals.length > 0) {
        const prevInterval = intervals[intervals.length - 1];
        prevInterval.endTime = totalDuration;
        prevInterval.duration = totalDuration - prevInterval.startTime;
        console.log(`  ⚠️ Last interval too short (${duration.toFixed(1)}s), merged into previous (now ${prevInterval.duration.toFixed(1)}s)`);
        break;
      }
    } else {
      // Use optimal duration with small random variation (±0.5s)
      const variation = (Math.random() - 0.5) * 1.0;
      duration = Math.max(MIN_INTERVAL, Math.min(MAX_INTERVAL, optimalDuration + variation));
    }
    
    const interval = {
      index: i,
      startTime: currentTime,
      endTime: Math.min(currentTime + duration, totalDuration),
      duration: Math.min(duration, totalDuration - currentTime),
      scenes: []
    };
    
    intervals.push(interval);
    currentTime = interval.endTime;
    
    console.log(`  ${i + 1}. ${interval.startTime.toFixed(1)}s-${interval.endTime.toFixed(1)}s (${interval.duration.toFixed(1)}s)`);
  }
  
  // Assign scenes to intervals based on their timing
  let sceneStartTime = 0;
  for (let sceneIdx = 0; sceneIdx < scenes.length; sceneIdx++) {
    const scene = scenes[sceneIdx];
    const sceneEndTime = sceneStartTime + scene.estDurationSec;
    const sceneMidpoint = (sceneStartTime + sceneEndTime) / 2;
    
    // Find which interval this scene belongs to (based on midpoint)
    let assigned = false;
    for (let i = 0; i < intervals.length; i++) {
      const interval = intervals[i];
      const isLastInterval = (i === intervals.length - 1);
      
      // For last interval, use <= to include scenes at the end
      const inInterval = isLastInterval 
        ? (sceneMidpoint >= interval.startTime && sceneMidpoint <= interval.endTime)
        : (sceneMidpoint >= interval.startTime && sceneMidpoint < interval.endTime);
      
      if (inInterval) {
        interval.scenes.push({
          ...scene,
          startTime: sceneStartTime,
          endTime: sceneEndTime
        });
        assigned = true;
        break;
      }
    }
    
    // Fallback: assign to last interval if not assigned
    if (!assigned && intervals.length > 0) {
      console.log(`  ⚠️ Scene ${sceneIdx + 1} not assigned, adding to last interval`);
      intervals[intervals.length - 1].scenes.push({
        ...scene,
        startTime: sceneStartTime,
        endTime: sceneEndTime
      });
    }
    
    sceneStartTime = sceneEndTime;
  }
  
  // Log scene distribution with details
  console.log(`\n📊 Interval Distribution Summary:`);
  intervals.forEach((interval, i) => {
    const sceneIndices = interval.scenes.map((s, idx) => 
      scenes.findIndex(scene => scene.text === s.text) + 1
    ).join(', ');
    const sceneTimings = interval.scenes.map(s => 
      `${s.startTime.toFixed(1)}-${s.endTime.toFixed(1)}s`
    ).join(', ');
    console.log(`  📸 Interval ${i + 1} [${interval.startTime.toFixed(1)}-${interval.endTime.toFixed(1)}s]:`);
    console.log(`     Duration: ${interval.duration.toFixed(1)}s | Scenes: ${interval.scenes.length} [#${sceneIndices}]`);
    if (interval.scenes.length > 0) {
      console.log(`     Timings: ${sceneTimings}`);
    }
  });
  
  // Summary stats
  const totalScenes = intervals.reduce((sum, i) => sum + i.scenes.length, 0);
  const avgScenesPerInterval = (totalScenes / intervals.length).toFixed(1);
  console.log(`\n  ✅ Total: ${intervals.length} intervals, ${totalScenes} scenes (avg ${avgScenesPerInterval} scenes/interval)\n`);
  
  return intervals;
}

export function generateSRT(scenes, startTime = 0) {
  let srt = '';
  let currentTime = startTime;

  scenes.forEach((scene, index) => {
    const start = formatSRTTime(currentTime);
    const end = formatSRTTime(currentTime + scene.estDurationSec);

    srt += `${index + 1}\n`;
    srt += `${start} --> ${end}\n`;
    srt += `${scene.text}\n\n`;

    currentTime += scene.estDurationSec;
  });

  return srt;
}

function formatSRTTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 1000);

  return `${pad(hours)}:${pad(minutes)}:${pad(secs)},${pad(ms, 3)}`;
}

function pad(num, size = 2) {
  return String(num).padStart(size, '0');
}
