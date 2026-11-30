import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5MB decoded limit
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);

interface AnalyzeRequestBody {
  text?: unknown;
  image?: {
    mimeType?: unknown;
    data?: unknown;
  } | null;
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === '' || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('MISSING_API_KEY');
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function extractErrorDetails(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);

  if (raw === 'MISSING_API_KEY') {
    return {
      status: 503,
      message:
        'Gemini API key is not configured yet. Please add GEMINI_API_KEY in Settings > Secrets to run live content analysis.',
    };
  }

  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message:
        'Gemini API access was denied. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }

  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message:
        'Gemini API rate limit reached. Please wait a moment and try again.',
    };
  }

  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 502,
      message:
        'The configured Gemini analysis model could not be reached. Please try again shortly.',
    };
  }

  return {
    status: 500,
    message:
      'Unable to complete AI content analysis right now. Please verify your input and try again.',
  };
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok' });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as AnalyzeRequestBody;
      const rawText = typeof body.text === 'string' ? body.text.trim() : '';

      if (rawText.length > 8000) {
        return res.status(400).json({
          error: 'Input text is too long. Please keep claims or articles under 8,000 characters.',
        });
      }

      let imagePart: { inlineData: { mimeType: string; data: string } } | null = null;

      if (body.image && typeof body.image === 'object') {
        const mimeType = typeof body.image.mimeType === 'string' ? body.image.mimeType.trim() : '';
        const base64Data = typeof body.image.data === 'string' ? body.image.data.trim() : '';

        if (!ALLOWED_MIME_TYPES.has(mimeType)) {
          return res.status(400).json({
            error: 'Unsupported image format. Please upload a JPG, PNG, or WebP image.',
          });
        }

        if (!base64Data || !/^[A-Za-z0-9+/=]+$/.test(base64Data)) {
          return res.status(400).json({
            error: 'Invalid image data provided. Please re-upload the image.',
          });
        }

        const approxBytes = Math.floor((base64Data.length * 3) / 4);
        if (approxBytes > MAX_IMAGE_BYTES) {
          return res.status(400).json({
            error: 'Image file exceeds the 5 MB limit. Please upload a smaller image.',
          });
        }

        imagePart = {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        };
      }

      if (!rawText && !imagePart) {
        return res.status(400).json({
          error: 'Please enter suspicious text/news or upload an image to analyze.',
        });
      }

      const ai = getGeminiClient();

      const promptParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
      if (imagePart) {
        promptParts.push(imagePart);
      }

      const userPrompt = rawText
        ? `Analyze the following submitted content for signs of misinformation, manipulation, misleading framing, or AI-generated fabrication.\n\nSubmitted text/context:\n"""\n${rawText}\n"""`
        : 'Analyze the uploaded image for potential visual manipulation, AI-generation artifacts, unnatural lighting/geometry, or misleading visual framing.';

      promptParts.push({ text: userPrompt });

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: { parts: promptParts },
        config: {
          systemInstruction: [
            'You are TruthLens AI, an educational media-literacy assistant designed to help engineering students inspect text claims and images for signs of misinformation or digital manipulation.',
            'Evaluate the input carefully and objectively.',
            'Rules:',
            '1. Assign a qualitative riskLevel strictly from: "Low", "Medium", or "High".',
            '2. NEVER invent, estimate, or output any numeric confidence scores, fake detection percentages (e.g. "87% fake"), or probability numbers anywhere in your response.',
            '3. For suspiciousCharacteristics, list 3 to 5 clear, concise observable traits (e.g., urgency framing, unverified anonymous sources, unnatural reflections, impossible physics, lack of attribution). If the content appears credible and low risk, note the positive or neutral observations transparently.',
            '4. For explanation, provide a clear, accessible 2 to 4 sentence explanation suitable for a first-year college presentation.',
            '5. For recommendedVerificationSteps, provide 3 to 5 practical, actionable verification steps a reader can take (e.g., lateral reading, reverse image search, checking primary domain sources).',
            '6. Be balanced: remember that AI analysis cannot definitively prove whether content is real or fake.',
          ].join('\n'),
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              riskLevel: {
                type: Type.STRING,
                enum: ['Low', 'Medium', 'High'],
                description: 'Qualitative risk assessment level.',
              },
              summaryTitle: {
                type: Type.STRING,
                description: 'A short 4 to 8 word summary title of the assessment without percentages.',
              },
              suspiciousCharacteristics: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 5 specific observable characteristics or red flags.',
              },
              explanation: {
                type: Type.STRING,
                description: 'Clear 2 to 4 sentence plain-language explanation of the assessment.',
              },
              recommendedVerificationSteps: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: '3 to 5 actionable verification steps for the user.',
              },
            },
            required: [
              'riskLevel',
              'summaryTitle',
              'suspiciousCharacteristics',
              'explanation',
              'recommendedVerificationSteps',
            ],
          },
        },
      });

      const rawJson = (response.text ?? '').trim();
      if (!rawJson) {
        throw new Error('Empty response from Gemini');
      }

      const parsed = JSON.parse(rawJson) as {
        riskLevel?: string;
        summaryTitle?: string;
        suspiciousCharacteristics?: string[];
        explanation?: string;
        recommendedVerificationSteps?: string[];
      };

      const normalizedRisk =
        parsed.riskLevel === 'Low' || parsed.riskLevel === 'Medium' || parsed.riskLevel === 'High'
          ? parsed.riskLevel
          : 'Medium';

      return res.json({
        riskLevel: normalizedRisk,
        summaryTitle: parsed.summaryTitle || 'Media Literacy Assessment Complete',
        suspiciousCharacteristics: Array.isArray(parsed.suspiciousCharacteristics)
          ? parsed.suspiciousCharacteristics.slice(0, 6)
          : [],
        explanation:
          parsed.explanation ||
          'Review the observed characteristics and corroborate this content against trusted primary sources.',
        recommendedVerificationSteps: Array.isArray(parsed.recommendedVerificationSteps)
          ? parsed.recommendedVerificationSteps.slice(0, 6)
          : [],
      });
    } catch (error) {
      const { status, message } = extractErrorDetails(error);
      console.error('[TruthLens /api/analyze error]:', error);
      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TruthLens AI server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
