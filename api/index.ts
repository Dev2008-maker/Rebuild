import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleApiRequest } from '../server/aiBackendPlugin.ts';

function normalizeVercelApiUrl(req: IncomingMessage): void {
  const raw = req.url || '/';
  const parsed = new URL(raw, 'http://localhost');
  const rewrittenPath = parsed.searchParams.get('__vf_api');
  if (rewrittenPath !== null) {
    parsed.searchParams.delete('__vf_api');
    const cleanSubPath = rewrittenPath.replace(/^\/+/, '');
    const remainingQs = parsed.searchParams.toString();
    req.url = `/api/${cleanSubPath}${remainingQs ? `?${remainingQs}` : ''}`;
  }
}

export default async function handler(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  normalizeVercelApiUrl(req);

  await new Promise<void>((resolve) => {
    let settled = false;
    const done = () => {
      if (!settled) {
        settled = true;
        resolve();
      }
    };

    res.once('finish', done);
    res.once('close', done);

    try {
      const handled = handleApiRequest(req, res);
      if (!handled && !res.writableEnded) {
        res.statusCode = 404;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            success: false,
            error: 'NOT_FOUND',
            message: `No Rebuild API route matched ${req.url || '/'}.`,
          })
        );
        done();
        return;
      }
      if (res.writableEnded) {
        done();
      }
    } catch (err) {
      if (!res.writableEnded) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(
          JSON.stringify({
            success: false,
            error: 'INTERNAL_SERVER_ERROR',
            message: err instanceof Error ? err.message : 'Unexpected API error.',
          })
        );
      }
      done();
    }
  });
}
