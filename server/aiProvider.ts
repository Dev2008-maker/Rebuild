import { GoogleGenAI } from '@google/genai';

export interface AIProviderConfig {
  provider: 'gemini';
  apiKey: string;
  modelName: string;
  fallbackModels?: string[];
  timeoutMs?: number;
}

const DEFAULT_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_FALLBACK_MODELS = ['gemini-3-flash-preview', 'gemini-flash-latest'];
const DEFAULT_TIMEOUT_MS = 75_000;

export function resolveServerAIConfig(): {
  configured: boolean;
  config?: AIProviderConfig;
  setupMessage?: string;
} {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || '';
  const modelName = process.env.GEMINI_MODEL?.trim() || DEFAULT_PRIMARY_MODEL;
  const envFallbacks = (process.env.GEMINI_FALLBACK_MODELS || '')
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);
  const fallbackModels = (envFallbacks.length > 0 ? envFallbacks : DEFAULT_FALLBACK_MODELS).filter(
    (m) => m !== modelName
  );

  if (!apiKey) {
    return {
      configured: false,
      setupMessage:
        'GEMINI_API_KEY is not configured in server .env. Add GEMINI_API_KEY=<your_key> in project root .env to enable live AI.',
    };
  }
  return {
    configured: true,
    config: {
      provider: 'gemini',
      apiKey,
      modelName,
      fallbackModels,
      timeoutMs: DEFAULT_TIMEOUT_MS,
    },
  };
}

export function createGeminiClient(apiKey: string, timeoutMs = DEFAULT_TIMEOUT_MS): GoogleGenAI {
  return new GoogleGenAI({ apiKey, httpOptions: { timeout: timeoutMs } });
}

// Sliding-window in-memory rate limiter (keyed by client session or IP)
const rateBuckets = new Map<string, number[]>();

export function checkAIRateLimit(
  clientKey: string,
  maxRequests = 30,
  windowMs = 60_000
): { allowed: boolean; remaining: number; resetInSeconds: number } {
  const now = Date.now();
  const key = clientKey || 'anonymous';
  const prev = (rateBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (prev.length >= maxRequests) {
    const oldest = prev[0] || now;
    const resetInSeconds = Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000));
    rateBuckets.set(key, prev);
    return { allowed: false, remaining: 0, resetInSeconds };
  }
  prev.push(now);
  rateBuckets.set(key, prev);
  return { allowed: true, remaining: maxRequests - prev.length, resetInSeconds: 60 };
}

export function logAIEvent(meta: {
  route: string;
  provider: string;
  model: string;
  durationMs: number;
  ok: boolean;
  errorCode?: string;
}): void {
  const summary = `[Rebuild AI] route=${meta.route} provider=${meta.provider} model=${meta.model} ok=${meta.ok} ms=${meta.durationMs}${
    meta.errorCode ? ` code=${meta.errorCode}` : ''
  }`;
  if (meta.ok) {
    console.info(summary);
  } else {
    console.warn(summary);
  }
}

export function buildFriendlyAIError(
  err: unknown,
  modelName: string
): { code: string; message: string } {
  const errStr = String((err as { message?: string })?.message || err);
  if (
    errStr.includes('API_KEY_INVALID') ||
    errStr.includes('API key not valid') ||
    errStr.includes('401') ||
    errStr.includes('403')
  ) {
    return {
      code: 'INVALID_API_KEY',
      message: 'Configured Gemini API key is invalid or lacks permission.',
    };
  }
  if (errStr.includes('AI_TIMEOUT') || errStr.includes('timed out') || errStr.includes('AbortError')) {
    return {
      code: 'AI_TIMEOUT',
      message: `AI request to "${modelName}" timed out. Please try a shorter instruction or retry.`,
    };
  }
  if (
    errStr.includes('503') ||
    errStr.includes('UNAVAILABLE') ||
    errStr.includes('high demand')
  ) {
    return {
      code: 'MODEL_UNAVAILABLE',
      message: `Model "${modelName}" is experiencing temporary high demand. Please retry in a few moments.`,
    };
  }
  if (
    errStr.includes('429') ||
    errStr.includes('quota') ||
    errStr.includes('RESOURCE_EXHAUSTED')
  ) {
    return {
      code: 'QUOTA_EXHAUSTED',
      message: 'AI API quota limit reached. Please wait briefly before retrying.',
    };
  }
  if (errStr.includes('model not found') || errStr.includes('404')) {
    return {
      code: 'MODEL_NOT_FOUND',
      message: `Model "${modelName}" was not found or is unavailable for this API key.`,
    };
  }
  return {
    code: 'GENERATION_ERROR',
    message: errStr || 'AI service returned an unexpected error.',
  };
}

export function parseSafeJsonResponse<T = any>(rawText: string): T {
  const trimmed = (rawText || '').trim();
  if (!trimmed) {
    throw new Error('AI response was empty.');
  }

  const attempts: string[] = [trimmed];
  const unfenced = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  if (unfenced !== trimmed) attempts.push(unfenced);

  const firstBrace = unfenced.indexOf('{');
  const lastBrace = unfenced.lastIndexOf('}');
  if (firstBrace >= 0 && lastBrace > firstBrace) {
    attempts.push(unfenced.slice(firstBrace, lastBrace + 1));
  }

  for (const candidate of attempts) {
    try {
      return JSON.parse(candidate) as T;
    } catch {
      // Try next candidate
    }
  }

  throw new Error('AI response could not be parsed as valid JSON.');
}

function isRetryableTransientError(err: unknown): boolean {
  const errStr = String((err as { message?: string; status?: number })?.message || err);
  const status = (err as { status?: number })?.status;
  return (
    status === 503 ||
    errStr.includes('503') ||
    errStr.includes('high demand') ||
    errStr.includes('UNAVAILABLE') ||
    errStr.includes('parsed as valid JSON') ||
    errStr.includes('empty') ||
    errStr.includes('AI_TIMEOUT')
  );
}

function isModelUnavailableForFallback(err: unknown): boolean {
  const errStr = String((err as { message?: string; status?: number })?.message || err);
  const status = (err as { status?: number })?.status;
  return (
    status === 503 ||
    status === 404 ||
    errStr.includes('503') ||
    errStr.includes('UNAVAILABLE') ||
    errStr.includes('high demand') ||
    errStr.includes('404') ||
    errStr.includes('not found') ||
    errStr.includes('no longer available')
  );
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`AI_TIMEOUT after ${timeoutMs}ms`)), timeoutMs);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function callAIWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isRetryableTransientError(err) || attempt === maxAttempts) {
        throw err;
      }
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 700 * attempt));
      }
    }
  }
  throw lastErr;
}

/**
 * Executes a Gemini generation callback against the configured primary model first,
 * falling back cleanly to secondary Gemini models ONLY when the primary returns transient
 * 503 high-demand or 404 unavailability (never silently bypassing invalid API keys).
 */
export async function executeAIWithModelFallback<T>(
  config: AIProviderConfig,
  route: string,
  runner: (modelName: string) => Promise<T>
): Promise<{ result: T; modelUsed: string }> {
  const candidates = [config.modelName, ...(config.fallbackModels || [])];
  const timeoutMs = config.timeoutMs || DEFAULT_TIMEOUT_MS;
  let lastErr: unknown;

  for (let i = 0; i < candidates.length; i++) {
    const model = candidates[i];
    const started = Date.now();
    try {
      const result = await callAIWithRetry(
        () => withTimeout(runner(model), timeoutMs),
        i === 0 ? 2 : 1
      );
      logAIEvent({
        route,
        provider: config.provider,
        model,
        durationMs: Date.now() - started,
        ok: true,
      });
      return { result, modelUsed: model };
    } catch (err) {
      lastErr = err;
      const mapped = buildFriendlyAIError(err, model);
      logAIEvent({
        route,
        provider: config.provider,
        model,
        durationMs: Date.now() - started,
        ok: false,
        errorCode: mapped.code,
      });
      if (!isModelUnavailableForFallback(err)) {
        throw err;
      }
    }
  }

  throw lastErr;
}

export interface AIConnectionTestResult {
  success: boolean;
  provider: 'gemini';
  modelConfigured: string;
  modelUsed?: string;
  latencyMs: number;
  checks: {
    credentialsAvailable: boolean;
    providerReachable: boolean;
    modelAccessible: boolean;
    minimalPromptSucceeded: boolean;
    jsonParsed: boolean;
    schemaValidated: boolean;
  };
  message: string;
}

/**
 * Live 6-step diagnostic verifying real AI credentials, provider reachability,
 * model access, response parsing, and structured schema validation.
 */
export async function testAIConnection(): Promise<AIConnectionTestResult> {
  const started = Date.now();
  const resolved = resolveServerAIConfig();
  if (!resolved.configured || !resolved.config) {
    return {
      success: false,
      provider: 'gemini',
      modelConfigured: process.env.GEMINI_MODEL?.trim() || DEFAULT_PRIMARY_MODEL,
      latencyMs: Date.now() - started,
      checks: {
        credentialsAvailable: false,
        providerReachable: false,
        modelAccessible: false,
        minimalPromptSucceeded: false,
        jsonParsed: false,
        schemaValidated: false,
      },
      message:
        resolved.setupMessage ||
        'GEMINI_API_KEY is missing in project root .env.',
    };
  }

  const ai = createGeminiClient(resolved.config.apiKey, 25_000);
  const testSchema = {
    type: 'object',
    properties: {
      status: { type: 'string' },
      service: { type: 'string' },
      ready: { type: 'boolean' },
    },
    required: ['status', 'service', 'ready'],
  };

  try {
    const { result, modelUsed } = await executeAIWithModelFallback(
      { ...resolved.config, timeoutMs: 25_000 },
      '/api/ai/test',
      async (model) => {
        const res = await ai.models.generateContent({
          model,
          contents:
            'Respond strictly with JSON verifying AI connectivity: {"status":"ok","service":"rebuild-ai","ready":true}',
          config: {
            responseMimeType: 'application/json',
            responseSchema: testSchema,
            temperature: 0,
          },
        });
        const parsed = parseSafeJsonResponse<{
          status?: unknown;
          service?: unknown;
          ready?: unknown;
        }>(res.text || '');
        if (
          typeof parsed.status !== 'string' ||
          typeof parsed.service !== 'string' ||
          typeof parsed.ready !== 'boolean'
        ) {
          throw new Error('Structured test response failed schema validation.');
        }
        return parsed;
      }
    );

    return {
      success: true,
      provider: 'gemini',
      modelConfigured: resolved.config.modelName,
      modelUsed,
      latencyMs: Date.now() - started,
      checks: {
        credentialsAvailable: true,
        providerReachable: true,
        modelAccessible: true,
        minimalPromptSucceeded: Boolean(result.ready),
        jsonParsed: true,
        schemaValidated: true,
      },
      message: `Verified Gemini connection (${modelUsed}) in ${Date.now() - started}ms.`,
    };
  } catch (err) {
    const mapped = buildFriendlyAIError(err, resolved.config.modelName);
    const isAuthErr = mapped.code === 'INVALID_API_KEY';
    const isModelErr = mapped.code === 'MODEL_NOT_FOUND' || mapped.code === 'MODEL_UNAVAILABLE';
    return {
      success: false,
      provider: 'gemini',
      modelConfigured: resolved.config.modelName,
      latencyMs: Date.now() - started,
      checks: {
        credentialsAvailable: !isAuthErr,
        providerReachable: !isAuthErr,
        modelAccessible: !isModelErr && !isAuthErr,
        minimalPromptSucceeded: false,
        jsonParsed: false,
        schemaValidated: false,
      },
      message: mapped.message,
    };
  }
}
