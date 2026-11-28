// Verifies a request signed by Otopcy: Ed25519 signature of "<timestamp in ms>.<site id>", made by the pro-connecteur function.
// Web Crypto only, so it runs on Node.js (18.18+) and on the Edge runtime alike.

import { erreursServeur } from './erreurs.js';

export const VERSION = '1.1.0';

const octets = (b64: string) => Uint8Array.from(atob(b64), c => c.charCodeAt(0));

/**
 * True when `signature` is Otopcy's signature of `${temps}.${site}`, made less than 5 minutes ago.
 * The signature carries the site id: a request signed for another site is refused.
 */
export async function signatureValide(cle: string | undefined, temps: string, site: string | undefined, signature: string, maintenant = Date.now()): Promise<boolean> {
  if (!cle || !site || !/^\d{13}$/.test(temps) || Math.abs(maintenant - Number(temps)) > 300_000) return false;
  try {
    const brute = octets(cle), sig = octets(signature);
    if (brute.length !== 32 || sig.length !== 64) return false;
    const pub = await crypto.subtle.importKey('raw', brute, { name: 'Ed25519' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'Ed25519' }, pub, sig, new TextEncoder().encode(`${temps}.${site}`));
  } catch {
    return false;
  }
}

/** Status and JSON body answered to Otopcy, shared by the App Router and Pages Router handlers. */
export async function repondre(temps: string, signature: string): Promise<{ status: number; corps: string }> {
  if (!(await signatureValide(process.env.OTOPCY_CLE_PUBLIQUE, temps, process.env.OTOPCY_SITE, signature))) return { status: 404, corps: 'Not found' };
  let rapport: Record<string, unknown> = {};
  // written in full so that Next.js inlines the report prepared by withOtopcy() at build time
  try { rapport = JSON.parse(process.env.OTOPCY_RAPPORT || '{}'); } catch { /* no report: versions of Node.js and of the connector only */ }
  const node = (globalThis as { process?: { versions?: { node?: string } } }).process?.versions?.node || '';
  const { depuis, erreurs } = erreursServeur(); // empty until instrumentation.ts exports onRequestError
  return { status: 200, corps: JSON.stringify({ ...rapport, node, connecteur: VERSION, erreurs, erreurs_depuis: depuis }) };
}
