import type { IncomingMessage, ServerResponse } from 'http';
import type { DeploymentProviderId, DeployFilePayload } from './types.ts';
import {
  addCustomDomainForSession,
  connectProviderForSession,
  disconnectProviderForSession,
  getDeploymentsForSession,
  getSubdomainArchitectureBlueprint,
  listProvidersForSession,
  publishWebsiteForSession,
  rollbackDeploymentForSession,
  verifyCustomDomainForSession,
} from './deployService.ts';

function isValidProvider(val: unknown): val is DeploymentProviderId {
  return val === 'vercel' || val === 'netlify' || val === 'cloudflare';
}

function getSessionHeader(req: IncomingMessage): string | undefined {
  const raw = req.headers['x-vf-session'];
  if (Array.isArray(raw)) return raw[0];
  return typeof raw === 'string' ? raw : undefined;
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req: IncomingMessage, maxBytes: number): Promise<Record<string, unknown>> {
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

function handleAuthErrorStatus(msg: string): number {
  if (msg.startsWith('UNAUTHORIZED_SESSION') || msg.startsWith('AUTHORIZATION_REQUIRED')) {
    return 401;
  }
  if (msg.startsWith('PROVIDER_NOT_CONNECTED')) return 403;
  if (msg.startsWith('SECURITY_BLOCKED') || msg.startsWith('INVALID_')) return 400;
  if (msg.startsWith('NOT_FOUND')) return 404;
  return 400;
}

export function handleDeployRoute(req: IncomingMessage, res: ServerResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-VF-Session');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const route = parsedUrl.pathname.replace(/^\/api\/deploy/, '') || '/';
  const sessionId = getSessionHeader(req);

  if (req.method === 'GET' && route === '/providers') {
    try {
      const providers = listProvidersForSession(sessionId);
      sendJson(res, 200, { success: true, providers });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to list hosting providers.';
      sendJson(res, handleAuthErrorStatus(msg), { success: false, error: msg });
    }
    return;
  }

  if (req.method === 'GET' && route === '/history') {
    try {
      const projectId = parsedUrl.searchParams.get('projectId') || undefined;
      const result = getDeploymentsForSession(sessionId, projectId);
      sendJson(res, 200, { success: true, ...result });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to fetch deployment history.';
      sendJson(res, handleAuthErrorStatus(msg), { success: false, error: msg });
    }
    return;
  }

  if (req.method === 'GET' && route === '/subdomain-blueprint') {
    const slug = parsedUrl.searchParams.get('slug') || 'my-site';
    const blueprint = getSubdomainArchitectureBlueprint(slug);
    sendJson(res, 200, { success: true, blueprint });
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { success: false, error: 'METHOD_NOT_ALLOWED' });
    return;
  }

  if (route === '/connect') {
    readJsonBody(req, 32_000)
      .then(async (body) => {
        if (!isValidProvider(body.provider)) {
          sendJson(res, 400, { success: false, error: 'Unsupported hosting provider.' });
          return;
        }
        const connected = await connectProviderForSession(sessionId, {
          provider: body.provider,
          token: typeof body.token === 'string' ? body.token : undefined,
          accountId: typeof body.accountId === 'string' ? body.accountId : undefined,
          useServerEnv: Boolean(body.useServerEnv),
          acknowledgedCostTerms: Boolean(body.acknowledgedCostTerms),
        });
        sendJson(res, 200, { success: true, ...connected });
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Failed to connect hosting provider.';
        sendJson(res, handleAuthErrorStatus(msg), { success: false, error: msg });
      });
    return;
  }

  if (route === '/disconnect') {
    readJsonBody(req, 16_000)
      .then((body) => {
        if (!isValidProvider(body.provider)) {
          sendJson(res, 400, { success: false, error: 'Invalid provider.' });
          return;
        }
        disconnectProviderForSession(sessionId, body.provider);
        sendJson(res, 200, { success: true });
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Failed to disconnect provider.';
        sendJson(res, handleAuthErrorStatus(msg), { success: false, error: msg });
      });
    return;
  }

  if (route === '/publish') {
    // Allow up to 26MB encoded JSON static production build payload
    readJsonBody(req, 28_000_000)
      .then(async (body) => {
        if (!isValidProvider(body.provider)) {
          sendJson(res, 400, { success: false, error: 'Select a supported hosting provider.' });
          return;
        }
        const record = await publishWebsiteForSession(sessionId, {
          projectId: typeof body.projectId === 'string' ? body.projectId : 'default',
          projectName: typeof body.projectName === 'string' ? body.projectName : 'VisualForge Site',
          siteSlug: typeof body.siteSlug === 'string' ? body.siteSlug : undefined,
          provider: body.provider,
          environment: body.environment === 'preview' ? 'preview' : 'production',
          files: Array.isArray(body.files) ? (body.files as DeployFilePayload[]) : [],
        });

        sendJson(res, record.status === 'failed' ? 502 : 200, {
          success: record.status !== 'failed',
          record,
          error: record.errorMessage,
        });
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Publish failed.';
        sendJson(res, handleAuthErrorStatus(msg), { success: false, error: msg });
      });
    return;
  }

  if (route === '/rollback') {
    readJsonBody(req, 16_000)
      .then(async (body) => {
        const deploymentId = typeof body.deploymentId === 'string' ? body.deploymentId : '';
        const resRb = await rollbackDeploymentForSession(sessionId, deploymentId);
        sendJson(res, 200, { success: true, ...resRb });
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Rollback failed.';
        sendJson(res, handleAuthErrorStatus(msg), { success: false, error: msg });
      });
    return;
  }

  if (route === '/domains') {
    readJsonBody(req, 32_000)
      .then(async (body) => {
        if (!isValidProvider(body.provider)) {
          sendJson(res, 400, { success: false, error: 'Valid hosting provider is required.' });
          return;
        }
        const domain = await addCustomDomainForSession(sessionId, {
          projectId: typeof body.projectId === 'string' ? body.projectId : 'default',
          provider: body.provider,
          domain: typeof body.domain === 'string' ? body.domain : '',
          providerProjectId:
            typeof body.providerProjectId === 'string' ? body.providerProjectId : undefined,
          siteSlug: typeof body.siteSlug === 'string' ? body.siteSlug : 'site',
        });
        sendJson(res, 200, { success: true, domain });
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Custom domain configuration failed.';
        sendJson(res, handleAuthErrorStatus(msg), { success: false, error: msg });
      });
    return;
  }

  if (route === '/domains/verify') {
    readJsonBody(req, 16_000)
      .then(async (body) => {
        const domainId = typeof body.domainId === 'string' ? body.domainId : '';
        const domain = await verifyCustomDomainForSession(sessionId, domainId);
        sendJson(res, 200, { success: true, domain });
      })
      .catch((err) => {
        const msg = err instanceof Error ? err.message : 'Domain verification failed.';
        sendJson(res, handleAuthErrorStatus(msg), { success: false, error: msg });
      });
    return;
  }

  sendJson(res, 404, { success: false, error: 'UNKNOWN_DEPLOY_ROUTE' });
}
