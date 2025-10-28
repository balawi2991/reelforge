import express from 'express';
import { generateScript } from '../services/groq.js';

const router = express.Router();

router.post('/generate', async (req, res) => {
  try {
    const { prompt, targetLengthSec, style } = req.body;

    if (!prompt) {
      return res.status(400).json({ error: 'Prompt is required' });
    }

    const script = await generateScript(
      prompt,
      targetLengthSec || 45,
      style || 'default'
    );

    res.json({ script });
  } catch (error) {
    console.error('Generate script error:', error);
    res.status(500).json({ error: 'Failed to generate script' });
  }
});

export default router;
