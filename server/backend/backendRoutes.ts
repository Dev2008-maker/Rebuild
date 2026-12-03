import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  createTableForSession,
  deleteEndpointForSession,
  deleteRecordForSession,
  deleteTableForSession,
  getBackendStateForSession,
  insertRecordForSession,
  invokeEndpointForSession,
  loginUserForSession,
  manageStorageFileForSession,
  manageUserForSession,
  provisionBlueprintForSession,
  readStorageFileForSession,
  registerUserForSession,
  sendTransactionalEmailForSession,
  updateAuthConfigForSession,
  updateRecordForSession,
  updateTableForSession,
  uploadStorageFileForSession,
  upsertEndpointForSession,
  upsertEnvVarForSession,
} from './backendStore.ts';

function getSessionHeader(req: IncomingMessage): string | undefined {
  const raw = req.headers['x-vf-session'];
  if (Array.isArray(raw)) return raw[0];
  return typeof raw === 'string' ? raw : undefined;
}

function getBearerHeader(req: IncomingMessage): string | undefined {
  const raw = req.headers.authorization;
  const str = Array.isArray(raw) ? raw[0] : raw;
  if (!str || !str.toLowerCase().startsWith('bearer ')) return undefined;
  return str.slice(7).trim();
}

function sendJson(res: ServerResponse, statusCode: number, payload: unknown): void {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(payload));
}

function readJsonBody(req: IncomingMessage, maxBytes = 7_500_000): Promise<Record<string, unknown>> {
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

function statusFromError(msg: string): number {
  if (msg.startsWith('UNAUTHORIZED_SESSION') || msg.startsWith('AUTH_INVALID')) return 401;
  if (msg.startsWith('AUTH_DISABLED')) return 403;
  if (msg.startsWith('CONFLICT') || msg.startsWith('DUPLICATE_')) return 409;
  if (msg.startsWith('NOT_FOUND')) return 404;
  return 400;
}

export function handleBackendRoute(req: IncomingMessage, res: ServerResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-VF-Session');

  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const route = parsedUrl.pathname.replace(/^\/api\/backend/, '') || '/';
  const sessionId = getSessionHeader(req);
  const projectIdParam = parsedUrl.searchParams.get('projectId') || 'default';

  // File download / public serve endpoint
  if (req.method === 'GET' && route === '/storage/file') {
    try {
      const fileId = parsedUrl.searchParams.get('fileId') || '';
      const file = readStorageFileForSession(sessionId, projectIdParam, fileId);
      res.statusCode = 200;
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader('Content-Disposition', `inline; filename="${file.filename.replace(/"/g, '')}"`);
      res.end(file.bytes);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to read storage file.';
      sendJson(res, statusFromError(msg), { success: false, error: msg });
    }
    return;
  }

  // Dynamic project custom REST endpoint runner: /invoke/<projectId>/<endpointPath>
  if (route.startsWith('/invoke/')) {
    const remainder = route.slice('/invoke/'.length);
    const slashIdx = remainder.indexOf('/');
    const invokeProj = slashIdx >= 0 ? remainder.slice(0, slashIdx) : remainder;
    const epPath = slashIdx >= 0 ? remainder.slice(slashIdx) : '/';

    const runInvoke = (body: Record<string, unknown>) => {
      try {
        const result = invokeEndpointForSession(
          sessionId,
          invokeProj || projectIdParam,
          req.method || 'GET',
          epPath,
          body,
          getBearerHeader(req)
        );
        sendJson(res, result.status, result.payload);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Endpoint execution error.';
        sendJson(res, statusFromError(msg), { success: false, error: msg });
      }
    };

    if (req.method === 'GET' || req.method === 'DELETE') {
      const queryObj = Object.fromEntries(parsedUrl.searchParams.entries());
      runInvoke(queryObj);
    } else {
      readJsonBody(req)
        .then(runInvoke)
        .catch((err) => sendJson(res, 400, { success: false, error: String(err.message || err) }));
    }
    return;
  }

  if (req.method === 'GET' && route === '/state') {
    try {
      const state = getBackendStateForSession(sessionId, projectIdParam);
      sendJson(res, 200, { success: true, state });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load backend state.';
      sendJson(res, statusFromError(msg), { success: false, error: msg });
    }
    return;
  }

  // All remaining state mutations are JSON requests
  readJsonBody(req)
    .then((body) => {
      const pid = typeof body.projectId === 'string' && body.projectId ? body.projectId : projectIdParam;

      if (route === '/provision' && req.method === 'POST') {
        const state = provisionBlueprintForSession(sessionId, pid, body.blueprint as any);
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/tables' && req.method === 'POST') {
        const state = createTableForSession(sessionId, pid, body as any);
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/tables' && req.method === 'PATCH') {
        const state = updateTableForSession(sessionId, pid, body as any);
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/tables' && req.method === 'DELETE') {
        const state = deleteTableForSession(sessionId, pid, String(body.tableId || ''));
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/records' && req.method === 'POST') {
        const state = insertRecordForSession(
          sessionId,
          pid,
          String(body.tableId || ''),
          (body.data || {}) as Record<string, unknown>
        );
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/records' && (req.method === 'PUT' || req.method === 'PATCH')) {
        const state = updateRecordForSession(
          sessionId,
          pid,
          String(body.tableId || ''),
          String(body.recordId || ''),
          (body.data || {}) as Record<string, unknown>
        );
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/records' && req.method === 'DELETE') {
        const state = deleteRecordForSession(
          sessionId,
          pid,
          String(body.tableId || ''),
          String(body.recordId || '')
        );
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/auth/register' && req.method === 'POST') {
        const resAuth = registerUserForSession(sessionId, pid, body as any);
        sendJson(res, 200, { success: true, ...resAuth });
        return;
      }

      if (route === '/auth/login' && req.method === 'POST') {
        const resAuth = loginUserForSession(sessionId, pid, body as any);
        sendJson(res, 200, { success: true, ...resAuth });
        return;
      }

      if (route === '/auth/users' && req.method === 'POST') {
        const state = manageUserForSession(sessionId, pid, body as any);
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/auth/config' && req.method === 'PATCH') {
        const state = updateAuthConfigForSession(sessionId, pid, (body.authConfig || {}) as any);
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/storage/upload' && req.method === 'POST') {
        const state = uploadStorageFileForSession(sessionId, pid, body as any);
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/storage/manage' && req.method === 'POST') {
        const state = manageStorageFileForSession(sessionId, pid, body as any);
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/endpoints' && req.method === 'POST') {
        const state = upsertEndpointForSession(sessionId, pid, body as any);
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/endpoints' && req.method === 'DELETE') {
        const state = deleteEndpointForSession(sessionId, pid, String(body.endpointId || ''));
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/email/send' && req.method === 'POST') {
        const state = sendTransactionalEmailForSession(sessionId, pid, body as any);
        sendJson(res, 200, { success: true, state });
        return;
      }

      if (route === '/env' && req.method === 'POST') {
        const state = upsertEnvVarForSession(sessionId, pid, body as any);
        sendJson(res, 200, { success: true, state });
        return;
      }

      sendJson(res, 404, { success: false, error: 'UNKNOWN_BACKEND_ROUTE' });
    })
    .catch((err) => {
      const msg = err instanceof Error ? err.message : 'Backend request error.';
      sendJson(res, statusFromError(msg), { success: false, error: msg });
    });
}
