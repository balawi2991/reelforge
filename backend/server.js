import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import jobsRouter from './routes/jobs.js';
import scriptRouter from './routes/script.js';
import metadataRouter from './routes/metadata.js';
import settingsRouter from './routes/settings.js';
import { startJobQueue } from './services/jobProcessor.js';
import db from './config/database.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/jobs', jobsRouter);
app.use('/api/script', scriptRouter);
app.use('/api/metadata', metadataRouter);
app.use('/api/settings', settingsRouter);

// Serve static files (videos, thumbnails)
const STORAGE_PATH = process.env.STORAGE_PATH || './storage';
app.use('/api/videos', express.static(path.join(__dirname, STORAGE_PATH, 'outputs')));
app.use('/api/thumbnails', express.static(path.join(__dirname, STORAGE_PATH, 'thumbnails')));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Server error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 VidSpark AI Backend running on http://localhost:${PORT}`);
  console.log(`📁 Storage path: ${STORAGE_PATH}`);
  console.log(`🗄️  Database: ${process.env.DATABASE_PATH || './database.db'}`);
  
  // Start job queue processor
  startJobQueue();
  console.log('✅ Job queue processor started');
});

export default app;
