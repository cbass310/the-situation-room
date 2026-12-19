import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-2.5-flash';

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Health / availability endpoint (never exposes secrets)
  app.get('/api/narrative/status', (_req, res) => {
    res.json({
      configured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      model: MODEL_NAME,
    });
  });

  // POST /api/narrative/rpg — Live Gemini 2.5 Flash RPG Dialogue Generator
  app.post('/api/narrative/rpg', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Live Gemini Narrative Engine requires a configured GEMINI_API_KEY in Settings > Secrets. Deterministic context-locked dialogue remains active.',
      });
      return;
    }

    const {
      phase,
      offseasonStageName,
      seasonYear,
      week,
      userTeam,
      isReigningChampion,
      lastSeasonSummary,
      forcedTopicId,
      npcName,
      npcRole,
      contextSummary,
      stage,
      ownerStance,
    } = req.body || {};

    if (!npcName || !forcedTopicId) {
      res.status(400).json({ error: 'Missing required fields: npcName and forcedTopicId.' });
      return;
    }

    const systemInstruction = [
      'You are the Executive Narrative Writer for a pro football franchise ownership simulator set in the fictional National Football Union (NFU).',
      'Never mention real-world NFL trademarks, real teams, or real players; use ONLY the fictional NFU teams and names supplied in the prompt.',
      'Strictly stay 100% locked to the provided forcedTopicId, calendar phase, offseason stage, and reigning championship status.',
      'Never contradict the calendar (e.g., never discuss a regular-season Sunday loss during Offseason, and never complain about a loss if isReigningChampion is true).',
      'Keep dialogue sharp, realistic, boardroom/locker-room authentic, and concise (2-3 sentences per line).',
    ].join(' ');

    const userPrompt = JSON.stringify({
      seasonYear,
      phase,
      week,
      offseasonStageName,
      userTeam,
      isReigningChampion: Boolean(isReigningChampion),
      lastSeasonSummary: lastSeasonSummary || null,
      forcedTopicId,
      npcName,
      npcRole,
      contextSummary,
      stage: stage || 1,
      ownerStance: ownerStance || null,
    });

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate a context-locked executive RPG dialogue response for this exact franchise state:\n${userPrompt}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              contextHeadline: {
                type: Type.STRING,
                description: 'Short 6-10 word headline locked to forcedTopicId.',
              },
              openingLine: {
                type: Type.STRING,
                description: 'In-character 2-3 sentence spoken quote from the NPC strictly about forcedTopicId.',
              },
              stage2Pushback: {
                type: Type.STRING,
                description: 'In-character 2 sentence counter-offer pushback from the NPC strictly about forcedTopicId.',
              },
              suggestedChoices: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    tagLabel: { type: Type.STRING },
                    statementText: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{}').trim();
      const parsed = JSON.parse(rawText);
      res.json({
        ok: true,
        model: MODEL_NAME,
        forcedTopicId,
        data: parsed,
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gemini API request failed';
      res.status(502).json({
        error: `Live Gemini narrative call failed: ${msg}`,
      });
    }
  });

  // POST /api/narrative/media — Live Gemini 2.5 Flash Phase-Aware Media Wire Generator
  app.post('/api/narrative/media', async (req, res) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error:
          'Live Gemini Narrative Engine requires a configured GEMINI_API_KEY in Settings > Secrets. Deterministic phase-locked Media Wire remains active.',
      });
      return;
    }

    const {
      phase,
      offseasonStageName,
      seasonYear,
      week,
      userTeam,
      isReigningChampion,
      lastSeasonSummary,
      seedSummary,
    } = req.body || {};

    const systemInstruction = [
      'You are the Chief Sports Editor of the fictional National Football Union (NFU) Media Wire.',
      'Never mention real-world NFL trademarks, real teams, or real people; use ONLY fictional NFU teams and names supplied.',
      'Generate 3 crisp, realistic sports journalism news stories strictly locked to the exact phase, offseasonStageName, and championship status provided.',
      'Never invent a regular-season game recap during Offseason, and always highlight the championship parade/repeat buzz if isReigningChampion is true.',
    ].join(' ');

    const promptPayload = JSON.stringify({
      seasonYear,
      phase,
      week,
      offseasonStageName,
      userTeam,
      isReigningChampion: Boolean(isReigningChampion),
      lastSeasonSummary: lastSeasonSummary || null,
      seedSummary: seedSummary || '',
    });

    try {
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Generate 3 phase-locked NFU Media Wire stories for this exact league snapshot:\n${promptPayload}`,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              stories: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    category: { type: Type.STRING },
                    outlet: { type: Type.STRING },
                    headline: { type: Type.STRING },
                    subhead: { type: Type.STRING },
                    body: { type: Type.STRING },
                    tag: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const rawText = (response.text ?? '{"stories":[]}').trim();
      const parsed = JSON.parse(rawText);
      res.json({
        ok: true,
        model: MODEL_NAME,
        stories: Array.isArray(parsed.stories) ? parsed.stories : [],
      });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gemini API request failed';
      res.status(502).json({
        error: `Live Gemini media wire call failed: ${msg}`,
      });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Gridiron Mogul server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
