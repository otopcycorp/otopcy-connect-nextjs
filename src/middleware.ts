// Applies a suspension decided by Otopcy: visitors get a neutral "temporarily unavailable" page (503), never the reason.
// middleware.ts (Next.js 13 to 15)  →  export { middleware } from '@otopcy/connect/middleware';
// proxy.ts (Next.js 16 and later)   →  export { proxy } from '@otopcy/connect/middleware';
// The status is read again at most every 2 minutes; if Otopcy does not answer, the site stays online.
// Returns nothing to let the request through, so it also fits inside an existing middleware (see suspendu()).

const ADRESSE = 'https://csiwstorrmlipmrdszkh.supabase.co/functions/v1/pro-visites?statut=';
let etat = { site: '', lu: 0, suspendu: false, reprise: '' };

/** True when Otopcy has suspended the site named by OTOPCY_SITE. */
export async function suspendu(): Promise<boolean> {
  const site = process.env.OTOPCY_SITE;
  if (!site) return false;
  if (etat.site !== site || Date.now() - etat.lu > 120_000) {
    etat = etat.site === site ? { ...etat, lu: Date.now() } : { site, lu: Date.now(), suspendu: false, reprise: '' };
    try {
      const r = await fetch(ADRESSE + encodeURIComponent(site), { cache: 'no-store', signal: AbortSignal.timeout(3000) });
      const j = await r.json() as { suspendu?: unknown; reprise?: unknown };
      etat = { site, lu: Date.now(), suspendu: j.suspendu === true, reprise: typeof j.reprise === 'string' ? j.reprise : '' };
    } catch {
      // Otopcy unreachable: keep the last known status
    }
  }
  return etat.suspendu;
}

const TEXTES = {
  fr: ['fr', 'Site temporairement indisponible', 'Merci de revenir un peu plus tard.'],
  en: ['en', 'Website temporarily unavailable', 'Please come back a little later.'],
};

/** The 503 page shown to visitors while the site is suspended, in French or English. */
export function pageIndisponible(langue = ''): Response {
  const [lang, titre, texte] = /^fr\b/i.test(langue) ? TEXTES.fr : TEXTES.en;
  const page = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${titre}</title></head>
<body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#f5f5f7;font:16px/1.6 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#0a0a0a">
<main style="max-width:460px;margin:24px;padding:36px;border-radius:24px;background:#fff;text-align:center"><h1 style="font-size:22px;margin:0 0 10px">${titre}</h1>
<p style="margin:0;color:#555">${texte}</p></main></body></html>`;
  const reprise = etat.reprise ? Math.max(60, Math.round((Date.parse(`${etat.reprise}T00:00:00Z`) - Date.now()) / 1000)) : 3600;
  return new Response(page, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': String(Number.isFinite(reprise) ? reprise : 3600), 'Cache-Control': 'no-store' } });
}

export async function middleware(req: Request): Promise<Response | undefined> {
  const chemin = new URL(req.url).pathname;
  if (chemin.startsWith('/api/otopcy') || chemin.startsWith('/_next/') || !(await suspendu())) return undefined;
  return pageIndisponible(req.headers.get('accept-language') || '');
}

export { middleware as proxy };
