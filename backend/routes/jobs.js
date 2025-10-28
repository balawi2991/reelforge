import express from 'express';
import { v4 as uuidv4 } from 'uuid';
import db from '../config/database.js';
import { processJob } from '../services/jobProcessor.js';

const router = express.Router();

// Create new job
router.post('/', async (req, res) => {
  try {
    const { inputMode, text, options } = req.body;

    // Validation
    if (!inputMode || !text || !options) {
      console.log('Missing fields:', { inputMode, text: !!text, options: !!options });
      return res.status(400).json({ error: 'Missing required fields' });
    }

    if (text.length < 20 || text.length > 800) {
      console.log('Text length invalid:', text.length);
      return res.status(400).json({ error: 'Text must be between 20-800 characters' });
    }

    console.log('Creating job:', { inputMode, textLength: text.length, voiceId: options.voiceId });

    const jobId = uuidv4();
    const now = Date.now();

    // Insert job
    db.prepare(`
      INSERT INTO jobs (
        id, userId, inputMode, text, voiceId, lengthSec, imageSource, 
        scriptStyle, captions, captionStyle, watermark, status, createdAt, updatedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      jobId,
      'demo-user',
      inputMode,
      text,
      options.voiceId,
      options.lengthSec,
      options.imageSource,
      options.scriptStyle,
      options.captions ? 1 : 0,
      options.captionStyle || 'tiktok',
      options.watermark ? 1 : 0,
      'queued',
      now,
      now
    );

    // Start processing (async)
    setImmediate(() => processJob(jobId));

    res.json({ jobId });
  } catch (error) {
    console.error('Create job error:', error);
    res.status(500).json({ error: 'Failed to create job' });
  }
});

// Get job status
router.get('/:jobId', (req, res) => {
  try {
    const { jobId } = req.params;
    const job = db.prepare('SELECT * FROM jobs WHERE id = ?').get(jobId);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.json({
      status: job.status,
      progress: job.progress,
      currentStep: job.currentStep,
      outputUrl: job.outputUrl,
      thumbnailUrl: job.thumbnailUrl,
      durationSec: job.durationSec,
      title: job.title,
      hashtags: job.hashtags ? JSON.parse(job.hashtags) : [],
      finalScript: job.finalScript,
      errorCode: job.errorCode,
      errorMessage: job.errorMessage,
    });
  } catch (error) {
    console.error('Get job error:', error);
    res.status(500).json({ error: 'Failed to get job status' });
  }
});

// List user jobs
router.get('/', (req, res) => {
  try {
    const jobs = db.prepare(`
      SELECT id, title, durationSec, thumbnailUrl, createdAt, status
      FROM jobs 
      WHERE userId = ? AND status = 'done'
      ORDER BY createdAt DESC
      LIMIT 50
    `).all('demo-user');

    res.json({ jobs });
  } catch (error) {
    console.error('List jobs error:', error);
    res.status(500).json({ error: 'Failed to list jobs' });
  }
});

export default router;
