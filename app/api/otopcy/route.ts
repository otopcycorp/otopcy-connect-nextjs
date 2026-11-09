// Otopcy Connect pour Next.js (App Router) : à copier dans app/api/otopcy/route.ts du site client.
// Otopcy appelle cette route chaque heure, avec une requête signée (Ed25519) : sans signature valide, la route répond 404.
// Variables d'environnement (rien de secret, affichées dans Otopcy Pilote) :
//   OTOPCY_CLE_PUBLIQUE : la clé publique d'Otopcy ; OTOPCY_SITE : l'identifiant de ce site chez Otopcy.
// La signature porte l'identifiant du site : une requête signée pour un autre site est refusée.
// Le rapport des dépendances est préparé à la compilation par scripts/otopcy-rapport.mjs (voir README.md).
import { createPublicKey, verify } from 'node:crypto';
import rapport from '../../../.otopcy/rapport.json'; // projet avec src/ : '../../../../.otopcy/rapport.json'

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const ENTETE_SPKI = Buffer.from('302a300506032b6570032100', 'hex'); // en-tête d'une clé publique Ed25519 brute de 32 octets

export function signatureValide(cle: string | undefined, temps: string, site: string | undefined, signature: string, maintenant = Date.now()) {
  if (!cle || !site || !/^\d{13}$/.test(temps) || Math.abs(maintenant - Number(temps)) > 300_000) return false;
  try {
    const brute = Buffer.from(cle, 'base64'), sig = Buffer.from(signature, 'base64');
    if (brute.length !== 32 || sig.length !== 64) return false;
    const pub = createPublicKey({ key: Buffer.concat([ENTETE_SPKI, brute]), format: 'der', type: 'spki' });
    return verify(null, Buffer.from(`${temps}.${site}`), pub, sig);
  } catch {
    return false;
  }
}

export async function GET(req: Request) {
  const ok = signatureValide(process.env.OTOPCY_CLE_PUBLIQUE, req.headers.get('x-otopcy-temps') || '', process.env.OTOPCY_SITE, req.headers.get('x-otopcy-signature') || '');
  if (!ok) return new Response('Not found', { status: 404 });
  return Response.json({ ...rapport, node: process.versions.node, connecteur: '1.0.0' }, { headers: { 'Cache-Control': 'no-store' } });
}
