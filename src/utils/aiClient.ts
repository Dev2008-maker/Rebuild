import { getWorkspaceSessionId } from './deployClient';

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function resolveApiUrl(path: string): string {
  const cleanPath = path.startsWith('/') ? path : `/${path}`;
  return RAW_API_BASE ? `${RAW_API_BASE}${cleanPath}` : cleanPath;
}

export class RebuildApiError extends Error {
  status: number;
  code: string;
  endpoint: string;

  constructor(message: string, options: { status: number; code: string; endpoint: string }) {
    super(message);
    this.name = 'RebuildApiError';
    this.status = options.status;
    this.code = options.code;
    this.endpoint = options.endpoint;
  }
}

export async function apiRequestJson<T = Record<string, unknown>>(
  endpoint: string,
  options?: {
    method?: 'GET' | 'POST';
    body?: unknown;
    timeoutMs?: number;
  }
): Promise<T> {
  const url = resolveApiUrl(endpoint);
  const method = options?.method || (options?.body !== undefined ? 'POST' : 'GET');
  const timeoutMs = options?.timeoutMs ?? 95_000;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        ...(options?.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        'X-VF-Session': getWorkspaceSessionId(),
      },
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    window.clearTimeout(timer);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new RebuildApiError(
        `AI provider request timed out after ${Math.round(timeoutMs / 1000)}s (${endpoint}). Please retry.`,
        { status: 504, code: 'REQUEST_TIMEOUT', endpoint }
      );
    }
    throw new RebuildApiError(
      `Cannot reach Rebuild API (${endpoint}). Verify the backend/serverless API is running and accessible.`,
      { status: 0, code: 'NETWORK_UNREACHABLE', endpoint }
    );
  } finally {
    window.clearTimeout(timer);
  }

  const rawText = await response.text();
  const trimmed = rawText.trim();

  if (trimmed.startsWith('<!doctype') || trimmed.startsWith('<html') || trimmed.startsWith('<')) {
    throw new RebuildApiError(
      `API route not active (${endpoint} returned HTML instead of JSON). Check Vercel /api routing or server middleware.`,
      { status: response.status || 404, code: 'HTML_FALLBACK', endpoint }
    );
  }

  let parsed: Record<string, unknown> = {};
  if (trimmed) {
    try {
      parsed = JSON.parse(trimmed) as Record<string, unknown>;
    } catch {
      throw new RebuildApiError(
        `Invalid AI response from ${endpoint} (HTTP ${response.status}).`,
        { status: response.status || 502, code: 'INVALID_JSON', endpoint }
      );
    }
  }

  if (!response.ok || parsed.success === false) {
    const serverCode = typeof parsed.error === 'string' ? parsed.error : `HTTP_${response.status}`;
    const serverMsg =
      typeof parsed.message === 'string' && parsed.message.trim()
        ? parsed.message.trim()
        : '';

    let friendly = serverMsg;
    if (!friendly) {
      if (response.status === 404) {
        friendly = `API route not found (${endpoint}).`;
      } else if (response.status === 401 || response.status === 403) {
        friendly = `Server authentication failed (${response.status}).`;
      } else if (response.status === 502 || response.status === 503 || response.status === 504) {
        friendly = `Rebuild API or AI provider is temporarily unavailable (${response.status}). Please retry.`;
      } else {
        friendly = `Request to ${endpoint} failed (HTTP ${response.status}).`;
      }
    }

    throw new RebuildApiError(friendly, {
      status: response.status,
      code: serverCode,
      endpoint,
    });
  }

  return parsed as T;
}

export function checkAIStatus<T = Record<string, unknown>>() {
  return apiRequestJson<T>('/api/ai/status', { method: 'GET', timeoutMs: 15_000 });
}

export function testAIConnection<T = Record<string, unknown>>() {
  return apiRequestJson<T>('/api/ai/test', { method: 'GET', timeoutMs: 30_000 });
}

export function generateWebsiteWithAI<T = Record<string, unknown>>(payload: unknown) {
  return apiRequestJson<T>('/api/generate-website', {
    method: 'POST',
    body: payload,
    timeoutMs: 95_000,
  });
}

export function generateWebAppWithAI<T = Record<string, unknown>>(payload: unknown) {
  return apiRequestJson<T>('/api/generate-webapp', {
    method: 'POST',
    body: payload,
    timeoutMs: 95_000,
  });
}

export function generateMobileAppWithAI<T = Record<string, unknown>>(payload: unknown) {
  return apiRequestJson<T>('/api/generate-mobile', {
    method: 'POST',
    body: payload,
    timeoutMs: 95_000,
  });
}

export function executeUnifiedAI<T = Record<string, unknown>>(payload: unknown) {
  return apiRequestJson<T>('/api/ai/execute', {
    method: 'POST',
    body: payload,
    timeoutMs: 95_000,
  });
}

export function compileWebAppFiles<T = Record<string, unknown>>(payload: unknown) {
  return apiRequestJson<T>('/api/webapp/compile', {
    method: 'POST',
    body: payload,
    timeoutMs: 45_000,
  });
}

export function importUrlWithAI<T = Record<string, unknown>>(payload: unknown) {
  return apiRequestJson<T>('/api/import-url', {
    method: 'POST',
    body: payload,
    timeoutMs: 95_000,
  });
}

export function analyzeReferenceWithAI<T = Record<string, unknown>>(payload: unknown) {
  return apiRequestJson<T>('/api/analyze-reference', {
    method: 'POST',
    body: payload,
    timeoutMs: 95_000,
  });
}
