# VidSpark AI - Complete Documentation

**Version:** 2.0  
**Last Updated:** 2025-01-28  
**Status:** Production Ready

---

## 📋 Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Core Features](#core-features)
4. [Technology Stack](#technology-stack)
5. [Video Generation Pipeline](#video-generation-pipeline)
6. [AI Services](#ai-services)
7. [Image Generation System](#image-generation-system)
8. [Database Schema](#database-schema)
9. [API Endpoints](#api-endpoints)
10. [Configuration](#configuration)
11. [Deployment](#deployment)

---

## 🎯 Overview

VidSpark AI is an automated short-form video generation platform that creates engaging vertical videos (9:16) for social media platforms like TikTok, Instagram Reels, and YouTube Shorts.

### Key Capabilities
- ✅ AI-powered script generation (30 seconds, 75 words)
- ✅ Text-to-Speech with natural voices (Groq TTS)
- ✅ AI image generation with visual consistency (Picsart)
- ✅ Timeline-based image intervals (7-10s per image)
- ✅ Word-level caption synchronization (Gladia STT)
- ✅ Multiple caption styles (TikTok, YouTube, Minimal)
- ✅ Automated video composition (FFmpeg)

---

## 🏗️ Architecture

### System Components

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (Next.js)                    │
│  - Video Generator UI                                    │
│  - Dashboard & Gallery                                   │
│  - Real-time Progress Tracking                           │
└────────────────────┬────────────────────────────────────┘
                     │ HTTP/REST API
┌────────────────────▼────────────────────────────────────┐
│                Backend (Express.js)                      │
│  ┌──────────────────────────────────────────────────┐   │
│  │           Job Queue Processor                    │   │
│  │  - Async job processing                          │   │
│  │  - Progress tracking                             │   │
│  │  - Error handling                                │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │              Core Services                       │   │
│  │  • Script Generation (Groq LLM)                  │   │
│  │  • Text-to-Speech (Groq TTS)                     │   │
│  │  • Scene Planning                                │   │
│  │  • Image Generation (Picsart AI)                 │   │
│  │  • Speech-to-Text (Gladia STT)                   │   │
│  │  • Video Composition (FFmpeg)                    │   │
│  └──────────────────────────────────────────────────┘   │
│                                                          │
│  ┌──────────────────────────────────────────────────┐   │
│  │              Database (SQLite)                   │   │
│  │  - Jobs tracking                                 │   │
│  │  - Assets metadata                               │   │
│  └──────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────┘
```

### Data Flow

```
User Input (Prompt)
    ↓
Script Generation (Groq LLM) → 75 words, 30s
    ↓
Scene Planning → Split into sentences
    ↓
Text-to-Speech (Groq TTS) → Audio file
    ↓
Speech-to-Text (Gladia) → Word timestamps
    ↓
Timeline Intervals → 3-4 intervals (7-10s each)
    ↓
Image Generation (Picsart) → 3-4 AI images
    ↓
Video Composition (FFmpeg) → Final MP4 with captions
    ↓
Output: 1080×1920 MP4 video
```

---

## ⚡ Core Features

### 1. Script Generation
- **Target:** 30 seconds (75 words ±5)
- **Model:** Groq Llama 3.3 70B
- **Temperature:** 0.5 (for consistency)
- **Structure:**
  - Hook (15 words)
  - Body (45 words)
  - Conclusion (15 words)

### 2. Timeline-Based Image Intervals
**Philosophy:** One image per 7-10 second interval

```javascript
Video Duration: 30s
├── Interval 1: 0-8.5s   → Image 1
├── Interval 2: 8.5-17s  → Image 2
├── Interval 3: 17-26s   → Image 3
└── Interval 4: 26-30s   → Image 4
```

**Benefits:**
- ✅ Reduces API costs (3-4 images vs 6-8)
- ✅ Better visual engagement
- ✅ Consistent pacing
- ✅ Professional look

### 3. Visual Consistency
**Main Topic Analysis:**
- Extracts main character/subject
- Identifies time period/era
- Determines visual style
- Maintains consistency across all images

**Example:**
```json
{
  "mainCharacter": "Napoleon Bonaparte",
  "topic": "Military leadership",
  "era": "1800s",
  "visualStyle": "historical painting"
}
```

### 4. Caption Synchronization
- **Word-level timestamps** from Gladia STT
- **Karaoke-style highlighting**
- **3 caption styles:**
  - TikTok: Bold, large, high contrast
  - YouTube: Clean, readable
  - Minimal: Subtle, elegant

---

## 🛠️ Technology Stack

### Backend
- **Runtime:** Node.js 22+
- **Framework:** Express.js
- **Database:** SQLite (sql.js)
- **Video Processing:** FFmpeg (fluent-ffmpeg)

### AI Services
- **LLM:** Groq (Llama 3.3 70B Versatile)
- **TTS:** Groq TTS (PlayAI voices)
- **STT:** Gladia (word-level timestamps)
- **Image Generation:** Picsart AI (Text2Image)
- **Fallback Images:** Pexels API

### Frontend
- **Framework:** Next.js 16 (App Router)
- **UI:** React 19 + Tailwind CSS
- **Components:** Radix UI + Lucide Icons

---

## 🎬 Video Generation Pipeline

### Step 1: Voice Generation (Progress: 10-25%)
```javascript
1. Generate script (Groq LLM)
   - Input: User prompt
   - Output: 75-word script
   
2. Plan scenes
   - Split script into sentences
   - Calculate durations (2.5 words/sec)
   - Merge short scenes (< 2s)
   - Split long scenes (> 10s)
   
3. Generate audio (Groq TTS)
   - Input: Script text
   - Output: WAV file + duration
   
4. Get word timestamps (Gladia STT)
   - Input: Audio file
   - Output: Word-level timestamps
   - Fallback: Estimated timing
```

### Step 2: Image Generation (Progress: 30-50%)
```javascript
1. Create timeline intervals
   - Calculate: totalDuration / 8.5 avg
   - Result: 3-4 intervals (7-10s each)
   
2. Analyze main topic
   - Extract character, era, style
   - Ensure visual consistency
   
3. Generate context per interval
   - Combine scenes in interval
   - Extract visual elements
   
4. Generate AI images (Picsart)
   - One image per interval
   - Prompt includes main topic
   - Size: 720×1280 (9:16)
   
5. Map images to scenes
   - Each scene gets interval's image
   - Based on scene midpoint timing
```

### Step 3: Subtitle Integration (Progress: 60-70%)
```javascript
1. Generate SRT file
   - Use Gladia word timestamps
   - Or fallback to estimated timing
   - 4 words per caption
   
2. Create ASS file
   - Apply caption style
   - Add karaoke effects
   - Position and formatting
```

### Step 4: Video Composition (Progress: 75-100%)
```javascript
1. Download assets
   - Download all images
   - Verify file integrity
   
2. Process clips
   - Upscale to 1080×1920
   - Apply zoom/pan effects
   - Match scene durations
   
3. Concatenate clips
   - Merge all clips
   - Add audio track
   
4. Add captions
   - Burn ASS subtitles
   - Apply selected style
   
5. Generate thumbnail
   - Extract frame at 2s
   - Save as JPEG
```

---

## 🤖 AI Services

### 1. Groq LLM (Script Generation)
**Endpoint:** `chat.completions.create`  
**Model:** `llama-3.3-70b-versatile`

**Configuration:**
```javascript
{
  temperature: 0.5,      // Lower for consistency
  max_tokens: 800,       // Enough for 75 words
  model: 'llama-3.3-70b-versatile'
}
```

**Prompt Strategy:**
- Few-shot example (75 words)
- Explicit word count requirement
- Clear structure guidelines
- Conversational tone emphasis

### 2. Groq TTS (Text-to-Speech)
**Endpoint:** `audio.speech.create`  
**Voices:** PlayAI (Celeste, Arista, Calum, Briggs)

**Configuration:**
```javascript
{
  model: 'playai-tts',
  voice: 'Celeste-PlayAI',  // or others
  input: script,
  response_format: 'wav'
}
```

**Output:**
- Format: WAV (16-bit PCM)
- Sample Rate: 24kHz
- Duration: ~30 seconds

### 3. Gladia STT (Speech-to-Text)
**Endpoint:** `v2/upload` + `v2/transcription`  
**Features:** Word-level timestamps

**Configuration:**
```javascript
{
  enable_code_switching: false,
  language: 'english',
  output_format: 'json'
}
```

**Output:**
```json
{
  "words": [
    {
      "word": "Napoleon",
      "start": 0.5,
      "end": 1.2,
      "confidence": 0.98
    }
  ]
}
```

### 4. Picsart AI (Image Generation)
**Endpoint:** `v1/text2image`  
**Model:** Picsart GenAI

**Configuration:**
```javascript
{
  prompt: "detailed prompt with main topic",
  negative_prompt: "blurry, low quality, distorted",
  width: 720,
  height: 1280,
  count: 1
}
```

**Prompt Structure:**
```
[Main Character] [age/appearance] [action] [setting], 
[era], [mood], [style], professional photography, 
high quality, detailed, vertical 9:16 format
```

**Example:**
```
"Napoleon Bonaparte as young military leader in Corsica, 
early life, 1800s historical painting style, dramatic 
lighting, professional photography, high quality, 
detailed, vertical 9:16 format"
```

---

## 🖼️ Image Generation System

### Timeline Intervals Logic

```javascript
function createImageIntervals(scenes) {
  const totalDuration = scenes.reduce((sum, s) => sum + s.estDurationSec, 0);
  const avgInterval = 8.5; // seconds
  const numIntervals = Math.ceil(totalDuration / avgInterval);
  
  // Create intervals with random durations (7-10s)
  for (let i = 0; i < numIntervals; i++) {
    const duration = 7 + Math.random() * 3; // 7-10s
    intervals.push({
      startTime: currentTime,
      endTime: currentTime + duration,
      duration: duration,
      scenes: []
    });
  }
  
  // Assign scenes to intervals based on midpoint
  for (const scene of scenes) {
    const sceneMidpoint = sceneStartTime + (scene.duration / 2);
    const interval = findIntervalByTime(sceneMidpoint);
    interval.scenes.push(scene);
  }
}
```

### Visual Consistency Strategy

**1. Main Topic Analysis**
```javascript
// Analyze once for entire video
const mainTopic = analyzeMainTopic(fullScript);
// Result: { mainCharacter, topic, era, visualStyle }
```

**2. Context-Aware Prompts**
```javascript
// For each interval
const intervalText = interval.scenes.map(s => s.text).join(' ');
const context = extractSceneContext(intervalText);
const prompt = createImagePrompt(intervalText, context, mainTopic);
```

**3. Prompt Enhancement**
- Include main character in every prompt
- Maintain consistent era/time period
- Use same visual style
- Add progression keywords (young → adult → elderly)

### Asset Mapping

```javascript
// Save one asset per interval (not per scene)
for (let i = 0; i < intervals.length; i++) {
  const image = aiImages[i];
  sceneAssets.push(image);
  
  // Save to database with interval metadata
  db.insert({
    intervalIndex: i,
    intervalStartTime: interval.startTime,
    intervalEndTime: interval.endTime,
    scenesInInterval: interval.scenes.length
  });
}

// Map interval assets to scenes for video composition
function mapAssetsToScenes(scenes, intervalAssets, imageIntervals) {
  for (const scene of scenes) {
    const sceneMidpoint = calculateMidpoint(scene);
    const intervalIndex = findIntervalIndex(sceneMidpoint);
    sceneAssets.push(intervalAssets[intervalIndex]);
  }
}
```

---

## 💾 Database Schema

### Jobs Table
```sql
CREATE TABLE jobs (
  id TEXT PRIMARY KEY,              -- UUID
  userId TEXT DEFAULT 'demo-user',
  inputMode TEXT NOT NULL,          -- 'prompt' or 'script'
  text TEXT NOT NULL,               -- User input
  voiceId TEXT NOT NULL,            -- TTS voice
  lengthSec INTEGER NOT NULL,       -- Target duration
  imageSource TEXT NOT NULL,        -- 'ai_generated' or 'stock_images'
  scriptStyle TEXT NOT NULL,        -- 'default', 'promo', 'educational'
  captions INTEGER NOT NULL,        -- 0 or 1
  captionStyle TEXT DEFAULT 'tiktok', -- 'tiktok', 'youtube', 'minimal'
  watermark INTEGER NOT NULL,       -- 0 or 1
  status TEXT NOT NULL,             -- 'queued', 'running', 'done', 'failed'
  progress INTEGER DEFAULT 0,       -- 0-100
  currentStep TEXT,                 -- Current processing step
  outputUrl TEXT,                   -- /api/videos/{id}.mp4
  thumbnailUrl TEXT,                -- /api/thumbnails/{id}.jpg
  durationSec INTEGER,              -- Actual video duration
  title TEXT,                       -- Generated title
  hashtags TEXT,                    -- JSON array
  finalScript TEXT,                 -- Generated/used script
  errorCode TEXT,                   -- Error code if failed
  errorMessage TEXT,                -- Error details
  createdAt INTEGER NOT NULL,       -- Unix timestamp
  updatedAt INTEGER NOT NULL        -- Unix timestamp
);
```

### Assets Table
```sql
CREATE TABLE assets (
  id TEXT PRIMARY KEY,              -- UUID
  jobId TEXT NOT NULL,              -- Foreign key to jobs
  sceneIndex INTEGER NOT NULL,      -- Interval index (not scene!)
  type TEXT NOT NULL,               -- 'image' or 'video'
  provider TEXT NOT NULL,           -- 'AI Generated (Picsart)' or 'Pexels'
  sourceUrl TEXT NOT NULL,          -- Asset URL
  licenseMeta TEXT,                 -- JSON metadata
  selectedRank INTEGER,             -- Selection rank
  fallbackUsed INTEGER DEFAULT 0    -- 0 or 1
);
```

**licenseMeta JSON Structure:**
```json
{
  "photographer": "AI Generated (Picsart)",
  "prompt": "Napoleon Bonaparte as young...",
  "intervalIndex": 0,
  "intervalStartTime": 0.0,
  "intervalEndTime": 8.5,
  "intervalDuration": 8.5,
  "scenesInInterval": 2
}
```

---

## 🔌 API Endpoints

### Jobs API

**POST /api/jobs**
Create new video generation job
```json
Request:
{
  "inputMode": "prompt",
  "text": "Napoleon Bonaparte life story",
  "voiceId": "female_neutral",
  "lengthSec": 30,
  "imageSource": "ai_generated",
  "scriptStyle": "default",
  "captions": 1,
  "captionStyle": "tiktok",
  "watermark": 0
}

Response:
{
  "jobId": "uuid",
  "status": "queued"
}
```

**GET /api/jobs/:id**
Get job status and details
```json
Response:
{
  "id": "uuid",
  "status": "running",
  "progress": 45,
  "currentStep": "images_generation",
  "outputUrl": null,
  "thumbnailUrl": null,
  "createdAt": 1706400000,
  "updatedAt": 1706400030
}
```

**GET /api/jobs**
List all jobs (with pagination)
```json
Response:
{
  "jobs": [...],
  "total": 10,
  "page": 1,
  "limit": 20
}
```

### Media API

**GET /api/videos/:id.mp4**
Download generated video

**GET /api/thumbnails/:id.jpg**
Download video thumbnail

### Utility APIs

**POST /api/script/generate**
Generate script only (without video)

**POST /api/metadata/generate**
Generate title and hashtags for script

**GET /api/settings**
Get available voices, styles, etc.

---

## ⚙️ Configuration

### Environment Variables

**Backend (.env)**
```bash
# Server
PORT=3001
STORAGE_PATH=./storage
DATABASE_PATH=./database.db

# AI Services
GROQ_API_KEY=gsk_xxx
PICSART_API_KEY=xxx
GLADIA_API_KEY=xxx
PEXELS_API_KEY=xxx (optional fallback)

# FFmpeg (optional)
FFMPEG_PATH=/usr/bin/ffmpeg
```

**Frontend (.env.local)**
```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
```

### Service Configuration

**Script Generation:**
```javascript
const CONFIG = {
  targetDuration: 30,      // seconds
  targetWords: 75,         // words
  temperature: 0.5,        // LLM temperature
  maxTokens: 800          // Max response tokens
};
```

**Image Intervals:**
```javascript
const CONFIG = {
  minInterval: 7,          // seconds
  maxInterval: 10,         // seconds
  avgInterval: 8.5        // seconds
};
```

**Video Composition:**
```javascript
const CONFIG = {
  resolution: {
    width: 1080,
    height: 1920
  },
  fps: 30,
  videoBitrate: '2000k',
  audioBitrate: '128k'
};
```

---

## 🚀 Deployment

### Prerequisites
- Node.js 22+
- FFmpeg installed
- API keys for all services

### Installation

```bash
# Clone repository
git clone <repo-url>
cd vidspark-ai

# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
npm install

# Setup environment variables
cp .env.example .env
# Edit .env with your API keys

# Initialize database
npm start  # Will auto-create database.db
```

### Running

**Development:**
```bash
# Terminal 1: Backend
cd backend
npm start

# Terminal 2: Frontend
npm run dev
```

**Production:**
```bash
# Build frontend
npm run build

# Start services
pm2 start backend/server.js --name vidspark-backend
pm2 start npm --name vidspark-frontend -- start

# Or use Docker
docker-compose up -d
```

### Storage Structure
```
storage/
├── temp/           # Temporary files (auto-cleanup)
│   ├── tts_*.wav
│   ├── scene_*.jpg
│   └── clip_*.mp4
├── outputs/        # Final videos
│   └── {jobId}.mp4
└── thumbnails/     # Video thumbnails
    └── {jobId}.jpg
```

---

## 📊 Performance Metrics

### Typical Generation Times
- Script Generation: 2-3 seconds
- TTS Generation: 3-5 seconds
- STT Processing: 10-20 seconds
- Image Generation: 10-15 seconds (3-4 images)
- Video Composition: 20-30 seconds
- **Total: 45-75 seconds**

### API Costs (per video)
- Groq LLM: ~$0.0001
- Groq TTS: ~$0.001
- Gladia STT: ~$0.005
- Picsart AI: ~$0.04 (4 images × $0.01)
- **Total: ~$0.046 per video**

### Resource Usage
- CPU: High during video composition
- Memory: ~500MB per concurrent job
- Storage: ~50MB per video
- Bandwidth: ~10MB upload + 50MB download

---

## 🔧 Troubleshooting

### Common Issues

**1. Gladia STT Timeout**
```
⚠️ Gladia STT timeout after 60 attempts
⚠️ Falling back to estimated timing
```
**Solution:** Normal for long videos, fallback works fine

**2. Picsart Generation Failed**
```
❌ Picsart generation failed
⚠️ Using Pexels fallback
```
**Solution:** Check API key and quota

**3. FFmpeg Not Found**
```
Error: ffmpeg not found
```
**Solution:** Install FFmpeg and set FFMPEG_PATH

**4. Short Script Generated**
```
📝 Generated script: 45 words (target: 75)
```
**Solution:** LLM variance, acceptable if > 60 words

---

## 📝 Best Practices

### Script Writing
- ✅ Use engaging hooks
- ✅ Tell a story with flow
- ✅ Repeat main topic naturally
- ❌ Avoid lists and bullet points
- ❌ No hashtags in script

### Image Generation
- ✅ Maintain visual consistency
- ✅ Use descriptive prompts
- ✅ Include era/time period
- ❌ Don't change character appearance
- ❌ Avoid generic prompts

### Video Composition
- ✅ Use word-level timestamps
- ✅ Apply appropriate caption style
- ✅ Test on target platform
- ❌ Don't exceed 60 seconds
- ❌ Avoid low-quality assets

---

## 🎓 Learning Resources

### Key Concepts
1. **Timeline Intervals:** Why 7-10 seconds?
   - Optimal attention span
   - Smooth visual transitions
   - Cost-effective

2. **Visual Consistency:** Why main topic analysis?
   - Professional look
   - Better storytelling
   - Viewer retention

3. **Word-level Captions:** Why Gladia?
   - Perfect synchronization
   - Karaoke effects
   - Accessibility

### Further Reading
- FFmpeg Documentation
- Groq API Reference
- Picsart AI Documentation
- Next.js App Router Guide

---

## 📄 License

Proprietary - All Rights Reserved

---

## 👥 Support

For issues and questions:
- GitHub Issues: [repo-url]/issues
- Email: support@vidspark.ai
- Documentation: [docs-url]

---

**Last Updated:** 2025-01-28  
**Version:** 2.0  
**Status:** ✅ Production Ready
