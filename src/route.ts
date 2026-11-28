// App Router: app/api/otopcy/route.ts  →  export { GET } from '@otopcy/connect/route';
// Otopcy calls this route every hour with a signed request. Without a valid signature, it answers 404.
import { repondre } from './signature.js';

export async function GET(req: Request): Promise<Response> {
  const { status, corps } = await repondre(req.headers.get('x-otopcy-temps') || '', req.headers.get('x-otopcy-signature') || '');
  return new Response(corps, { status, headers: { 'Content-Type': status === 200 ? 'application/json' : 'text/plain', 'Cache-Control': 'no-store' } });
}
