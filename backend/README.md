# VidSpark AI Backend

Express.js backend for automated video generation.

---

## 📁 Structure

```
backend/
├── config/
│   └── database.js          # SQLite database setup
├── routes/
│   ├── jobs.js             # Job management API
│   ├── script.js           # Script generation API
│   ├── metadata.js         # Title/hashtags API
│   └── settings.js         # Configuration API
├── services/
│   ├── groq.js             # LLM + TTS (Groq)
│   ├── picsart.js          # Image generation (Picsart AI)
│   ├── gladia.js           # Speech-to-text (Gladia)
│   ├── pexels.js           # Stock media (Pexels)
│   ├── scenePlanner.js     # Scene & interval planning
│   ├── videoComposer.js    # FFmpeg video composition
│   └── jobProcessor.js     # Main job orchestration
├── storage/
│   ├── temp/               # Temporary files
│   ├── outputs/            # Final videos
│   └── thumbnails/         # Video thumbnails
├── .env                    # Environment variables
├── .env.example            # Environment template
├── database.db             # SQLite database
├── package.json            # Dependencies
├── server.js               # Express server
└── README.md               # This file
```

---

## 🚀 Quick Start

```bash
# Install dependencies
npm install

# Configure environment
cp .env.example .env
# Edit .env with your API keys

# Start server
npm start

# Development mode (auto-reload)
npm run dev
```

---

## ⚙️ Environment Variables

```bash
# Server Configuration
PORT=3001
STORAGE_PATH=./storage
DATABASE_PATH=./database.db

# AI Services (Required)
GROQ_API_KEY=gsk_xxx
PICSART_API_KEY=xxx
GLADIA_API_KEY=xxx

# Optional Services
PEXELS_API_KEY=xxx          # Fallback images

# FFmpeg (Optional)
FFMPEG_PATH=/usr/bin/ffmpeg  # Auto-detected if in PATH
```

---

## 🔌 API Endpoints

### Jobs

**POST /api/jobs**
Create new video generation job

**GET /api/jobs/:id**
Get job status and details

**GET /api/jobs**
List all jobs (paginated)

### Media

**GET /api/videos/:id.mp4**
Download generated video

**GET /api/thumbnails/:id.jpg**
Download video thumbnail

### Utilities

**POST /api/script/generate**
Generate script only

**POST /api/metadata/generate**
Generate title and hashtags

**GET /api/settings**
Get available voices, styles, etc.

**GET /api/health**
Health check endpoint

---

## 🎬 Video Generation Flow

```
1. Job Created (queued)
   ↓
2. Voice Generation (10-25%)
   - Generate script (Groq LLM)
   - Plan scenes
   - Generate audio (Groq TTS)
   - Get word timestamps (Gladia STT)
   ↓
3. Image Generation (30-50%)
   - Create timeline intervals
   - Analyze main topic
   - Generate AI images (Picsart)
   - Map images to scenes
   ↓
4. Subtitle Integration (60-70%)
   - Generate SRT file
   - Create ASS file with style
   ↓
5. Video Composition (75-100%)
   - Download assets
   - Process clips (upscale, effects)
   - Concatenate clips
   - Add audio
   - Burn captions
   - Generate thumbnail
   ↓
6. Job Complete (done)
```

---

## 🛠️ Services

### groq.js
- **Script Generation:** Llama 3.3 70B (75 words, 30s)
- **Text-to-Speech:** PlayAI voices (Groq TTS)
- **Main Topic Analysis:** Extract character, era, style
- **Context Extraction:** Scene visual elements

### picsart.js
- **Image Generation:** Text2Image API
- **Visual Consistency:** Main topic integration
- **Context Awareness:** Previous scenes analysis
- **Prompt Optimization:** Detailed, accurate prompts

### gladia.js
- **Speech-to-Text:** Word-level timestamps
- **Transcription:** High accuracy
- **Fallback:** Estimated timing if fails

### scenePlanner.js
- **Scene Planning:** Split script into sentences
- **Duration Calculation:** 2.5 words/second
- **Scene Merging:** Combine short scenes (< 2s)
- **Scene Splitting:** Split long scenes (> 10s)
- **Timeline Intervals:** 7-10s intervals for images

### videoComposer.js
- **Asset Download:** Images/videos from URLs
- **Clip Processing:** Upscale to 1080×1920, effects
- **Video Concatenation:** FFmpeg concat
- **Caption Burning:** ASS subtitles
- **Thumbnail Generation:** Extract frame at 2s

### jobProcessor.js
- **Job Orchestration:** Main workflow controller
- **Progress Tracking:** Update job status
- **Error Handling:** Graceful failures
- **Database Updates:** Save job and asset data

---

## 💾 Database Schema

### jobs
```sql
id TEXT PRIMARY KEY
userId TEXT
inputMode TEXT              -- 'prompt' or 'script'
text TEXT                   -- User input
voiceId TEXT                -- TTS voice
lengthSec INTEGER           -- Target duration
imageSource TEXT            -- 'ai_generated' or 'stock_images'
scriptStyle TEXT            -- 'default', 'promo', 'educational'
captions INTEGER            -- 0 or 1
captionStyle TEXT           -- 'tiktok', 'youtube', 'minimal'
watermark INTEGER           -- 0 or 1
status TEXT                 -- 'queued', 'running', 'done', 'failed'
progress INTEGER            -- 0-100
currentStep TEXT            -- Current processing step
outputUrl TEXT              -- /api/videos/{id}.mp4
thumbnailUrl TEXT           -- /api/thumbnails/{id}.jpg
durationSec INTEGER         -- Actual video duration
title TEXT                  -- Generated title
hashtags TEXT               -- JSON array
finalScript TEXT            -- Generated/used script
errorCode TEXT              -- Error code if failed
errorMessage TEXT           -- Error details
createdAt INTEGER           -- Unix timestamp
updatedAt INTEGER           -- Unix timestamp
```

### assets
```sql
id TEXT PRIMARY KEY
jobId TEXT                  -- Foreign key to jobs
sceneIndex INTEGER          -- Interval index
type TEXT                   -- 'image' or 'video'
provider TEXT               -- 'AI Generated (Picsart)' or 'Pexels'
sourceUrl TEXT              -- Asset URL
licenseMeta TEXT            -- JSON metadata
selectedRank INTEGER        -- Selection rank
fallbackUsed INTEGER        -- 0 or 1
```

---

## 🔧 Configuration

### Script Generation
```javascript
// services/groq.js
const CONFIG = {
  targetDuration: 30,      // seconds
  targetWords: 75,         // words
  temperature: 0.5,        // LLM temperature
  maxTokens: 800          // Max response tokens
};
```

### Timeline Intervals
```javascript
// services/scenePlanner.js
const CONFIG = {
  minInterval: 7,          // seconds
  maxInterval: 10,         // seconds
  avgInterval: 8.5        // seconds
};
```

### Video Composition
```javascript
// services/videoComposer.js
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

## 📊 Performance

### Typical Generation Times
- Script Generation: 2-3s
- TTS Generation: 3-5s
- STT Processing: 10-20s
- Image Generation: 10-15s (3-4 images)
- Video Composition: 20-30s
- **Total: 45-75 seconds**

### Resource Usage
- CPU: High during video composition
- Memory: ~500MB per concurrent job
- Storage: ~50MB per video
- Bandwidth: ~10MB upload + 50MB download

---

## 🐛 Debugging

### Enable Verbose Logging
```bash
DEBUG=* npm start
```

### Check Logs
```bash
# View real-time logs
tail -f logs/app.log

# Search for errors
grep ERROR logs/app.log
```

### Test Individual Services
```javascript
// Test script generation
import { generateScript } from './services/groq.js';
const script = await generateScript('Napoleon Bonaparte', 30, 'default');
console.log(script);

// Test image generation
import { generateMultipleImages } from './services/picsart.js';
const images = await generateMultipleImages(scenes, contexts, mainTopic);
console.log(images);
```

---

## 🔒 Security

### API Keys
- Store in `.env` file (never commit)
- Use environment variables in production
- Rotate keys regularly

### File Storage
- Temporary files auto-cleanup
- Validate file uploads
- Sanitize file names

### Database
- Use parameterized queries
- Regular backups
- Limit query results

---

## 📦 Dependencies

### Core
- `express` - Web framework
- `cors` - CORS middleware
- `dotenv` - Environment variables

### AI Services
- `groq-sdk` - Groq API client
- `node-fetch` - HTTP requests (Picsart, Gladia)
- `axios` - HTTP client (Pexels)

### Video Processing
- `fluent-ffmpeg` - FFmpeg wrapper
- `sharp` - Image processing (optional)

### Database
- `sql.js` - SQLite in Node.js
- `uuid` - UUID generation

### Utilities
- `form-data` - Multipart form data
- `node-cron` - Scheduled tasks (cleanup)

---

## 🚀 Deployment

### Production Build
```bash
# Install production dependencies only
npm install --production

# Start with PM2
pm2 start server.js --name vidspark-backend

# Save PM2 configuration
pm2 save
pm2 startup
```

### Docker
```dockerfile
FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install --production
COPY . .
EXPOSE 3001
CMD ["node", "server.js"]
```

### Environment
```bash
# Production environment variables
NODE_ENV=production
PORT=3001
STORAGE_PATH=/var/vidspark/storage
DATABASE_PATH=/var/vidspark/database.db
```

---

## 📚 Further Reading

- [Complete Documentation](../DOCUMENTATION.md)
- [Quick Start Guide](../QUICKSTART.md)
- [API Reference](../DOCUMENTATION.md#api-endpoints)

---

**Last Updated:** 2025-01-28  
**Version:** 2.0
