import fetch from 'node-fetch';
import Groq from 'groq-sdk';

let groq;

function getGroqClient() {
  if (!groq) {
    groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });
  }
  return groq;
}

const PICSART_BASE_URL = 'https://genai-api.picsart.io/v1';

function getPicsartApiKey() {
  const key = process.env.PICSART_API_KEY;
  if (!key) {
    console.error('❌ PICSART_API_KEY not found in environment variables');
    console.error('Available keys:', Object.keys(process.env).filter(k => k.includes('API')));
  }
  return key;
}

/**
 * Analyze the main topic and character from the full script
 */
async function analyzeMainTopic(scenes) {
  const fullScript = scenes.map(s => s.text).join(' ');
  
  const systemPrompt = `Analyze this script and extract the main topic and character.

Return ONLY a JSON object with:
{
  "mainCharacter": "name of main person/character (or 'none' if no specific person)",
  "topic": "main topic in 2-3 words",
  "era": "time period (e.g., '7th century', 'modern day', 'historical')",
  "style": "visual style (e.g., 'historical', 'modern', 'documentary', 'cinematic')"
}

Example:
Script: "Napoleon was born in 1769. He became a military leader..."
Output: {"mainCharacter": "Napoleon Bonaparte", "topic": "military leader life", "era": "18th-19th century", "style": "historical"}`;

  try {
    const client = getGroqClient();
    const completion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Script: "${fullScript.substring(0, 500)}"` },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.3,
      max_tokens: 100,
    });

    const response = completion.choices[0]?.message?.content || '{}';
    const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const jsonMatch = cleaned.match(/\{[\s\S]*\}/);
    
    if (jsonMatch) {
      const result = JSON.parse(jsonMatch[0]);
      console.log(`🎯 Main topic analysis: ${result.mainCharacter} - ${result.topic} (${result.era})`);
      return result;
    }
  } catch (error) {
    console.error('❌ Main topic analysis error:', error.message);
  }
  
  // Fallback
  return {
    mainCharacter: 'none',
    topic: 'general',
    era: 'modern',
    style: 'cinematic'
  };
}

/**
 * Analyze if scene needs context from previous scenes
 */
function needsContextAnalysis(sceneText) {
  const text = sceneText.toLowerCase();
  
  // Check for pronouns that need context
  const pronouns = ['he ', 'she ', 'his ', 'her ', 'their ', 'its ', 'him ', 'them '];
  const hasPronouns = pronouns.some(p => text.includes(p));
  
  // Check for vague/contextual words
  const contextualWords = ['died', 'death', 'final', 'ended', 'last', 'passed away', 'concluded', 'finished'];
  const hasContextualWords = contextualWords.some(w => text.includes(w));
  
  // Check if explicit name is mentioned (proper noun with capital letter)
  const words = sceneText.split(' ');
  const hasProperNoun = words.some(word => word.length > 2 && word[0] === word[0].toUpperCase() && word[0] !== word[0].toLowerCase());
  
  // Need context if: has pronouns OR has contextual words without explicit name
  return hasPronouns || (hasContextualWords && !hasProperNoun);
}

/**
 * Convert scene text to optimized image generation prompt with precise scene analysis
 */
export async function createImagePrompt(sceneText, context, allScenes = [], currentIndex = 0, mainTopic = null) {
  // Determine if we need context from previous scenes
  const needsContext = needsContextAnalysis(sceneText);
  
  let systemPrompt = `You are an expert at analyzing scenes and creating precise image generation prompts.

Analyze the scene text carefully and extract:
1. WHO: Main character(s) and their age/appearance (child, young, adult, elderly)
2. WHAT: Main action or state (fighting, standing, sitting, etc.)
3. WHERE: Setting/location (battlefield, palace, office, etc.)
4. WHEN: Time period or era if mentioned
5. MOOD: Emotional tone (triumphant, sad, dramatic, etc.)

IMPORTANT: Maintain visual consistency across all scenes.
- Keep the same main character throughout (if applicable)
- Keep the same time period and setting style
- Create a coherent visual narrative

Create a detailed visual prompt that EXACTLY matches the scene content.
Focus on accuracy over creativity - the image must represent what the text describes.

Format: "[Character with age/appearance] [doing action] [in setting], [mood], [style]"
Example: "Young Napoleon as a child fighting with wooden swords, childhood scene, dramatic lighting, cinematic"

Keep it concise (max 60 words) but precise.
Return ONLY the prompt text, no explanations.`;

  try {
    const client = getGroqClient();
    
    // Build user message with main topic and context
    let userMessage = '';
    
    // Add main topic context if available
    if (mainTopic && mainTopic.mainCharacter !== 'none') {
      userMessage += `Main Topic Context:
- Main Character: ${mainTopic.mainCharacter}
- Topic: ${mainTopic.topic}
- Era: ${mainTopic.era}
- Style: ${mainTopic.style}

`;
    }
    
    userMessage += `Scene text: "${sceneText}"`;
    
    if (needsContext && allScenes.length > 0 && currentIndex > 0) {
      // Get previous scenes for context (max 3 previous scenes)
      const previousScenes = allScenes.slice(Math.max(0, currentIndex - 3), currentIndex);
      const contextText = previousScenes.map(s => s.text).join(' → ');
      
      userMessage += `

Previous scenes: "${contextText}"

Use the main topic and previous scenes to understand WHO the character is and their current state.
Create an accurate image prompt that maintains visual consistency with the main topic.`;
      
      console.log(`🔗 Scene ${currentIndex + 1}: Using context + main topic`);
    } else {
      userMessage += '\n\nCreate an accurate image prompt that matches the main topic and this scene exactly.';
      console.log(`🎯 Scene ${currentIndex + 1}: Using main topic only`);
    }
    
    const completion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userMessage },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.5, // Lower temperature for more accurate analysis
      max_tokens: 80,
    });

    let prompt = completion.choices[0]?.message?.content || sceneText;
    
    // Enhance with quality keywords
    prompt += ', professional photography, high quality, detailed, vertical 9:16 format';
    
    return prompt;
  } catch (error) {
    console.error('❌ Prompt generation error:', error.message);
    // Fallback: use scene text directly with basic enhancements
    return `${sceneText}, cinematic, professional photography, high quality, detailed, vertical composition`;
  }
}

/**
 * Generate image using Picsart Text2Image API
 */
export async function generateImage(prompt, options = {}) {
  try {
    const PICSART_API_KEY = getPicsartApiKey();
    
    if (!PICSART_API_KEY) {
      throw new Error('PICSART_API_KEY not configured');
    }

    console.log(`🎨 Generating AI image with Picsart...`);
    console.log(`📝 Prompt: ${prompt.substring(0, 100)}...`);
    
    // Step 1: Create image (async)
    const createResponse = await fetch(`${PICSART_BASE_URL}/text2image`, {
      method: 'POST',
      headers: {
        'X-Picsart-API-Key': PICSART_API_KEY,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        prompt: prompt,
        negative_prompt: 'blurry, low quality, distorted, ugly, bad anatomy, watermark, text',
        width: options.width || 720,
        height: options.height || 1280,
        count: 1
      })
    });

    const createData = await createResponse.json();

    if (!createResponse.ok) {
      console.error('❌ Picsart create error:', createData);
      throw new Error(`Picsart API error: ${createData.error?.message || 'Unknown error'}`);
    }

    const inferenceId = createData.inference_id;
    console.log(`⏳ Picsart inference started: ${inferenceId}`);

    // Step 2: Poll for result
    let attempts = 0;
    const maxAttempts = 30; // 60 seconds max (2s interval)

    while (attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 2000)); // Wait 2 seconds

      const statusResponse = await fetch(`${PICSART_BASE_URL}/text2image/inferences/${inferenceId}`, {
        method: 'GET',
        headers: {
          'X-Picsart-API-Key': getPicsartApiKey()
        }
      });

      const statusData = await statusResponse.json();

      if ((statusData.status === 'success' || statusData.status === 'succeeded') && statusData.data) {
        const images = statusData.data.images || statusData.data;
        
        if (images && Array.isArray(images) && images.length > 0) {
          console.log(`✅ Picsart image generated successfully (${options.width || 720}×${options.height || 1280})`);
          return {
            url: images[0].url,
            width: options.width || 720,
            height: options.height || 1280,
          };
        }
      } else if (statusData.status === 'failed') {
        throw new Error(`Picsart generation failed: ${JSON.stringify(statusData)}`);
      }

      attempts++;
      console.log(`⏳ Polling... (${attempts}/${maxAttempts})`);
    }

    throw new Error('Picsart generation timeout after 60 seconds');
  } catch (error) {
    console.error('❌ Picsart error:', error.message);
    throw new Error('AI_IMAGE_GENERATION_FAILED');
  }
}

/**
 * Generate AI image asset for a scene with context awareness and main topic
 */
export async function generateSceneImage(sceneText, context, sceneIndex, allScenes = [], mainTopic = null) {
  try {
    // Create optimized prompt with context awareness and main topic
    const prompt = await createImagePrompt(sceneText, context, allScenes, sceneIndex, mainTopic);
    
    // Generate image with higher quality
    const image = await generateImage(prompt, {
      width: 720,
      height: 1280,
    });
    
    return {
      id: `picsart_${Date.now()}_${sceneIndex}`,
      type: 'image',
      url: image.url,
      width: image.width,
      height: image.height,
      photographer: 'AI Generated (Picsart)',
      photographerUrl: '#',
      prompt: prompt, // Save for reference
    };
  } catch (error) {
    console.error(`❌ Failed to generate Picsart image for scene ${sceneIndex}:`, error.message);
    return null;
  }
}

/**
 * Generate multiple images in parallel with context awareness and main topic
 */
export async function generateMultipleImages(scenes, contexts, mainTopic = null) {
  console.log(`🎨 Generating ${scenes.length} AI images with Picsart (timeline intervals + main topic)...`);
  
  // Use provided mainTopic or analyze if not provided
  if (!mainTopic) {
    mainTopic = await analyzeMainTopic(scenes);
    console.log(`🎯 Main topic: ${mainTopic.mainCharacter || 'N/A'} - ${mainTopic.topic}`);
  }
  
  // Generate images with main topic context
  const promises = scenes.map((scene, index) => 
    generateSceneImage(scene.text, contexts[index], index, scenes, mainTopic)
  );
  
  const results = await Promise.allSettled(promises);
  
  const images = results.map((result, index) => {
    if (result.status === 'fulfilled' && result.value) {
      return result.value;
    } else {
      console.warn(`⚠️ Scene ${index} image generation failed, will use fallback`);
      return null;
    }
  });
  
  const successCount = images.filter(img => img !== null).length;
  console.log(`✅ Generated ${successCount}/${scenes.length} Picsart images`);
  
  return images;
}
