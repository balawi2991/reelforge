import axios from 'axios';
import FormData from 'form-data';
import fs from 'fs';

const GLADIA_API_KEY = process.env.GLADIA_API_KEY || '3c7bbd80-d9e2-4373-9092-c205aa706386';
const GLADIA_API_URL = 'https://api.gladia.io/v2';

/**
 * Transcribe audio file with word-level timestamps using Gladia STT
 * @param {string} audioPath - Path to audio file
 * @returns {Promise<{words: Array<{word: string, start: number, end: number}>, duration: number}>}
 */
export async function transcribeAudioWithTimestamps(audioPath) {
  try {
    console.log('🎤 Gladia STT: Transcribing audio with word timestamps...');
    
    // Step 1: Upload audio file (no parameters, just the file)
    const formData = new FormData();
    formData.append('audio', fs.createReadStream(audioPath));
    
    const uploadResponse = await axios.post(
      `${GLADIA_API_URL}/upload`,
      formData,
      {
        headers: {
          'x-gladia-key': GLADIA_API_KEY,
          ...formData.getHeaders(),
        },
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      }
    );
    
    if (!uploadResponse.data || !uploadResponse.data.audio_url) {
      throw new Error('Failed to upload audio to Gladia');
    }
    
    const audioUrl = uploadResponse.data.audio_url;
    console.log('✅ Audio uploaded to Gladia');
    
    // Step 2: Start transcription using pre-recorded endpoint
    const transcribeResponse = await axios.post(
      `${GLADIA_API_URL}/pre-recorded`,
      {
        audio_url: audioUrl,
      },
      {
        headers: {
          'x-gladia-key': GLADIA_API_KEY,
          'Content-Type': 'application/json',
        },
      }
    );
    
    if (!transcribeResponse.data || !transcribeResponse.data.id) {
      throw new Error('Failed to start transcription');
    }
    
    const transcriptionId = transcribeResponse.data.id;
    console.log('⏳ Transcription started, waiting for results...');
    
    // Step 3: Poll for results
    let result = null;
    let attempts = 0;
    const maxAttempts = 60; // 60 seconds max
    
    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds
      
      const statusResponse = await axios.get(
        `${GLADIA_API_URL}/pre-recorded/${transcriptionId}`,
        {
          headers: {
            'x-gladia-key': GLADIA_API_KEY,
          },
        }
      );
      
      const data = statusResponse.data;
      
      if (data.status === 'done' && data.result) {
        result = data.result;
        break;
      } else if (data.status === 'error') {
        throw new Error('Transcription failed: ' + (data.error || 'Unknown error'));
      }
      
      attempts++;
      console.log(`⏳ Waiting for transcription... (${attempts}/${maxAttempts})`);
    }
    
    if (!result) {
      throw new Error('Transcription timeout after 60 seconds');
    }
    
    // Step 4: Extract word timestamps
    const words = [];
    let totalDuration = 0;
    
    if (result.transcription && result.transcription.utterances) {
      for (const utterance of result.transcription.utterances) {
        if (utterance.words) {
          for (const wordData of utterance.words) {
            words.push({
              word: wordData.word,
              start: wordData.start,
              end: wordData.end,
            });
            totalDuration = Math.max(totalDuration, wordData.end);
          }
        }
      }
    }
    
    console.log(`✅ Gladia STT complete: ${words.length} words, ${totalDuration.toFixed(2)}s duration`);
    
    return {
      words,
      duration: totalDuration,
      fullText: result.transcription?.full_transcript || '',
    };
  } catch (error) {
    console.error('❌ Gladia STT error:', error.response?.data || error.message);
    throw error;
  }
}

/**
 * Generate SRT with word-level timestamps
 * @param {Array} words - Array of {word, start, end}
 * @param {number} wordsPerCaption - Number of words per caption line
 * @returns {string} SRT content
 */
export function generateSRTFromWords(words, wordsPerCaption = 4) {
  let srt = '';
  let captionIndex = 1;
  
  for (let i = 0; i < words.length; i += wordsPerCaption) {
    const captionWords = words.slice(i, i + wordsPerCaption);
    
    if (captionWords.length === 0) continue;
    
    const startTime = captionWords[0].start;
    const endTime = captionWords[captionWords.length - 1].end;
    const text = captionWords.map(w => w.word).join(' ');
    
    srt += `${captionIndex}\n`;
    srt += `${formatSRTTime(startTime)} --> ${formatSRTTime(endTime)}\n`;
    srt += `${text}\n\n`;
    
    captionIndex++;
  }
  
  return srt;
}

/**
 * Format time in SRT format (HH:MM:SS,mmm)
 */
function formatSRTTime(seconds) {
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);
  const millis = Math.floor((seconds % 1) * 1000);
  
  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')},${millis.toString().padStart(3, '0')}`;
}
