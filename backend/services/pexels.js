import axios from 'axios';

const PEXELS_BASE_URL = 'https://api.pexels.com';

// Get API key dynamically to ensure dotenv is loaded
function getPexelsKey() {
  return process.env.PEXELS_API_KEY;
}

export async function searchVideos(query, perPage = 5) {
  const apiKey = getPexelsKey();
  
  if (!apiKey) {
    console.warn('⚠️ Pexels API key not configured, using mock assets');
    return generateMockAssets('video', query);
  }

  try {
    console.log(`🔍 Searching Pexels videos for: "${query}"`);
    const response = await axios.get(`${PEXELS_BASE_URL}/videos/search`, {
      headers: {
        Authorization: apiKey,
      },
      params: {
        query,
        per_page: perPage,
        orientation: 'portrait',
      },
      timeout: 10000,
    });

    if (response.data.videos && response.data.videos.length > 0) {
      console.log(`✅ Found ${response.data.videos.length} Pexels videos`);
      return response.data.videos.map((video) => ({
        id: video.id,
        type: 'video',
        url: video.video_files.find((f) => f.quality === 'hd' && f.width >= 1080)?.link || video.video_files[0]?.link,
        width: video.width,
        height: video.height,
        duration: video.duration,
        photographer: video.user.name,
        photographerUrl: video.user.url,
      }));
    } else {
      console.warn('No Pexels videos found, using mock');
      return generateMockAssets('video', query);
    }
  } catch (error) {
    console.error('❌ Pexels video error:', error.response?.status || error.message);
    return generateMockAssets('video', query);
  }
}

export async function searchImages(query, perPage = 5) {
  const apiKey = getPexelsKey();
  
  if (!apiKey) {
    console.warn('⚠️ Pexels API key not configured, using mock assets');
    return generateMockAssets('image', query);
  }

  try {
    console.log(`🔍 Searching Pexels images for: "${query}"`);
    const response = await axios.get(`${PEXELS_BASE_URL}/v1/search`, {
      headers: {
        Authorization: apiKey,
      },
      params: {
        query,
        per_page: perPage,
        orientation: 'portrait',
      },
      timeout: 10000,
    });

    if (response.data.photos && response.data.photos.length > 0) {
      console.log(`✅ Found ${response.data.photos.length} Pexels images`);
      return response.data.photos.map((photo) => ({
        id: photo.id,
        type: 'image',
        url: photo.src.large2x || photo.src.large,
        width: photo.width,
        height: photo.height,
        photographer: photo.photographer,
        photographerUrl: photo.photographer_url,
      }));
    } else {
      console.warn('No Pexels images found, using mock');
      return generateMockAssets('image', query);
    }
  } catch (error) {
    console.error('❌ Pexels image error:', error.response?.status || error.message);
    return generateMockAssets('image', query);
  }
}

// Mock assets for development when Pexels fails
function generateMockAssets(type, query) {
  // Generate multiple mock assets for variety
  const colors = ['6366f1', '8b5cf6', '3b82f6', 'ec4899', '10b981'];
  return colors.slice(0, 3).map((color, i) => ({
    id: `mock_${i}_${Math.random().toString(36).substr(2, 9)}`,
    type: type,
    url: `data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920"><rect width="1080" height="1920" fill="%23${color}"/><text x="540" y="960" font-size="64" fill="white" text-anchor="middle" font-family="Arial">${encodeURIComponent(query)}</text></svg>`,
    width: 1080,
    height: 1920,
    photographer: 'VidSpark AI',
    photographerUrl: '#',
  }));
}

export function rankAssets(assets, sceneText) {
  // Guard against undefined/null assets
  if (!assets || !Array.isArray(assets) || assets.length === 0) {
    return [];
  }
  
  // Simple ranking: prefer vertical aspect ratios
  return assets
    .map((asset) => {
      const aspectRatio = asset.height / asset.width;
      let score = 0;

      // Prefer vertical (9:16 = 1.78)
      if (aspectRatio >= 1.5) score += 10;
      else if (aspectRatio >= 1.2) score += 5;

      // Prefer HD resolution
      if (asset.width >= 1080) score += 5;

      return { ...asset, score };
    })
    .sort((a, b) => b.score - a.score);
}

export async function findBestAsset(context, imageSource, sceneText = '', sceneIndex = 0) {
  // AI Generated images - handled separately in jobProcessor
  if (imageSource === 'ai_generated') {
    return null; // Will be handled by getimg.js
  }
  
  const { subjects, actions, setting } = context;
  
  // Build search queries
  const queries = [];
  if (subjects.length > 0) queries.push(subjects.join(' '));
  if (actions.length > 0 && setting) queries.push(`${actions[0]} ${setting}`);
  if (queries.length === 0) queries.push('abstract background');

  const searchFunc = imageSource === 'stock_video' ? searchVideos : searchImages;

  for (const query of queries) {
    const assets = await searchFunc(query, 3);
    if (assets.length > 0) {
      const ranked = rankAssets(assets, query);
      return {
        primary: ranked[0],
        fallbacks: ranked.slice(1, 3),
      };
    }
  }

  // Fallback: neutral abstract
  const fallback = await searchFunc('abstract gradient', 1);
  return {
    primary: fallback[0] || null,
    fallbacks: [],
  };
}
