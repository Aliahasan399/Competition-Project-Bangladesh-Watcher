import type { IncomingMessage, ServerResponse } from 'node:http';
import { handleBmdCapHttp } from '../server/bmdCapHttp';

export default async function handler(req: IncomingMessage, res: ServerResponse): Promise<void> {
  await handleBmdCapHttp(req, res);
}
