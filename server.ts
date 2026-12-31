import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '2mb' }));

function isAiDisabledOnServer(): boolean {
  return String(process.env.MOTIONFORGE_DISABLE_AI || '').toLowerCase() === 'true';
}

// Optional Gemini Interactions API client (server-only, never required for startup or editing)
function getGeminiClient(): GoogleGenAI | null {
  if (isAiDisabledOnServer()) return null;
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function isSafeExternalHttpsUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '::1' ||
      host === '0.0.0.0' ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
      host.endsWith('.local') ||
      host.endsWith('.internal')
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

const SCENE_PLAN_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Short production title for the video.' },
    summary: { type: 'string', description: 'One-sentence production summary.' },
    scenes: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          scene_id: { type: 'string' },
          name: { type: 'string' },
          duration: { type: 'number', description: 'Scene duration in seconds (3 to 15).' },
          engine: {
            type: 'string',
            enum: ['2d', 'threejs', 'mixed'],
            description: 'Rendering engine for this scene.',
          },
          visual_type: {
            type: 'string',
            enum: [
              'typography',
              'educational_diagram',
              'anatomical_3d',
              'solar_3d',
              'brain_3d',
              'sculpture_3d',
              'motion_graphics',
            ],
          },
          description: { type: 'string' },
          narration: { type: 'string' },
          headline: { type: 'string' },
          subheadline: { type: 'string' },
          accentColor: { type: 'string' },
          backgroundColor: { type: 'string' },
          labels: {
            type: 'array',
            items: { type: 'string' },
            description: '2 to 4 concise callout labels for educational diagrams or 3D overlays.',
          },
          cameraMovement: {
            type: 'string',
            enum: ['static', 'slow_push_in', 'orbit_360', 'pan_left_to_right', 'top_down_tilt'],
          },
          textAnimation: {
            type: 'string',
            enum: [
              'fade_in',
              'typewriter',
              'word_reveal',
              'letter_reveal',
              'pop_up',
              'floating',
              'tracking',
              'highlight',
            ],
          },
          transition: {
            type: 'string',
            enum: ['cut', 'fade', 'cross_dissolve', 'slide_left', 'slide_right', 'zoom', 'wipe'],
          },
        },
        required: ['scene_id', 'name', 'duration', 'engine', 'visual_type', 'description', 'narration', 'headline'],
      },
    },
  },
  required: ['title', 'scenes'],
};

app.get('/api/ai/status', (_req, res) => {
  const disabled = isAiDisabledOnServer();
  const geminiConfigured = !disabled && Boolean(getGeminiClient());
  const openaiBase = process.env.OPENAI_COMPAT_BASE_URL?.trim() || '';
  const openaiKey = process.env.OPENAI_COMPAT_API_KEY?.trim() || '';
  const openaiConfigured = !disabled && Boolean(openaiKey && isSafeExternalHttpsUrl(openaiBase));

  res.json({
    aiOptional: true,
    serverDisabled: disabled,
    providers: {
      gemini: {
        configured: geminiConfigured,
        model: 'gemini-helium',
      },
      openai_compatible: {
        configured: openaiConfigured,
        model: process.env.OPENAI_COMPAT_MODEL?.trim() || 'gpt-4o-mini',
      },
    },
  });
});

app.post('/api/ai/generate-scenes', async (req, res) => {
  try {
    if (isAiDisabledOnServer()) {
      res.status(503).json({
        error: 'AI is disabled on this server. Continue using Manual Editor or Code / Pseudocode Editor.',
      });
      return;
    }

    const body = req.body ?? {};
    const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
    const stylePreset = typeof body.stylePreset === 'string' ? body.stylePreset : 'scientific_explainer';
    const aspectRatio = typeof body.aspectRatio === 'string' ? body.aspectRatio : '9:16';
    const targetDuration = Number.isFinite(Number(body.targetDuration))
      ? Math.max(10, Math.min(180, Number(body.targetDuration)))
      : 30;
    const provider = typeof body.provider === 'string' ? body.provider : 'gemini';

    if (!prompt || prompt.length < 6) {
      res.status(400).json({ error: 'Please provide a script or topic description of at least 6 characters.' });
      return;
    }

    if (prompt.length > 8000) {
      res.status(400).json({ error: 'Script input exceeds the 8,000-character limit.' });
      return;
    }

    const systemInstruction = `You are a video production director for MotionForge Studio.
Convert the user's script or topic into a structured multi-scene production plan matching the JSON schema.
Rules:
- Produce 4 to 8 cohesive scenes whose total duration approximates ${targetDuration} seconds.
- Do not make every scene the exact same duration; vary durations naturally (4s to 9s) to match each scene's narration length.
- Choose engine="threejs" or "mixed" with visual_type="anatomical_3d" (for eye/vision topics), "brain_3d" (for neuroscience/brain topics), "solar_3d" (for space/astronomy topics), or "sculpture_3d" (for product/geometry topics) whenever 3D adds educational clarity.
- Choose engine="2d" with visual_type="typography", "educational_diagram", or "motion_graphics" for titles, step breakdowns, and summaries.
- Match visual style preset "${stylePreset}" and aspect ratio "${aspectRatio}".
- Return strictly valid JSON matching the schema.`;

    if (provider === 'openai_compatible') {
      const baseUrl = process.env.OPENAI_COMPAT_BASE_URL?.trim() || '';
      const apiKey = process.env.OPENAI_COMPAT_API_KEY?.trim() || '';
      const model = process.env.OPENAI_COMPAT_MODEL?.trim() || 'gpt-4o-mini';

      if (!apiKey || !isSafeExternalHttpsUrl(baseUrl)) {
        res.status(503).json({
          error: 'OpenAI-compatible provider is not configured on the server. Switch to Gemini or edit scenes manually.',
        });
        return;
      }

      const endpoint = `${baseUrl.replace(/\/$/, '')}/chat/completions`;
      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt },
          ],
        }),
      });

      if (!upstream.ok) {
        const text = await upstream.text();
        console.error('[server:ai/generate-scenes] OpenAI-compatible error:', upstream.status, text.slice(0, 300));
        res.status(502).json({ error: `Upstream AI provider returned status ${upstream.status}.` });
        return;
      }

      const data = (await upstream.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawText = data.choices?.[0]?.message?.content?.trim() || '';
      res.json({ rawText, provider: 'openai_compatible', model });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'AI provider is not configured. You can continue editing manually.',
      });
      return;
    }

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: SCENE_PLAN_SCHEMA,
      },
    });

    const rawText = interaction.output_text?.trim() || '';
    if (!rawText) {
      res.status(502).json({ error: 'Gemini returned an empty response. Please try again.' });
      return;
    }

    res.json({ rawText, provider: 'gemini', model: 'gemini-helium' });
  } catch (error) {
    console.error('[server:ai/generate-scenes] Failed to generate scene plan:', error);
    const message = error instanceof Error ? error.message : 'Unexpected server error while generating scenes.';
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[MotionForge Studio] Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[server:startServer] Fatal startup error:', err);
  process.exit(1);
});
