// Otopcy Connect pour Next.js : suspension d'un site décidée dans Otopcy Pilote (à copier à la racine du projet, ou dans src/).
// Si le projet a déjà un middleware.ts, ajouter l'appel à suspendu() au début du sien.
// L'état est relu au plus toutes les 2 minutes ; si Otopcy ne répond pas, le site reste en ligne.
// Les visiteurs voient une page neutre (503) : le motif de la suspension n'est jamais affiché.
import { NextResponse, type NextRequest } from 'next/server';

const ADRESSE = 'https://csiwstorrmlipmrdszkh.supabase.co/functions/v1/pro-visites?statut=';
let etat = { lu: 0, suspendu: false, reprise: '' };

async function suspendu() {
  const site = process.env.OTOPCY_SITE;
  if (!site) return false;
  if (Date.now() - etat.lu > 120_000) {
    etat.lu = Date.now();
    try {
      const r = await fetch(ADRESSE + encodeURIComponent(site), { cache: 'no-store', signal: AbortSignal.timeout(3000) });
      const j = await r.json();
      etat = { lu: Date.now(), suspendu: j.suspendu === true, reprise: typeof j.reprise === 'string' ? j.reprise : '' };
    } catch {
      // Otopcy injoignable : on garde le dernier état connu
    }
  }
  return etat.suspendu;
}

const PAGE = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Site temporairement indisponible</title></head>
<body style="margin:0;display:grid;place-items:center;min-height:100vh;background:#f5f5f7;font:16px/1.6 -apple-system,Segoe UI,Helvetica,Arial,sans-serif;color:#0a0a0a">
<main style="max-width:460px;margin:24px;padding:36px;border-radius:24px;background:#fff;text-align:center"><h1 style="font-size:22px;margin:0 0 10px">Site temporairement indisponible</h1>
<p style="margin:0;color:#555">Merci de revenir un peu plus tard.</p></main></body></html>`;

export async function middleware(req: NextRequest) {
  if (req.nextUrl.pathname.startsWith('/api/otopcy') || !(await suspendu())) return NextResponse.next();
  const reprise = etat.reprise ? Math.max(60, Math.round((Date.parse(`${etat.reprise}T00:00:00Z`) - Date.now()) / 1000)) : 3600;
  return new NextResponse(PAGE, { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Retry-After': String(reprise), 'Cache-Control': 'no-store' } });
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
