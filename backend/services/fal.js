import * as fal from '@fal-ai/serverless-client';
import Groq from 'groq-sdk';

let groq;
let falConfigured = false;

function getGroqClient() {
  if (!groq) {
    groq = new Groq({
      apiKey: process.env.GROQ_API_KEY,
    });
  }
  return groq;
}

// Configure fal.ai on first use
function ensureFalConfigured() {
  if (!falConfigured) {
    const apiKey = process.env.FAL_API_KEY;
    if (!apiKey) {
      throw new Error('FAL_API_KEY not configured');
    }
    console.log(`🔑 Configuring fal.ai with key: ${apiKey.substring(0, 20)}...`);
    fal.config({
      credentials: apiKey,
    });
    falConfigured = true;
  }
}

/**
 * Convert scene text to optimized image generation prompt
 */
export async function createImagePrompt(sceneText, context) {
  const systemPrompt = `You are an expert at creating image generation prompts for FLUX AI.
Convert the scene text into a detailed, visual prompt optimized for vertical (9:16) format.

Focus on:
- Visual elements and composition
- Lighting and mood
- Style (cinematic, professional)
- Colors and atmosphere

Keep it concise (max 100 words) but descriptive.
Return ONLY the prompt text, no explanations.`;

  try {
    const client = getGroqClient();
    const completion = await client.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: `Scene: ${sceneText}\nContext: ${JSON.stringify(context)}` },
      ],
      model: 'llama-3.3-70b-versatile',
      temperature: 0.7,
      max_tokens: 150,
    });

    let prompt = completion.choices[0]?.message?.content || sceneText;
    
    // Enhance with quality keywords
    prompt += ', cinematic composition, professional photography, high quality, detailed, vibrant colors, vertical 9:16 format';
    
    return prompt;
  } catch (error) {
    console.error('❌ Prompt generation error:', error.message);
    // Fallback: basic prompt
    return `${sceneText}, cinematic, professional photography, vertical composition, high quality, detailed`;
  }
}

/**
 * Generate image using fal.ai FLUX Schnell
 */
export async function generateImage(prompt, options = {}) {
  try {
    // Ensure fal.ai is configured
    ensureFalConfigured();
    
    console.log(`🎨 Generating AI image with FLUX (fal.ai)...`);
    console.log(`📝 Prompt: ${prompt.substring(0, 100)}...`);
    
    // Use fal.subscribe with correct endpoint
    const result = await fal.subscribe('fal-ai/flux-1/schnell', {
      input: {
        prompt: prompt,
        image_size: {
          width: options.width || 720,
          height: options.height || 1280,
        },
        num_inference_steps: 4,
        num_images: 1,
        enable_safety_checker: true,
        output_format: 'jpeg',
      },
      logs: true,
      onQueueUpdate: (update) => {
        if (update.status === 'IN_PROGRESS') {
          console.log(`⏳ fal.ai: ${update.status}`);
        }
      },
    });

    if (result.data && result.data.images && result.data.images.length > 0) {
      console.log(`✅ AI image generated successfully`);
      return {
        url: result.data.images[0].url,
        width: result.data.images[0].width || options.width || 720,
        height: result.data.images[0].height || options.height || 1280,
      };
    } else {
      throw new Error('No images generated');
    }
  } catch (error) {
    console.error('❌ fal.ai error:', error.message);
    if (error.response?.data) {
      console.error('Error details:', JSON.stringify(error.response.data));
    }
    throw new Error('AI_IMAGE_GENERATION_FAILED');
  }
}

/**
 * Generate AI image asset for a scene
 */
export async function generateSceneImage(sceneText, context, sceneIndex) {
  try {
    // Create optimized prompt
    const prompt = await createImagePrompt(sceneText, context);
    
    // Generate image
    const image = await generateImage(prompt, {
      width: 720,
      height: 1280,
    });
    
    return {
      id: `ai_${Date.now()}_${sceneIndex}`,
      type: 'image',
      url: image.url,
      width: image.width,
      height: image.height,
      photographer: 'AI Generated (FLUX)',
      photographerUrl: '#',
      prompt: prompt, // Save for reference
    };
  } catch (error) {
    console.error(`❌ Failed to generate AI image for scene ${sceneIndex}:`, error.message);
    return null;
  }
}

/**
 * Generate multiple images in parallel
 */
export async function generateMultipleImages(scenes, contexts) {
  console.log(`🎨 Generating ${scenes.length} AI images in parallel...`);
  
  const promises = scenes.map((scene, index) => 
    generateSceneImage(scene.text, contexts[index], index)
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
  console.log(`✅ Generated ${successCount}/${scenes.length} AI images`);
  
  return images;
}
