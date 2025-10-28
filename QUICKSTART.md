# 🚀 VidSpark AI - Quick Start Guide

Get up and running in 5 minutes!

---

## ⚡ Prerequisites

Before you begin, make sure you have:

- ✅ **Node.js 22+** installed
- ✅ **FFmpeg** installed ([Download](https://ffmpeg.org/download.html))
- ✅ **API Keys** ready:
  - [Groq API Key](https://console.groq.com) (LLM + TTS)
  - [Picsart API Key](https://picsart.io) (Image Generation)
  - [Gladia API Key](https://gladia.io) (Speech-to-Text)

---

## 📦 Installation

### Step 1: Clone & Install

```bash
# Clone the repository
git clone <repo-url>
cd vidspark-ai

# Install frontend dependencies
npm install

# Install backend dependencies
cd backend
npm install
cd ..
```

### Step 2: Configure Environment

```bash
# Copy environment template
cp backend/.env.example backend/.env

# Edit with your API keys
nano backend/.env  # or use your favorite editor
```

**backend/.env:**
```bash
# Required API Keys
GROQ_API_KEY=gsk_your_key_here
PICSART_API_KEY=your_key_here
GLADIA_API_KEY=your_key_here

# Optional (defaults work fine)
PORT=3001
STORAGE_PATH=./storage
DATABASE_PATH=./database.db
```

### Step 3: Verify FFmpeg

```bash
# Check if FFmpeg is installed
ffmpeg -version

# If not installed:
# Windows: choco install ffmpeg
# Mac: brew install ffmpeg
# Linux: sudo apt install ffmpeg
```

---

## 🎬 Running the Application

### Development Mode

**Terminal 1 - Backend:**
```bash
cd backend
npm start
```

**Terminal 2 - Frontend:**
```bash
npm run dev
```

**Access:**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- Health Check: http://localhost:3001/api/health

---

## 🎯 Generate Your First Video

### Using the UI

1. Open http://localhost:3000
2. Enter a prompt: `"Napoleon Bonaparte life story"`
3. Select voice: `Female Neutral`
4. Choose image source: `AI Generated`
5. Enable captions: `Yes`
6. Click **Generate Video**
7. Wait 45-75 seconds
8. Download your video!

### Using the API

```bash
curl -X POST http://localhost:3001/api/jobs \
  -H "Content-Type: application/json" \
  -d '{
    "inputMode": "prompt",
    "text": "Napoleon Bonaparte life story",
    "voiceId": "female_neutral",
    "lengthSec": 30,
    "imageSource": "ai_generated",
    "scriptStyle": "default",
    "captions": 1,
    "captionStyle": "tiktok",
    "watermark": 0
  }'
```

**Response:**
```json
{
  "jobId": "abc-123-def-456",
  "status": "queued"
}
```

**Check Status:**
```bash
curl http://localhost:3001/api/jobs/abc-123-def-456
```

**Download Video:**
```bash
curl http://localhost:3001/api/videos/abc-123-def-456.mp4 -o video.mp4
```

---

## 🎨 Configuration Options

### Voice Options
- `female_neutral` - Celeste (PlayAI)
- `female_warm` - Arista (PlayAI)
- `male_neutral` - Calum (PlayAI)
- `male_energetic` - Briggs (PlayAI)

### Script Styles
- `default` - Natural, engaging, conversational
- `promo` - Exciting, call-to-action focused
- `educational` - Informative, structured

### Caption Styles
- `tiktok` - Bold, large, high contrast
- `youtube` - Clean, readable
- `minimal` - Subtle, elegant

### Image Sources
- `ai_generated` - Picsart AI (recommended)
- `stock_images` - Pexels fallback
- `stock_videos` - Pexels videos

---

## 📊 Understanding the Output

### What You Get

**Video File:**
- Format: MP4 (H.264)
- Resolution: 1080×1920 (9:16)
- Duration: ~30 seconds
- FPS: 30
- File Size: ~50MB

**Thumbnail:**
- Format: JPEG
- Resolution: 1080×1920
- Extracted at: 2 seconds

**Metadata:**
- Generated title
- Suggested hashtags
- Final script used
- Generation timestamp

---

## 🔍 Monitoring Progress

### Progress Steps

1. **Voice Generation (10-25%)**
   - Generating script
   - Creating audio
   - Getting word timestamps

2. **Image Generation (30-50%)**
   - Creating timeline intervals
   - Analyzing main topic
   - Generating AI images

3. **Subtitle Integration (60-70%)**
   - Creating SRT file
   - Applying caption style

4. **Video Composition (75-100%)**
   - Processing clips
   - Adding audio
   - Burning captions
   - Generating thumbnail

### Real-time Updates

The UI automatically polls for updates every 2 seconds:

```javascript
// Frontend automatically handles this
const { data } = await fetch(`/api/jobs/${jobId}`);
console.log(`Progress: ${data.progress}%`);
console.log(`Step: ${data.currentStep}`);
```

---

## 🐛 Troubleshooting

### Common Issues

**1. "FFmpeg not found"**
```bash
# Install FFmpeg
# Windows: choco install ffmpeg
# Mac: brew install ffmpeg
# Linux: sudo apt install ffmpeg

# Or set path manually in backend/.env
FFMPEG_PATH=/usr/bin/ffmpeg
```

**2. "API Key Invalid"**
```bash
# Check your .env file
cat backend/.env

# Make sure keys are correct (no quotes, no spaces)
GROQ_API_KEY=gsk_abc123
```

**3. "Port 3001 already in use"**
```bash
# Change port in backend/.env
PORT=3002

# Or kill existing process
# Windows: netstat -ano | findstr :3001
# Mac/Linux: lsof -ti:3001 | xargs kill
```

**4. "Gladia STT timeout"**
```
⚠️ This is normal for long videos
✅ System automatically falls back to estimated timing
✅ Video still generates successfully
```

**5. "Short script generated (< 60 words)"**
```
⚠️ LLM variance is normal
✅ Acceptable if > 60 words
✅ Video will be shorter (~20-25s)
```

---

## 📁 File Locations

### Generated Files

```
backend/storage/
├── temp/              # Temporary files (auto-cleanup)
│   ├── tts_*.wav     # Audio files
│   ├── scene_*.jpg   # Downloaded images
│   └── clip_*.mp4    # Processed clips
├── outputs/           # Final videos
│   └── {jobId}.mp4
└── thumbnails/        # Video thumbnails
    └── {jobId}.jpg
```

### Database

```
backend/database.db    # SQLite database
- Jobs table: All generation jobs
- Assets table: Image/video metadata
```

---

## 🎓 Next Steps

### Learn More

1. **[Complete Documentation](./DOCUMENTATION.md)**
   - Full technical details
   - Architecture overview
   - API reference

2. **[Video Generation Pipeline](./DOCUMENTATION.md#video-generation-pipeline)**
   - Understand each step
   - Optimization tips

3. **[Timeline Intervals System](./DOCUMENTATION.md#image-generation-system)**
   - Why 7-10 seconds?
   - Visual consistency strategy

### Customize

1. **Adjust Script Length**
   - Edit `backend/services/groq.js`
   - Change `targetWords` variable

2. **Modify Intervals**
   - Edit `backend/services/scenePlanner.js`
   - Adjust `MIN_INTERVAL` and `MAX_INTERVAL`

3. **Add Custom Voices**
   - Update `VOICE_MAP` in `backend/services/groq.js`
   - Add Groq TTS voice IDs

---

## 🚀 Production Deployment

### Build for Production

```bash
# Build frontend
npm run build

# Test production build
npm start
```

### Using PM2

```bash
# Install PM2
npm install -g pm2

# Start services
pm2 start backend/server.js --name vidspark-backend
pm2 start npm --name vidspark-frontend -- start

# Save configuration
pm2 save
pm2 startup
```

### Using Docker

```bash
# Build and run
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

---

## 📊 Performance Tips

### Optimize Generation Time

1. **Use Gladia STT** (word-level captions)
   - More accurate
   - Better synchronization
   - Worth the extra 10-15s

2. **AI Images vs Stock**
   - AI: Better quality, slower (10-15s)
   - Stock: Faster (5s), less consistent

3. **Concurrent Jobs**
   - System handles 1 job at a time
   - Queue additional jobs
   - They process sequentially

### Reduce Costs

1. **Optimize Script Length**
   - 30s = 4 images (~$0.04)
   - 20s = 3 images (~$0.03)
   - 15s = 2 images (~$0.02)

2. **Use Stock Images**
   - Free with Pexels
   - Faster generation
   - Less consistent visuals

---

## 🆘 Getting Help

### Resources

- **Documentation:** [DOCUMENTATION.md](./DOCUMENTATION.md)
- **GitHub Issues:** [Report a bug](https://github.com/yourusername/vidspark-ai/issues)
- **Email:** support@vidspark.ai

### Debug Mode

```bash
# Enable verbose logging
DEBUG=* npm start

# Check logs
tail -f backend/logs/app.log
```

---

## ✅ Checklist

Before generating your first video:

- [ ] Node.js 22+ installed
- [ ] FFmpeg installed and in PATH
- [ ] All API keys configured in `.env`
- [ ] Backend running on port 3001
- [ ] Frontend running on port 3000
- [ ] Health check returns `{"status": "ok"}`

---

**Ready to create amazing videos! 🎬**

**Questions?** Check [DOCUMENTATION.md](./DOCUMENTATION.md) or open an issue.

---

**Last Updated:** 2025-01-28  
**Version:** 2.0
