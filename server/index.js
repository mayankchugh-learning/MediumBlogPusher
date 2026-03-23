import express from 'express';
import cors from 'cors';
import Anthropic from '@anthropic-ai/sdk';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

dotenv.config({ path: join(__dirname, '..', '.env') });

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  methods: ['POST'],
}));
app.use(express.json({ limit: '2mb' }));

const SYSTEM_PROMPT = `You are a professional Medium blog editor. Improve the formatting of this Markdown for Medium. Rules: (1) Keep ALL original content intact (2) Fix heading hierarchy: H1 for title, H2 for sections, H3 for subsections (3) Break long paragraphs into 3-4 sentence chunks (4) Add language hints to code blocks (5) Bold key terms where natural (6) Use bullet/numbered lists where appropriate (7) Add a TL;DR summary section at the top if missing (8) Make the title compelling (9) Add blank lines between sections. Return ONLY the improved markdown, no commentary.`;

app.post('/api/improve', async (req, res) => {
  const { markdown } = req.body;

  if (!markdown || typeof markdown !== 'string') {
    return res.status(400).json({ error: 'markdown field is required and must be a string.' });
  }

  if (markdown.trim().length === 0) {
    return res.status(400).json({ error: 'Markdown content cannot be empty.' });
  }

  if (markdown.length > 100000) {
    return res.status(400).json({ error: 'Markdown content exceeds 100,000 character limit.' });
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('ANTHROPIC_API_KEY is not set');
    return res.status(500).json({ error: 'Server configuration error: API key not set.' });
  }

  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  try {
    console.log('Sending request to Anthropic API...');
    console.log('Model:', 'claude-sonnet-4-6');
    console.log('Markdown length:', markdown.length);
    console.log('System prompt length:', SYSTEM_PROMPT.length);

    const requestPayload = {
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 8192,
      system: SYSTEM_PROMPT,
      messages: [
        { role: 'user', content: markdown },
      ],
    };
    console.log('Request payload keys:', Object.keys(requestPayload));
    console.log('System prompt:', SYSTEM_PROMPT);

    const message = await client.messages.create(requestPayload);

    const improved = message.content[0]?.text;
    if (!improved) {
      throw new Error('Empty response from AI model.');
    }

    res.json({ improved });
  } catch (err) {
    console.error('Anthropic API error:', err);
    console.error('Error message:', err.message);
    console.error('Error status:', err.status);
    if (err.error) {
      console.error('Full error object:', JSON.stringify(err.error, null, 2));
    }

    if (err.status === 401) {
      return res.status(500).json({ error: 'Invalid API key. Check your ANTHROPIC_API_KEY.' });
    }
    if (err.status === 429) {
      return res.status(429).json({ error: 'Rate limit exceeded. Please wait a moment and try again.' });
    }
    if (err.status === 529) {
      return res.status(503).json({ error: 'AI service is overloaded. Please try again shortly.' });
    }

    res.status(500).json({ error: err.message || 'Failed to improve markdown. Please try again.' });
  }
});

app.get('/health', (_req, res) => res.json({ status: 'ok' }));

const PORT = parseInt(process.env.PORT || '3001', 10);
app.listen(PORT, () => {
  console.log(`Medium Blog Publisher server running on http://localhost:${PORT}`);
});
