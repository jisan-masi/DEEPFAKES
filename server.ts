import crypto from 'crypto';
import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_MEDIA_BYTES = 12 * 1024 * 1024;
const PRIMARY_FLASH_MODEL = 'gemini-3.1-flash-lite';
const FALLBACK_FLASH_MODEL = 'gemini-4-hydrogen';
const MAX_RETRIES = 3;
const MAX_BACKOFF_WAIT_MS = 18000;

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
  'audio/webm',
  'audio/mp4',
  'video/mp4',
  'video/webm',
]);

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'cutt.ly',
  'rb.gy',
  'shorturl.at',
]);

interface AnalyzeRequestBody {
  text?: unknown;
  verifyWithWeb?: unknown;
  media?: {
    mimeType?: unknown;
    data?: unknown;
  } | null;
  image?: {
    mimeType?: unknown;
    data?: unknown;
  } | null;
}

interface FactCheckRequestBody {
  url?: unknown;
  claim?: unknown;
}

class QuotaExhaustedError extends Error {
  retryAfterSeconds: number | null;
  constructor(message: string, retryAfterSeconds: number | null) {
    super(message);
    this.name = 'QuotaExhaustedError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

// In-flight request coalescing & short TTL cache to prevent duplicate Gemini calls
const inFlightRequests = new Map<string, Promise<unknown>>();
const responseCache = new Map<string, { expiresAt: number; data: unknown }>();
const CACHE_TTL_MS = 60_000;

function makeRequestKey(prefix: string, payload: unknown): string {
  return (
    prefix +
    ':' +
    crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex')
  );
}

function runCoalesced<T>(key: string, worker: () => Promise<T>): Promise<T> {
  const cached = responseCache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return Promise.resolve(cached.data as T);
  }

  const existing = inFlightRequests.get(key);
  if (existing) {
    return existing as Promise<T>;
  }

  const promise = worker()
    .then((result) => {
      responseCache.set(key, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        data: result,
      });
      if (responseCache.size > 50) {
        const firstKey = responseCache.keys().next().value;
        if (firstKey) responseCache.delete(firstKey);
      }
      return result;
    })
    .finally(() => {
      inFlightRequests.delete(key);
    });

  inFlightRequests.set(key, promise);
  return promise;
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

function isRateLimitError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const anyErr = err as { status?: unknown; code?: unknown; message?: unknown };
  if (anyErr.status === 429 || anyErr.code === 429) return true;
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('rate limit') ||
    msg.toLowerCase().includes('quota')
  );
}

function parseRetryDelayMs(err: unknown): number | null {
  if (!err) return null;
  const rawString = err instanceof Error ? err.message : JSON.stringify(err);

  // Check structured details array or response headers if present
  if (typeof err === 'object') {
    const anyErr = err as {
      retryDelay?: unknown;
      details?: Array<{ retryDelay?: string }>;
      response?: { headers?: Record<string, string> };
    };

    const headerRetry = anyErr.response?.headers?.['retry-after'];
    if (headerRetry) {
      const parsedSec = Number(headerRetry);
      if (!Number.isNaN(parsedSec) && parsedSec > 0) {
        return Math.round(parsedSec * 1000);
      }
    }

    if (typeof anyErr.retryDelay === 'string') {
      const m = anyErr.retryDelay.match(/(\d+(?:\.\d+)?)\s*s/i);
      if (m) return Math.round(Number(m[1]) * 1000);
    }

    if (Array.isArray(anyErr.details)) {
      for (const detail of anyErr.details) {
        if (typeof detail?.retryDelay === 'string') {
          const m = detail.retryDelay.match(/(\d+(?:\.\d+)?)\s*s/i);
          if (m) return Math.round(Number(m[1]) * 1000);
        }
      }
    }
  }

  const retryDelayJsonMatch = rawString.match(/"retryDelay"\s*:\s*"(\d+(?:\.\d+)?)s"/i);
  if (retryDelayJsonMatch) {
    return Math.round(Number(retryDelayJsonMatch[1]) * 1000);
  }

  const retryInMatch = rawString.match(/retry\s+(?:in|after)\s+(\d+(?:\.\d+)?)\s*s/i);
  if (retryInMatch) {
    return Math.round(Number(retryInMatch[1]) * 1000);
  }

  return null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function callGeminiWithRetry<T>(
  operation: (modelName: string) => Promise<T>,
): Promise<T> {
  let activeModel = PRIMARY_FLASH_MODEL;
  let lastError: unknown;

  for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
    try {
      return await operation(activeModel);
    } catch (err) {
      lastError = err;
      const rawMsg = err instanceof Error ? err.message : String(err);

      // If primary lite model is unavailable/unsupported for a specific tool, switch once to Gemini 4 Flash
      if (
        activeModel === PRIMARY_FLASH_MODEL &&
        (rawMsg.includes('NOT_FOUND') ||
          rawMsg.includes('404') ||
          rawMsg.toLowerCase().includes('not supported'))
      ) {
        activeModel = FALLBACK_FLASH_MODEL;
        continue;
      }

      if (!isRateLimitError(err)) {
        throw err;
      }

      const apiDelayMs = parseRetryDelayMs(err);
      const retryAfterSeconds = apiDelayMs ? Math.ceil(apiDelayMs / 1000) : null;

      if (attempt === MAX_RETRIES) {
        throw new QuotaExhaustedError(
          retryAfterSeconds
            ? `Gemini API quota is currently exhausted. Please wait about ${retryAfterSeconds} seconds before trying again, or enable Offline Demo Mode for presentation testing.`
            : 'Gemini API quota is currently exhausted (HTTP 429). Please wait a minute before retrying, check your quota in Settings > Secrets, or enable Offline Demo Mode.',
          retryAfterSeconds,
        );
      }

      if (apiDelayMs && apiDelayMs > MAX_BACKOFF_WAIT_MS) {
        throw new QuotaExhaustedError(
          `Gemini API rate limit reached. The API requested a ${Math.ceil(apiDelayMs / 1000)}s cooldown—please retry shortly or use Offline Demo Mode.`,
          Math.ceil(apiDelayMs / 1000),
        );
      }

      const expBackoffMs = 1500 * Math.pow(2, attempt) + Math.floor(Math.random() * 400);
      const waitMs = Math.min(
        MAX_BACKOFF_WAIT_MS,
        apiDelayMs ? Math.max(apiDelayMs, 1000) : expBackoffMs,
      );

      await sleep(waitMs);
    }
  }

  throw lastError;
}

function extractErrorDetails(err: unknown): {
  status: number;
  message: string;
  code?: string;
  retryAfterSeconds?: number | null;
} {
  if (err instanceof QuotaExhaustedError) {
    return {
      status: 429,
      code: 'QUOTA_EXHAUSTED',
      retryAfterSeconds: err.retryAfterSeconds,
      message: err.message,
    };
  }

  const raw = err instanceof Error ? err.message : String(err);

  if (raw === 'MISSING_API_KEY') {
    return {
      status: 503,
      code: 'MISSING_API_KEY',
      message:
        'Gemini API key is not configured yet. Add GEMINI_API_KEY in Settings > Secrets, or enable Offline Demo Mode.',
    };
  }

  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message:
        'Gemini API access was denied. Check your GEMINI_API_KEY in Settings > Secrets, or switch to Offline Demo Mode.',
    };
  }

  if (isRateLimitError(err)) {
    const retryMs = parseRetryDelayMs(err);
    const retrySec = retryMs ? Math.ceil(retryMs / 1000) : null;
    return {
      status: 429,
      code: 'QUOTA_EXHAUSTED',
      retryAfterSeconds: retrySec,
      message: retrySec
        ? `Gemini API quota exhausted. Retry in ${retrySec}s or use Offline Demo Mode.`
        : 'Gemini API quota exhausted. Please wait briefly or switch to Offline Demo Mode.',
    };
  }

  if (raw.includes('NOT_FOUND') || raw.includes('404')) {
    return {
      status: 502,
      message:
        'The configured Gemini Flash model could not be reached right now. Please try again or use Offline Demo Mode.',
    };
  }

  return {
    status: 500,
    message:
      'Unable to complete live AI verification right now. Please verify your input and try again.',
  };
}

function isSafePublicHttpUrl(uri: string): boolean {
  try {
    const parsed = new URL(uri);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      host.startsWith('10.') ||
      host.startsWith('192.168.') ||
      host.startsWith('169.254.') ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function diagnoseUrl(rawUrl: string) {
  const parsed = new URL(rawUrl);
  const hostname = parsed.hostname.toLowerCase();
  const isHttps = parsed.protocol === 'https:';
  const isShortener = SHORTENER_HOSTS.has(hostname);
  const isIpAddress = /^\d{1,3}(\.\d{1,3}){3}$/.test(hostname);
  const subdomainParts = hostname.split('.');
  const hasSuspiciousSubdomains = subdomainParts.length >= 4;

  const warnings: string[] = [];
  if (!isHttps) {
    warnings.push('Uses unencrypted HTTP instead of HTTPS.');
  }
  if (isShortener) {
    warnings.push('Uses a URL shortener that hides the true destination domain.');
  }
  if (isIpAddress) {
    warnings.push('Points to a raw IP address rather than a registered domain name.');
  }
  if (hasSuspiciousSubdomains) {
    warnings.push('Contains unusually deep subdomains often used in lookalike links.');
  }
  if (hostname.includes('xn--')) {
    warnings.push('Contains Punycode (xn--) characters that can mimic trusted domains.');
  }
  if (
    /(login|verify|secure|urgent|account|update|suspend)/.test(
      parsed.pathname.toLowerCase() + hostname,
    ) &&
    (isShortener || !isHttps || hasSuspiciousSubdomains)
  ) {
    warnings.push('Combines high-urgency account keywords with an untrusted link structure.');
  }

  return {
    hostname,
    isHttps,
    isShortener,
    isIpAddress,
    hasSuspiciousSubdomains,
    warnings,
  };
}

async function startServer() {
  const app = express();

  app.use(express.json({ limit: '20mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', model: PRIMARY_FLASH_MODEL });
  });

  app.post('/api/analyze', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as AnalyzeRequestBody;
      const rawText = typeof body.text === 'string' ? body.text.trim() : '';
      const verifyWithWeb = body.verifyWithWeb === true;

      if (rawText.length > 8000) {
        return res.status(400).json({
          error: 'Input text is too long. Please keep claims or transcripts under 8,000 characters.',
        });
      }

      const rawMedia = body.media ?? body.image ?? null;
      let mediaPart: { inlineData: { mimeType: string; data: string } } | null = null;
      let mediaKind: 'image' | 'audio' | 'video' | null = null;
      let mediaDigest = '';

      if (rawMedia && typeof rawMedia === 'object') {
        const mimeType = typeof rawMedia.mimeType === 'string' ? rawMedia.mimeType.trim() : '';
        const base64Data = typeof rawMedia.data === 'string' ? rawMedia.data.trim() : '';

        if (!ALLOWED_MIME_TYPES.has(mimeType)) {
          return res.status(400).json({
            error:
              'Unsupported file format. Upload an image (JPG, PNG, WebP), audio (MP3, WAV, OGG, M4A), or video (MP4, WebM).',
          });
        }

        if (!base64Data || !/^[A-Za-z0-9+/=]+$/.test(base64Data)) {
          return res.status(400).json({
            error: 'Invalid media encoding provided. Please re-upload the file.',
          });
        }

        const approxBytes = Math.floor((base64Data.length * 3) / 4);
        if (approxBytes > MAX_MEDIA_BYTES) {
          return res.status(400).json({
            error: 'Uploaded media exceeds the 12 MB limit. Please upload a smaller clip or image.',
          });
        }

        mediaKind = mimeType.startsWith('audio/')
          ? 'audio'
          : mimeType.startsWith('video/')
            ? 'video'
            : 'image';

        mediaPart = {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        };
        mediaDigest = crypto.createHash('sha256').update(base64Data).digest('hex');
      }

      if (!rawText && !mediaPart) {
        return res.status(400).json({
          error: 'Please paste suspicious text/URLs or upload an image, audio, or video clip to inspect.',
        });
      }

      const requestKey = makeRequestKey('analyze', {
        text: rawText,
        verifyWithWeb,
        mediaDigest,
      });

      const resultPayload = await runCoalesced(requestKey, async () => {
        const ai = getGeminiClient();

        const promptParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
        if (mediaPart) {
          promptParts.push(mediaPart);
        }

        const mediaFocusInstruction =
          mediaKind === 'audio'
            ? 'Inspect this audio clip for signs of AI voice cloning, unnatural cadence, splicing, robotic harmonics, or urgent social-engineering scam framing.'
            : mediaKind === 'video'
              ? 'Inspect this video clip for deepfake cues: lip-sync mismatch, facial boundary flickering, unnatural blinking, warped hands/background, or misleading context.'
              : mediaKind === 'image'
                ? 'Inspect this image for visual manipulation, AI-generation artifacts (hands, eyes, text warping, lighting/shadow mismatches, impossible scale), or misleading visual framing.'
                : '';

        const userPrompt = [
          mediaFocusInstruction,
          rawText
            ? `Analyze the following submitted text/claim/context for misinformation, manipulation, phishing/scam tactics, or fabricated assertions:\n"""\n${rawText}\n"""`
            : '',
        ]
          .filter(Boolean)
          .join('\n\n');

        promptParts.push({ text: userPrompt });

        const forensicResponse = await callGeminiWithRetry((modelName) =>
          ai.models.generateContent({
            model: modelName,
            contents: { parts: promptParts },
            config: {
              systemInstruction: [
                'You are TruthLens AI, a practical deepfake and misinformation inspection assistant.',
                'Evaluate submitted text, images, audio, or video objectively for manipulation cues and misleading claims.',
                'Strict rules:',
                '1. Assign a qualitative riskLevel strictly from: "Low", "Medium", or "High".',
                '2. NEVER invent, estimate, or output any numeric confidence scores, fake detection percentages (e.g. "87% fake"), or probability percentages anywhere in your response.',
                '3. For suspiciousCharacteristics, list 3 to 5 concrete observable traits (visual artifacts, audio anomalies, linguistic urgency, missing attribution, suspicious domains, or authentic/neutral observations if Low risk).',
                '4. For explanation, provide a crisp, practical 2 to 4 sentence summary explaining what was observed.',
                '5. For recommendedVerificationSteps, provide 3 to 5 concrete actions the user can take right now to verify the item.',
                '6. Remain objective: AI inspection guides human investigation and cannot guarantee authenticity.',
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
                    description: 'A short 4 to 8 word headline summarizing the assessment without percentages.',
                  },
                  suspiciousCharacteristics: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '3 to 5 concrete observable characteristics.',
                  },
                  explanation: {
                    type: Type.STRING,
                    description: 'Clear 2 to 4 sentence explanation.',
                  },
                  recommendedVerificationSteps: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '3 to 5 actionable verification steps.',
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
          }),
        );

        const rawJson = (forensicResponse.text ?? '').trim();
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

        let webFactCheck: {
          summary: string;
          sources: Array<{ title: string; uri: string }>;
        } | null = null;

        if (verifyWithWeb && rawText.length >= 15) {
          try {
            const webResponse = await callGeminiWithRetry((modelName) =>
              ai.models.generateContent({
                model: modelName,
                contents: `Fact-check this claim or topic against credible public web sources and summarize in 2-3 concise sentences what reputable reporting or official sources say:\n\n${rawText}`,
                config: {
                  tools: [{ googleSearch: {} }],
                },
              }),
            );

            if (webResponse.text) {
              const rawChunks =
                webResponse.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
              const seenUris = new Set<string>();
              const sources: Array<{ title: string; uri: string }> = [];

              for (const chunk of rawChunks) {
                const web = (chunk as { web?: { uri?: string; title?: string } }).web;
                if (web?.uri && isSafePublicHttpUrl(web.uri) && !seenUris.has(web.uri)) {
                  seenUris.add(web.uri);
                  sources.push({
                    title: web.title?.trim() || new URL(web.uri).hostname,
                    uri: web.uri,
                  });
                }
                if (sources.length >= 5) break;
              }

              webFactCheck = {
                summary: webResponse.text.trim(),
                sources,
              };
            }
          } catch (webErr) {
            // Do not fail the main forensic analysis if optional secondary search hits quota
            console.warn('[TruthLens optional web cross-check skipped]:', webErr);
          }
        }

        return {
          riskLevel: normalizedRisk,
          summaryTitle: parsed.summaryTitle || 'Media Inspection Complete',
          suspiciousCharacteristics: Array.isArray(parsed.suspiciousCharacteristics)
            ? parsed.suspiciousCharacteristics.slice(0, 6)
            : [],
          explanation:
            parsed.explanation ||
            'Review the observed characteristics and corroborate this content against trusted primary sources.',
          recommendedVerificationSteps: Array.isArray(parsed.recommendedVerificationSteps)
            ? parsed.recommendedVerificationSteps.slice(0, 6)
            : [],
          webFactCheck,
          isOfflineDemo: false,
        };
      });

      return res.json(resultPayload);
    } catch (error) {
      const { status, message, code, retryAfterSeconds } = extractErrorDetails(error);
      console.error('[TruthLens /api/analyze error]:', error);
      return res.status(status).json({ error: message, code, retryAfterSeconds });
    }
  });

  app.post('/api/fact-check', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as FactCheckRequestBody;
      const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
      const rawClaim = typeof body.claim === 'string' ? body.claim.trim() : '';

      if (!rawUrl && !rawClaim) {
        return res.status(400).json({
          error: 'Enter a URL or a claim to verify.',
        });
      }

      if (rawClaim.length > 4000) {
        return res.status(400).json({
          error: 'Claim text is too long. Please keep it under 4,000 characters.',
        });
      }

      let linkDiagnostic = null;
      if (rawUrl) {
        if (!isSafePublicHttpUrl(rawUrl)) {
          return res.status(400).json({
            error: 'Please provide a valid public http:// or https:// URL.',
          });
        }
        linkDiagnostic = diagnoseUrl(rawUrl);
      }

      const requestKey = makeRequestKey('fact-check', {
        url: rawUrl,
        claim: rawClaim,
      });

      const factCheckPayload = await runCoalesced(requestKey, async () => {
        const ai = getGeminiClient();

        const useUrlContext = Boolean(rawUrl && !linkDiagnostic?.isShortener);
        const tools: Array<{ googleSearch?: object; urlContext?: object }> = [
          { googleSearch: {} },
        ];
        if (useUrlContext) {
          tools.push({ urlContext: {} });
        }

        const promptLines = [
          'Verify the following URL and/or claim using live web search and source context.',
          rawUrl ? `Submitted URL: ${rawUrl}` : '',
          rawClaim ? `Claim or headline to check: ${rawClaim}` : '',
          linkDiagnostic && linkDiagnostic.warnings.length > 0
            ? `URL structural warnings observed: ${linkDiagnostic.warnings.join('; ')}`
            : '',
          '',
          'Return ONLY a valid JSON object (no markdown fences) with these exact keys:',
          '- "verdict": strictly one of "Supported", "Disputed", "Unverified", or "Suspicious Link"',
          '- "headline": short 4-8 word summary of what sources show (no percentages)',
          '- "summary": 2-4 clear sentences explaining what credible web sources say and whether the link/claim is trustworthy',
          '- "keyFindings": array of 3-4 concise factual observations or red flags',
        ]
          .filter((line) => line !== '')
          .join('\n');

        const response = await callGeminiWithRetry((modelName) =>
          ai.models.generateContent({
            model: modelName,
            contents: promptLines,
            config: {
              tools,
            },
          }),
        );

        const rawOutput = (response.text ?? '').trim();
        const cleanedJson = rawOutput
          .replace(/^```json\s*/i, '')
          .replace(/^```\s*/i, '')
          .replace(/```$/i, '')
          .trim();

        let parsed: {
          verdict?: string;
          headline?: string;
          summary?: string;
          keyFindings?: string[];
        } = {};

        try {
          parsed = JSON.parse(cleanedJson);
        } catch {
          parsed = {
            verdict:
              linkDiagnostic && linkDiagnostic.warnings.length >= 2
                ? 'Suspicious Link'
                : 'Unverified',
            headline: 'Web Cross-Check Summary',
            summary: rawOutput || 'Unable to parse structured web findings.',
            keyFindings: linkDiagnostic?.warnings ?? [],
          };
        }

        const allowedVerdicts = new Set([
          'Supported',
          'Disputed',
          'Unverified',
          'Suspicious Link',
        ]);
        const verdict = allowedVerdicts.has(parsed.verdict ?? '')
          ? parsed.verdict
          : linkDiagnostic && linkDiagnostic.warnings.length >= 2
            ? 'Suspicious Link'
            : 'Unverified';

        const rawChunks =
          response.candidates?.[0]?.groundingMetadata?.groundingChunks ?? [];
        const seenUris = new Set<string>();
        const sources: Array<{ title: string; uri: string }> = [];

        for (const chunk of rawChunks) {
          const web = (chunk as { web?: { uri?: string; title?: string } }).web;
          if (web?.uri && isSafePublicHttpUrl(web.uri) && !seenUris.has(web.uri)) {
            seenUris.add(web.uri);
            sources.push({
              title: web.title?.trim() || new URL(web.uri).hostname,
              uri: web.uri,
            });
          }
          if (sources.length >= 6) break;
        }

        return {
          verdict,
          headline: parsed.headline || 'Source & Claim Verification',
          summary: parsed.summary || 'Review the domain diagnostics and web sources below.',
          keyFindings: Array.isArray(parsed.keyFindings) ? parsed.keyFindings.slice(0, 5) : [],
          linkDiagnostic,
          sources,
          isOfflineDemo: false,
        };
      });

      return res.json(factCheckPayload);
    } catch (error) {
      const { status, message, code, retryAfterSeconds } = extractErrorDetails(error);
      console.error('[TruthLens /api/fact-check error]:', error);
      return res.status(status).json({ error: message, code, retryAfterSeconds });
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
