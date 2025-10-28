import Groq from 'groq-sdk';
import { promises as fs } from 'fs';
import path from 'path';

let groq;

function getGroqClient() {
  if (!groq) {
    groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });
  }
  return groq;
}

// Voice mapping (Groq TTS voices - PlayAI)
const VOICE_MAP = {
  female_neutral: 'Celeste-PlayAI',
  female_warm: 'Arista-PlayAI',
  male_neutral: 'Calum-PlayAI',
  male_energetic: 'Briggs-PlayAI',
};

export async function generateScript(prompt, targetLengthSec, style) {
  const stylePrompts = {
    default: 'Create a natural, engaging, conversational script that flows smoothly.',
    promo: 'Create an exciting promotional script with strong call-to-action and energetic tone.',
    educational: 'Create an informative, clear educational script with structured explanations.',
  };

  // Fixed target: 30 seconds (middle of 25-35 range)
  const actualTargetSec = 30;
  const targetWords = 75; // 30s × 2.5 words/sec
  
  const systemPrompt = `You are a professional short-form video script writer for vertical videos.

CRITICAL REQUIREMENT: Your script MUST be EXACTLY ${targetWords} words (±5 words).
This equals ${actualTargetSec} seconds of speech at 2.5 words per second.

EXAMPLE OF CORRECT LENGTH (75 words):
"Napoleon Bonaparte in World War 1? That's an interesting connection to explore. While Napoleon died over a century before the Great War erupted in 1914, his military genius and revolutionary tactics continued to shape the strategies employed by commanders on both sides of the conflict. Despite the dramatic technological advances that defined modern warfare, military academies across Europe still studied his campaigns extensively. Generals attempted to replicate his decisive victories and rapid mobilization techniques, proving that his legacy transcended time and remained profoundly relevant even in the mechanized trenches of the Great War."

YOUR TASK:
Write a ${actualTargetSec}-second script (${targetWords} words) about the topic provided by the user.

STRUCTURE:
- Hook (1 sentence, ~15 words): Engaging question or statement
- Body (3-4 sentences, ~45 words): Story with natural flow and transitions
- Conclusion (1 sentence, ~15 words): Impactful ending

STYLE RULES:
- Conversational, engaging tone - speak directly to the viewer
- Sentences: 15-25 words each for natural flow
- Use transitions: Additionally, Despite, While, However, Furthermore
- Repeat main topic/character naturally throughout
- Maintain narrative coherence - tell a compelling story
- NO hashtags in the script
- NO bullet points or lists
- English only

${stylePrompts[style] || stylePrompts.default}

CRITICAL: COUNT YOUR WORDS - Must be ${targetWords} words (±5 words).
Do not write more or less than this target.`;

  try {
    const client = getGroqClient();
    const completion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Write a ${targetWords}-word script about: ${prompt}` },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.5, // Lower temperature for better adherence
      max_tokens: 800,  // Increased to ensure enough space
    });

    const script = completion.choices[0]?.message?.content || '';
    
    // Log word count for monitoring
    const wordCount = script.split(/\s+/).filter(w => w.length > 0).length;
    console.log(`📝 Generated script: ${wordCount} words (target: ${targetWords})`);
    
    return script;
  } catch (error) {
    console.error('Groq LLM Error:', error);
    throw new Error('LLM_TIMEOUT');
  }
}

export async function generateTitleAndHashtags(script) {
  const systemPrompt = `You are a social media expert. Given a video script, generate:
1. A compelling, short title (max 60 chars)
2. 4-6 relevant hashtags

Respond in JSON format: {"title": "...", "hashtags": ["#tag1", "#tag2", ...]}`;

  try {
    const client = getGroqClient();
    const completion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: script },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.5,
      max_tokens: 200,
    });

    const response = completion.choices[0]?.message?.content || '{}';
    return JSON.parse(response);
  } catch (error) {
    console.error('Groq Metadata Error:', error);
    return {
      title: 'Untitled Video',
      hashtags: ['#shorts', '#video', '#ai'],
    };
  }
}

/**
 * Analyze full script to extract main topic and character for visual consistency
 */
export async function analyzeMainTopic(fullScript) {
  const systemPrompt = `Analyze this video script and extract the main topic for visual consistency.

Return ONLY valid JSON with this structure:
{
  "mainCharacter": "Name of main person/character (or null if none)",
  "topic": "Main topic in 2-3 words",
  "era": "Time period (e.g., '7th century', 'modern day', '1800s')",
  "visualStyle": "Visual style (e.g., 'historical painting', 'modern photography', 'documentary')",
  "setting": "Main setting/location"
}

Examples:
Script: "Napoleon Bonaparte was a French military leader..."
→ {"mainCharacter": "Napoleon Bonaparte", "topic": "Military leadership", "era": "1800s", "visualStyle": "historical painting", "setting": "Europe"}

Script: "AI is transforming how we work today..."
→ {"mainCharacter": null, "topic": "AI technology", "era": "modern day", "visualStyle": "modern photography", "setting": "office/tech"}`;

  try {
    const client = getGroqClient();
    const completion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: fullScript },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      max_tokens: 150,
    });

    let response = completion.choices[0]?.message?.content || '{}';
    
    // Clean response
    response = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      response = jsonMatch[0];
    }
    
    return JSON.parse(response);
  } catch (error) {
    console.error('Main topic analysis error:', error);
    return {
      mainCharacter: null,
      topic: 'general',
      era: 'modern day',
      visualStyle: 'modern photography',
      setting: 'general'
    };
  }
}

export async function extractSceneContext(sceneText) {
  const systemPrompt = `Extract visual context from this scene text for stock media search.
Return ONLY valid JSON, no other text: {"subjects": ["person", "laptop"], "actions": ["typing", "working"], "setting": "office", "style": "modern"}
Keep it simple and concrete.`;

  try {
    const client = getGroqClient();
    const completion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: sceneText },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      max_tokens: 150,
    });

    let response = completion.choices[0]?.message?.content || '{}';
    
    // Clean response - extract JSON if wrapped in markdown
    response = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    
    // Try to find JSON object
    const jsonMatch = response.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      response = jsonMatch[0];
    }
    
    return JSON.parse(response);
  } catch (error) {
    console.error('Context extraction error:', error);
    // Fallback: extract keywords from scene text
    const words = sceneText.toLowerCase().split(/\s+/);
    return { 
      subjects: words.slice(0, 2), 
      actions: [], 
      setting: words[0] || 'abstract', 
      style: 'modern' 
    };
  }
}

export async function generateTTS(text, voiceId) {
  console.log(`🎙️ TTS requested for voice: ${voiceId}`);
  console.log(`Text length: ${text.length} chars`);
  
  try {
    const voice = VOICE_MAP[voiceId] || 'Celeste-PlayAI';
    console.log(`Using Groq TTS voice: ${voice}`);
    
    // Use direct HTTP API call (SDK doesn't support TTS yet)
    const axios = (await import('axios')).default;
    
    const response = await axios.post(
      'https://api.groq.com/openai/v1/audio/speech',
      {
        model: 'playai-tts',
        voice: voice,
        input: text,
        response_format: 'wav',
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.GROQ_API_KEY}`,
          'Content-Type': 'application/json',
        },
        responseType: 'arraybuffer',
        timeout: 30000,
      }
    );

    // Save audio file
    const audioPath = path.join(process.env.STORAGE_PATH || './storage', 'temp', `tts_${Date.now()}.wav`);
    await fs.mkdir(path.dirname(audioPath), { recursive: true });
    
    // Write audio buffer to file
    await fs.writeFile(audioPath, Buffer.from(response.data));
    
    console.log('✅ Groq TTS audio saved:', audioPath, `(${response.data.byteLength} bytes)`);
    
    // Get actual audio duration using ffprobe
    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execPromise = promisify(exec);
    
    let actualDuration;
    try {
      const { stdout } = await execPromise(
        `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${audioPath}"`
      );
      actualDuration = parseFloat(stdout.trim());
      console.log(`🎵 Actual audio duration: ${actualDuration.toFixed(2)}s`);
    } catch (error) {
      console.warn('⚠️ Could not read audio duration, using estimate');
      const wordCount = text.split(/\s+/).length;
      actualDuration = wordCount / 2.5;
    }
    
    return {
      audioPath,
      duration: actualDuration,
    };
  } catch (error) {
    console.error('❌ Groq TTS Error:', error.response?.status, error.message);
    if (error.response?.data) {
      console.error('API Error:', Buffer.from(error.response.data).toString());
    }
    
    // Fallback: no audio
    const wordCount = text.split(/\s+/).length;
    return {
      audioPath: null,
      duration: Math.ceil(wordCount / 2.5),
    };
  }
}
