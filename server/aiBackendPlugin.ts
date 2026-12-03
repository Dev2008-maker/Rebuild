import fs from 'node:fs';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import type { Plugin } from 'vite';
import type { IncomingMessage, ServerResponse } from 'http';
import type { AIGenerationRequest, AIEditRequest } from '../src/types/aiWebsite.ts';
import {
  importWebsiteFromUrl,
  buildDesignFromReferenceCapture,
} from './urlImportService.ts';
import {
  buildFriendlyGeminiError,
  generateStructuredWebsite,
  generateWebsiteEditProposal,
} from './aiWebsiteService.ts';
import {
  buildFriendlyAIError,
  generateFullStackWebApp,
  runUnifiedAIAssist,
  type UnifiedAIAssistRequest,
} from './aiAppService.ts';
import { executeUnifiedAI, type UnifiedAIExecutionRequest } from './aiOrchestrator.ts';
import { checkAIRateLimit, resolveServerAIConfig, testAIConnection } from './aiProvider.ts';
import { compileWebAppToPreview } from './webapp/webappCompiler.ts';
import { handleBackendRoute } from './backend/backendRoutes.ts';
import { handleDeployRoute } from './deploy/deployRoutes.ts';
import type { WebAppFile, WebAppGenerationRequest } from '../src/types/webApp.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRootEnv = path.resolve(__dirname, '..', '.env');

function loadLocalEnvIfPresent(overrideLocal = false) {
  if (fs.existsSync(projectRootEnv)) {
    dotenv.config({ path: projectRootEnv, override: overrideLocal });
  }
}

loadLocalEnvIfPresent(false);

function readJsonBody(
  req: IncomingMessage,
  maxBytes: number
): Promise<Record<string, unknown>> {
  const preParsed = (req as IncomingMessage & { body?: unknown }).body;
  if (preParsed !== undefined && preParsed !== null) {
    if (typeof preParsed === 'string') {
      try {
        return Promise.resolve(JSON.parse(preParsed || '{}') as Record<string, unknown>);
      } catch {
        return Promise.reject(new Error('INVALID_JSON'));
      }
    }
    if (typeof preParsed === 'object' && !Buffer.isBuffer(preParsed)) {
      return Promise.resolve(preParsed as Record<string, unknown>);
    }
  }

  return new Promise((resolve, reject) => {
    let bodyStr = '';
    req.on('data', (chunk) => {
      bodyStr += chunk;
      if (bodyStr.length > maxBytes) {
        req.destroy();
        reject(new Error('PAYLOAD_TOO_LARGE'));
      }
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(bodyStr || '{}') as Record<string, unknown>);
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', (err) => reject(err));
  });
}

function setCorsHeaders(res: ServerResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-VF-Session');
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function getClientRateKey(req: IncomingMessage): string {
  const sid = req.headers['x-vf-session'];
  if (typeof sid === 'string' && sid.trim()) return sid.trim();
  return req.socket?.remoteAddress || 'local';
}

function handleAIStatusRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  dotenv.config({ path: projectRootEnv, override: true });
  const resolved = resolveServerAIConfig();
  sendJson(res, 200, {
    success: true,
    service: 'Rebuild Unified AI Service',
    configured: resolved.configured,
    provider: resolved.config?.provider || 'gemini',
    model: resolved.config?.modelName || 'gemini-3.5-flash-lite',
    fallbackModels: resolved.config?.fallbackModels || [],
    timeoutMs: resolved.config?.timeoutMs || 75_000,
    setupMessage: resolved.setupMessage,
  });
}

function handleAITestRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  dotenv.config({ path: projectRootEnv, override: true });
  testAIConnection()
    .then((result) => {
      sendJson(res, result.success ? 200 : 503, result);
    })
    .catch((err) => {
      sendJson(res, 500, {
        success: false,
        provider: 'gemini',
        message: err instanceof Error ? err.message : 'AI connection diagnostic failed.',
      });
    });
}

function handleUnifiedAIExecuteRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
    return;
  }

  readJsonBody(req, 6_500_000)
    .then(async (body) => {
      loadLocalEnvIfPresent(false);
      const resolved = resolveServerAIConfig();
      if (!resolved.configured || !resolved.config) {
        sendJson(res, 400, {
          success: false,
          error: 'MISSING_API_KEY',
          message: resolved.setupMessage,
        });
        return;
      }

      const rl = checkAIRateLimit(getClientRateKey(req));
      if (!rl.allowed) {
        sendJson(res, 429, {
          success: false,
          error: 'RATE_LIMITED',
          message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`,
        });
        return;
      }

      const execReq = body as unknown as UnifiedAIExecutionRequest;
      if (!execReq?.action) {
        sendJson(res, 400, {
          success: false,
          error: 'INVALID_ACTION',
          message: 'Specify an AI action to execute.',
        });
        return;
      }

      try {
        const result = await executeUnifiedAI(execReq, resolved.config);
        sendJson(res, 200, result);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.startsWith('EMPTY_')) {
          sendJson(res, 400, { success: false, error: msg.split(':')[0], message: msg });
          return;
        }
        const mapped = buildFriendlyAIError(err, resolved.config.modelName);
        sendJson(res, 500, { success: false, error: mapped.code, message: mapped.message });
      }
    })
    .catch((err: Error) => {
      sendJson(res, 400, {
        success: false,
        error: err.message === 'PAYLOAD_TOO_LARGE' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
        message: 'Malformed or oversized AI payload.',
      });
    });
}

function handleGenerateWebsiteRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method === 'GET') {
    dotenv.config({ path: projectRootEnv, override: true });
    const resolved = resolveServerAIConfig();
    sendJson(res, 200, {
      status: 'ok',
      service: 'Rebuild AI Website & Web App Generator',
      configured: resolved.configured,
      provider: resolved.config?.provider || 'gemini',
      model: resolved.config?.modelName || 'gemini-3.5-flash-lite',
      setupMessage: resolved.setupMessage,
    });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
    return;
  }

  const rl = checkAIRateLimit(getClientRateKey(req));
  if (!rl.allowed) {
    sendJson(res, 429, {
      success: false,
      error: 'RATE_LIMITED',
      message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`,
    });
    return;
  }

  // Up to 6.5 MB to support optional reference screenshot multimodal prompts
  readJsonBody(req, 6_500_000)
    .then(async (body) => {
      loadLocalEnvIfPresent(false);
      const resolved = resolveServerAIConfig();
      if (!resolved.configured || !resolved.config) {
        sendJson(res, 400, {
          success: false,
          error: 'MISSING_API_KEY',
          message: resolved.setupMessage,
        });
        return;
      }

      const genReq = body as unknown as AIGenerationRequest;
      const prompt = typeof genReq.prompt === 'string' ? genReq.prompt.trim() : '';
      if (!prompt) {
        sendJson(res, 400, {
          success: false,
          error: 'EMPTY_PROMPT',
          message: 'Describe the website you want to build.',
        });
        return;
      }

      try {
        const spec = await generateStructuredWebsite(
          { ...genReq, prompt },
          resolved.config
        );
        sendJson(res, 200, { success: true, spec });
      } catch (err) {
        console.error('[AI Generate Backend Error]:', err);
        const mapped = buildFriendlyGeminiError(err, resolved.config.modelName);
        sendJson(res, 500, {
          success: false,
          error: mapped.code,
          message: mapped.message,
        });
      }
    })
    .catch((err: Error) => {
      sendJson(res, 400, {
        success: false,
        error: err.message === 'PAYLOAD_TOO_LARGE' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
        message:
          err.message === 'PAYLOAD_TOO_LARGE'
            ? 'Reference image payload exceeds limit (max ~4.5 MB).'
            : 'Malformed JSON request payload.',
      });
    });
}

function handleEditWebsiteRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
    return;
  }

  readJsonBody(req, 256_000)
    .then(async (body) => {
      loadLocalEnvIfPresent(false);
      const resolved = resolveServerAIConfig();
      if (!resolved.configured || !resolved.config) {
        sendJson(res, 400, {
          success: false,
          error: 'MISSING_API_KEY',
          message: resolved.setupMessage,
        });
        return;
      }

      const rl = checkAIRateLimit(getClientRateKey(req));
      if (!rl.allowed) {
        sendJson(res, 429, {
          success: false,
          error: 'RATE_LIMITED',
          message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`,
        });
        return;
      }

      const editReq = body as unknown as AIEditRequest;
      const instruction =
        typeof editReq.instruction === 'string' ? editReq.instruction.trim() : '';
      if (!instruction) {
        sendJson(res, 400, {
          success: false,
          error: 'EMPTY_INSTRUCTION',
          message: 'Enter an editing instruction for the AI assistant.',
        });
        return;
      }

      try {
        const result = await generateWebsiteEditProposal(
          { ...editReq, instruction },
          resolved.config
        );
        sendJson(res, 200, result);
      } catch (err) {
        console.error('[AI Edit Backend Error]:', err);
        const mapped = buildFriendlyGeminiError(err, resolved.config.modelName);
        sendJson(res, 500, {
          success: false,
          error: mapped.code,
          message: mapped.message,
        });
      }
    })
    .catch((err: Error) => {
      sendJson(res, 400, {
        success: false,
        error: err.message === 'PAYLOAD_TOO_LARGE' ? 'PAYLOAD_TOO_LARGE' : 'INVALID_JSON',
        message: 'Malformed or oversized AI edit payload.',
      });
    });
}

function handleUrlImportRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
    return;
  }

  readJsonBody(req, 64_000)
    .then(async (body) => {
      loadLocalEnvIfPresent(false);
      const rawUrl = typeof body.url === 'string' ? body.url : '';
      const result = await importWebsiteFromUrl(rawUrl, {
        geminiApiKey: process.env.GEMINI_API_KEY?.trim(),
        geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
      });
      sendJson(
        res,
        result.success
          ? 200
          : result.status === 'invalid_url' || result.status === 'ssrf_blocked'
            ? 400
            : 422,
        result
      );
    })
    .catch((err: Error) => {
      sendJson(res, 400, {
        success: false,
        status: 'invalid_url',
        message:
          err.message === 'PAYLOAD_TOO_LARGE'
            ? 'Request payload too large.'
            : 'Malformed JSON payload.',
      });
    });
}

function handleReferenceImportRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
    return;
  }

  readJsonBody(req, 6_500_000)
    .then(async (body) => {
      loadLocalEnvIfPresent(false);
      const result = await buildDesignFromReferenceCapture({
        title: typeof body.title === 'string' ? body.title : undefined,
        sourceUrl: typeof body.sourceUrl === 'string' ? body.sourceUrl : undefined,
        layoutType:
          body.layoutType === 'institution' ||
          body.layoutType === 'commerce' ||
          body.layoutType === 'editorial' ||
          body.layoutType === 'saas' ||
          body.layoutType === 'social'
            ? body.layoutType
            : 'saas',
        heroHeading: typeof body.heroHeading === 'string' ? body.heroHeading : undefined,
        heroSubheading: typeof body.heroSubheading === 'string' ? body.heroSubheading : undefined,
        navItems: Array.isArray(body.navItems)
          ? body.navItems.filter((n): n is string => typeof n === 'string')
          : undefined,
        primaryColor: typeof body.primaryColor === 'string' ? body.primaryColor : undefined,
        accentColor: typeof body.accentColor === 'string' ? body.accentColor : undefined,
        screenshotBase64: typeof body.screenshotBase64 === 'string' ? body.screenshotBase64 : undefined,
        screenshotMimeType: typeof body.screenshotMimeType === 'string' ? body.screenshotMimeType : undefined,
        geminiApiKey: process.env.GEMINI_API_KEY?.trim(),
        geminiModel: process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite',
      });
      sendJson(res, 200, result);
    })
    .catch((err: Error) => {
      sendJson(res, 400, {
        success: false,
        status: 'invalid_url',
        message:
          err.message === 'PAYLOAD_TOO_LARGE'
            ? 'Uploaded image is too large (max ~4.5 MB).'
            : 'Malformed JSON payload.',
      });
    });
}

function handleGenerateWebAppRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
    return;
  }

  readJsonBody(req, 512_000)
    .then(async (body) => {
      loadLocalEnvIfPresent(false);
      const resolved = resolveServerAIConfig();
      if (!resolved.configured || !resolved.config) {
        sendJson(res, 400, {
          success: false,
          error: 'MISSING_API_KEY',
          message: resolved.setupMessage,
        });
        return;
      }
      const rl = checkAIRateLimit(getClientRateKey(req));
      if (!rl.allowed) {
        sendJson(res, 429, {
          success: false,
          error: 'RATE_LIMITED',
          message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`,
        });
        return;
      }
      const genReq = body as unknown as WebAppGenerationRequest;
      const prompt = typeof genReq.prompt === 'string' ? genReq.prompt.trim() : '';
      if (!prompt) {
        sendJson(res, 400, {
          success: false,
          error: 'EMPTY_PROMPT',
          message: 'Describe the web application you want to build.',
        });
        return;
      }

      try {
        const spec = await generateFullStackWebApp(
          { ...genReq, prompt },
          resolved.config
        );
        sendJson(res, 200, { success: true, spec });
      } catch (err) {
        console.error('[AI WebApp Backend Error]:', err);
        const mapped = buildFriendlyAIError(err, resolved.config.modelName);
        sendJson(res, 500, { success: false, error: mapped.code, message: mapped.message });
      }
    })
    .catch(() => {
      sendJson(res, 400, { success: false, error: 'INVALID_JSON', message: 'Malformed request.' });
    });
}

function handleCompileWebAppRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED' });
    return;
  }
  readJsonBody(req, 4_000_000)
    .then(async (body) => {
      const files = Array.isArray(body.files) ? (body.files as WebAppFile[]) : [];
      const title = typeof body.title === 'string' ? body.title : 'Rebuild App';
      const projectId = typeof body.projectId === 'string' ? body.projectId : 'default';
      const rawSession = req.headers['x-vf-session'];
      const sessionHeader = Array.isArray(rawSession) ? rawSession[0] : rawSession;
      const result = await compileWebAppToPreview({ title, files, projectId, sessionHeader });
      sendJson(res, 200, result);
    })
    .catch((err) => {
      sendJson(res, 400, {
        success: false,
        diagnostics: [{ file: 'compiler', line: 1, column: 1, message: String(err?.message || err) }],
      });
    });
}

function handleUnifiedAIAssistRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED' });
    return;
  }
  readJsonBody(req, 2_500_000)
    .then(async (body) => {
      loadLocalEnvIfPresent(false);
      const resolved = resolveServerAIConfig();
      if (!resolved.configured || !resolved.config) {
        sendJson(res, 400, {
          success: false,
          error: 'MISSING_API_KEY',
          message: resolved.setupMessage,
        });
        return;
      }
      const rl = checkAIRateLimit(getClientRateKey(req));
      if (!rl.allowed) {
        sendJson(res, 429, {
          success: false,
          error: 'RATE_LIMITED',
          message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`,
        });
        return;
      }
      const assistReq = body as unknown as UnifiedAIAssistRequest;
      const instruction = typeof assistReq.instruction === 'string' ? assistReq.instruction.trim() : '';
      if (!instruction) {
        sendJson(res, 400, {
          success: false,
          error: 'EMPTY_INSTRUCTION',
          message: 'Enter an instruction for Rebuild AI.',
        });
        return;
      }
      try {
        const result = await runUnifiedAIAssist(
          { ...assistReq, instruction },
          resolved.config
        );
        sendJson(res, 200, result);
      } catch (err) {
        const mapped = buildFriendlyAIError(err, resolved.config.modelName);
        sendJson(res, 500, { success: false, error: mapped.code, message: mapped.message });
      }
    })
    .catch(() => {
      sendJson(res, 400, { success: false, error: 'INVALID_JSON', message: 'Malformed payload.' });
    });
}

function handleGenerateMobileRequest(req: IncomingMessage, res: ServerResponse) {
  setCorsHeaders(res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }
  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED', message: 'Use POST.' });
    return;
  }

  readJsonBody(req, 512_000)
    .then(async (body) => {
      loadLocalEnvIfPresent(false);
      const resolved = resolveServerAIConfig();
      if (!resolved.configured || !resolved.config) {
        sendJson(res, 400, {
          success: false,
          error: 'MISSING_API_KEY',
          message: resolved.setupMessage,
        });
        return;
      }

      const rl = checkAIRateLimit(getClientRateKey(req));
      if (!rl.allowed) {
        sendJson(res, 429, {
          success: false,
          error: 'RATE_LIMITED',
          message: `Too many AI requests. Retry in ${rl.resetInSeconds}s.`,
        });
        return;
      }

      const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
      if (!prompt) {
        sendJson(res, 400, {
          success: false,
          error: 'EMPTY_PROMPT',
          message: 'Describe the mobile app you want to generate.',
        });
        return;
      }

      try {
        const result = await executeUnifiedAI(
          {
            action: 'generate_mobile',
            instruction: prompt,
            mobileRequest: {
              prompt,
              appName: typeof body.appName === 'string' ? body.appName : undefined,
              navigationPattern:
                body.navigationPattern === 'stack' ? 'stack' : 'bottom-tabs',
            },
          },
          resolved.config
        );
        sendJson(res, 200, result);
      } catch (err) {
        const mapped = buildFriendlyAIError(err, resolved.config.modelName);
        sendJson(res, 500, { success: false, error: mapped.code, message: mapped.message });
      }
    })
    .catch(() => {
      sendJson(res, 400, { success: false, error: 'INVALID_JSON', message: 'Malformed payload.' });
    });
}

const API_ROUTE_TABLE: Array<[string, (req: IncomingMessage, res: ServerResponse) => void]> = [
  ['/api/ai/status', handleAIStatusRequest],
  ['/api/ai-status', handleAIStatusRequest],
  ['/api/ai/test', handleAITestRequest],
  ['/api/ai/execute', handleUnifiedAIExecuteRequest],
  ['/api/generate-website', handleGenerateWebsiteRequest],
  ['/api/generate-webapp', handleGenerateWebAppRequest],
  ['/api/generate-mobile', handleGenerateMobileRequest],
  ['/api/webapp/compile', handleCompileWebAppRequest],
  ['/api/ai-assist', handleUnifiedAIAssistRequest],
  ['/api/edit-website', handleEditWebsiteRequest],
  ['/api/import-url', handleUrlImportRequest],
  ['/api/analyze-reference', handleReferenceImportRequest],
  ['/api/backend', handleBackendRoute],
  ['/api/deploy', handleDeployRoute],
];

export function handleApiRequest(req: IncomingMessage, res: ServerResponse): boolean {
  const rawUrl = (req.url || '/').split('?')[0];
  for (const [prefix, handler] of API_ROUTE_TABLE) {
    if (rawUrl === prefix || rawUrl.startsWith(`${prefix}/`)) {
      handler(req, res);
      return true;
    }
  }
  return false;
}

export function aiBackendPlugin(): Plugin {
  const mount = (server: { middlewares: { use: (path: string, fn: any) => void } }) => {
    for (const [prefix, handler] of API_ROUTE_TABLE) {
      server.middlewares.use(prefix, handler);
    }
  };

  return {
    name: 'rebuild-ai-backend',
    configureServer(server) {
      mount(server);
    },
    configurePreviewServer(server) {
      mount(server);
    },
  };
}
