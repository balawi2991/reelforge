# 🎬 VidSpark AI

**Automated Short-Form Video Generation Platform**

Generate engaging vertical videos (9:16) for TikTok, Instagram Reels, and YouTube Shorts using AI.

[![Version](https://img.shields.io/badge/version-2.0-blue.svg)](https://github.com/yourusername/vidspark-ai)
[![Status](https://img.shields.io/badge/status-production-green.svg)](https://github.com/yourusername/vidspark-ai)
[![License](https://img.shields.io/badge/license-proprietary-red.svg)](LICENSE)

---

## ✨ Features

- 🤖 **AI Script Generation** - 30-second engaging scripts (75 words)
- 🎙️ **Natural Text-to-Speech** - Groq TTS with multiple voices
- 🖼️ **AI Image Generation** - Picsart AI with visual consistency
- ⏱️ **Timeline Intervals** - 3-4 images (7-10s each)
- 📝 **Word-Level Captions** - Synchronized with Gladia STT
- 🎨 **Multiple Caption Styles** - TikTok, YouTube, Minimal
- 🎬 **Automated Composition** - FFmpeg-powered video creation
- 📊 **Real-time Progress** - Track generation status

---

## 🚀 Quick Start

### Prerequisites

- Node.js 22+
- FFmpeg installed
- API Keys:
  - Groq API (LLM + TTS)
  - Picsart API (Image Generation)
  - Gladia API (Speech-to-Text)

### Installation

```bash
# Clone repository
git clone <repo-url>
cd vidspark-ai

# Install dependencies
npm install
cd backend && npm install && cd ..

# Setup environment
cp backend/.env.example backend/.env
# Edit backend/.env with your API keys

# Start services
npm run dev          # Frontend (http://localhost:3000)
cd backend && npm start  # Backend (http://localhost:3001)
```

### Environment Variables

**backend/.env:**
```bash
GROQ_API_KEY=gsk_xxx
PICSART_API_KEY=xxx
GLADIA_API_KEY=xxx
PORT=3001
STORAGE_PATH=./storage
```

---

## 📖 Documentation

**[📚 Complete Documentation](./DOCUMENTATION.md)** - Full technical documentation

**Quick Links:**
- [Architecture Overview](./DOCUMENTATION.md#architecture)
- [Video Generation Pipeline](./DOCUMENTATION.md#video-generation-pipeline)
- [AI Services](./DOCUMENTATION.md#ai-services)
- [API Endpoints](./DOCUMENTATION.md#api-endpoints)
- [Configuration](./DOCUMENTATION.md#configuration)

---

## 🎯 How It Works

```
User Prompt
    ↓
AI Script (30s, 75 words)
    ↓
Text-to-Speech (Groq TTS)
    ↓
Speech-to-Text (Gladia - word timestamps)
    ↓
Timeline Intervals (3-4 intervals, 7-10s each)
    ↓
AI Images (Picsart - visual consistency)
    ↓
Video Composition (FFmpeg + captions)
    ↓
Final Video (1080×1920 MP4)
```

---

## 🖼️ Timeline Intervals System

**Philosophy:** One image per 7-10 second interval

```
30-second video:
├── Interval 1: 0-8.5s   → Image 1
├── Interval 2: 8.5-17s  → Image 2
├── Interval 3: 17-26s   → Image 3
└── Interval 4: 26-30s   → Image 4
```

**Benefits:**
- ✅ Reduces API costs (3-4 images vs 6-8)
- ✅ Better visual engagement
- ✅ Professional pacing
- ✅ Consistent storytelling

---

## 🛠️ Tech Stack

**Backend:**
- Node.js + Express
- SQLite (sql.js)
- FFmpeg (fluent-ffmpeg)

**AI Services:**
- Groq (LLM + TTS)
- Picsart AI (Image Generation)
- Gladia (Speech-to-Text)

**Frontend:**
- Next.js 16 (App Router)
- React 19 + Tailwind CSS
- Radix UI + Lucide Icons

---

## 📊 Performance

**Generation Time:** 45-75 seconds per video

**Breakdown:**
- Script: 2-3s
- TTS: 3-5s
- STT: 10-20s
- Images: 10-15s
- Composition: 20-30s

**Cost per Video:** ~$0.046
- Groq LLM: $0.0001
- Groq TTS: $0.001
- Gladia STT: $0.005
- Picsart AI: $0.04 (4 images)

---

## 🎨 Example Output

**Input:**
```
Prompt: "Napoleon Bonaparte life story"
Voice: Female Neutral
Style: Default
```

**Output:**
- Duration: 30 seconds
- Resolution: 1080×1920 (9:16)
- Images: 4 AI-generated
- Captions: Word-synchronized
- File size: ~50MB

---

## 📁 Project Structure

```
vidspark-ai/
├── app/                    # Next.js app (frontend)
│   ├── dashboard/         # Main dashboard
│   └── login/             # Auth page
├── components/            # React components
│   ├── video-generator.tsx
│   ├── result-panel.tsx
│   └── gallery.tsx
├── backend/               # Express server
│   ├── services/         # Core services
│   │   ├── groq.js       # LLM + TTS
│   │   ├── picsart.js    # Image generation
│   │   ├── gladia.js     # Speech-to-text
│   │   ├── scenePlanner.js
│   │   ├── videoComposer.js
│   │   └── jobProcessor.js
│   ├── routes/           # API routes
│   ├── config/           # Database config
│   └── storage/          # Generated files
├── DOCUMENTATION.md       # Complete docs
├── QUICKSTART.md         # Quick start guide
└── README.md             # This file
```

---

## 🔧 Development

### Running Tests

```bash
# Backend tests
cd backend
npm test

# Frontend tests
npm test
```

### Building for Production

```bash
# Build frontend
npm run build

# Start production
npm start
```

### Docker Deployment

```bash
docker-compose up -d
```

---

## 📝 API Usage

### Create Video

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

### Check Status

```bash
curl http://localhost:3001/api/jobs/{jobId}
```

### Download Video

```bash
curl http://localhost:3001/api/videos/{jobId}.mp4 -o video.mp4
```

---

## 🤝 Contributing

Contributions are welcome! Please read our contributing guidelines first.

1. Fork the repository
2. Create your feature branch
3. Commit your changes
4. Push to the branch
5. Open a Pull Request

---

## 📄 License

Proprietary - All Rights Reserved

---

## 🆘 Support

- **Documentation:** [DOCUMENTATION.md](./DOCUMENTATION.md)
- **Quick Start:** [QUICKSTART.md](./QUICKSTART.md)
- **Issues:** [GitHub Issues](https://github.com/yourusername/vidspark-ai/issues)
- **Email:** support@vidspark.ai

---

## 🎓 Learn More

- [Video Generation Pipeline](./DOCUMENTATION.md#video-generation-pipeline)
- [Timeline Intervals System](./DOCUMENTATION.md#image-generation-system)
- [Visual Consistency Strategy](./DOCUMENTATION.md#visual-consistency-strategy)
- [AI Services Integration](./DOCUMENTATION.md#ai-services)

---

## 🌟 Roadmap

- [ ] Multiple video lengths (15s, 30s, 60s)
- [ ] User authentication
- [ ] Custom branding/watermarks
- [ ] Batch video generation
- [ ] Advanced editing tools
- [ ] Analytics dashboard

---

**Made with ❤️ by VidSpark AI Team**

**Version:** 2.0 | **Status:** ✅ Production Ready | **Last Updated:** 2025-01-28
