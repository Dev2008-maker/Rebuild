import { handleApiRequest } from '../server/aiBackendPlugin.ts';

export default function handler(req: any, res: any) {
  handleApiRequest(req, res);
}
