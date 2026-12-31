import { handleBmdCapHttp, type HttpRequestLike, type HttpResponseLike } from '../server/bmdCapHttp.js';

export default async function handler(req: HttpRequestLike, res: HttpResponseLike): Promise<void> {
  await handleBmdCapHttp(req, res);
}
