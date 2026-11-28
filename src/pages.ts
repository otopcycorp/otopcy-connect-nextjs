// Pages Router: pages/api/otopcy.ts  →  export { default } from '@otopcy/connect/pages';
// Same answer as the App Router route, for a Node.js API route (req, res).
import { repondre } from './signature.js';

type Requete = { headers: Record<string, string | string[] | undefined> };
type Reponse = { statusCode: number; setHeader(nom: string, valeur: string): unknown; end(corps: string): unknown };

const entete = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || '';

export default async function otopcy(req: Requete, res: Reponse): Promise<void> {
  const { status, corps } = await repondre(entete(req.headers['x-otopcy-temps']), entete(req.headers['x-otopcy-signature']));
  res.statusCode = status;
  res.setHeader('Content-Type', status === 200 ? 'application/json' : 'text/plain');
  res.setHeader('Cache-Control', 'no-store');
  res.end(corps);
}
