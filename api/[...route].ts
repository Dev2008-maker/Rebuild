import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleApiRequest } from '../server/aiBackendPlugin.ts';

export default function handler(req: IncomingMessage, res: ServerResponse) {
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
  }
}
