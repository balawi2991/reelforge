import express from 'express';
import { generateTitleAndHashtags } from '../services/groq.js';

const router = express.Router();

router.post('/title', async (req, res) => {
  try {
    const { script } = req.body;

    if (!script) {
      return res.status(400).json({ error: 'Script is required' });
    }

    const metadata = await generateTitleAndHashtags(script);

    res.json(metadata);
  } catch (error) {
    console.error('Generate metadata error:', error);
    res.status(500).json({ error: 'Failed to generate metadata' });
  }
});

export default router;
