import express from 'express';
import axios from 'axios';
import Groq from 'groq-sdk';

const router = express.Router();

router.post('/test', async (req, res) => {
  const { providers } = req.body;
  const results = { ok: true, details: {} };

  for (const provider of providers || []) {
    try {
      if (provider === 'groq_llm' || provider === 'groq_tts') {
        const groq = new Groq({ apiKey: process.env.GROQ_API_KEY || 'test' });
        if (process.env.GROQ_API_KEY) {
          await groq.chat.completions.create({
            messages: [{ role: 'user', content: 'test' }],
            model: 'llama-3.3-70b-versatile',
            max_tokens: 5,
          });
        }
        results.details[provider] = 'ok';
      } else if (provider === 'pexels') {
        await axios.get('https://api.pexels.com/v1/search?query=test&per_page=1', {
          headers: { Authorization: process.env.PEXELS_API_KEY },
        });
        results.details[provider] = 'ok';
      }
    } catch (error) {
      results.ok = false;
      results.details[provider] = 'error';
    }
  }

  res.json(results);
});

export default router;
