// Server errors, grouped and counted, added to the report Otopcy reads every hour.
// instrumentation.ts (Next.js 15 and later)  →  export { onRequestError } from '@otopcy/connect/erreurs';
// Only the error type and message, the route pattern (/blog/[slug], never the visited address) and the counts are kept:
// no request data, no visitor data. At most 50 groups, in the memory of the server process.

type Groupe = { message: string; type: string; route: string; nombre: number; premiere: string; derniere: string };
type Registre = { depuis: string; groupes: Map<string, Groupe> };

// shared through globalThis: Next.js bundles instrumentation.ts and the /api/otopcy route separately
const CLE = Symbol.for('otopcy.erreurs');
const registre = (): Registre => ((globalThis as Record<symbol, Registre>)[CLE] ||= { depuis: new Date().toISOString(), groupes: new Map() });
const MAX = 50;
// errors Next.js uses for control flow (notFound(), redirect(), dynamic rendering): not bugs
const INTERNES = /^(NEXT_(NOT_FOUND|REDIRECT|HTTP_ERROR_FALLBACK)|DYNAMIC_SERVER_USAGE|BAILOUT_TO_CLIENT_SIDE_RENDERING)/;

type Contexte = { routePath?: string; routeType?: string };

/** Records one server error. Called by Next.js for every error thrown while handling a request. */
export function onRequestError(err: unknown, _requete?: unknown, contexte?: Contexte): void {
  try {
    const e = (err && typeof err === 'object' ? err : { message: String(err) }) as { name?: unknown; message?: unknown; digest?: unknown };
    if (typeof e.digest === 'string' && INTERNES.test(e.digest)) return;
    const type = typeof e.name === 'string' && e.name ? e.name.slice(0, 60) : 'Error';
    const message = (typeof e.message === 'string' && e.message ? e.message : 'Unknown error').replace(/\s+/g, ' ').trim().slice(0, 300);
    const route = String(contexte?.routePath || '').slice(0, 200);
    // the same error with another id, number or address is the same group
    const cle = `${type}|${route}|${message.replace(/[0-9a-f]{8,}|\d+/gi, '#')}`;
    const r = registre(), maintenant = new Date().toISOString(), g = r.groupes.get(cle);
    if (g) { g.nombre++; g.derniere = maintenant; return; }
    if (r.groupes.size >= MAX) { // full: the group seen least recently makes room
      let ancien = ''; for (const [k, x] of r.groupes) if (!ancien || x.derniere < r.groupes.get(ancien)!.derniere) ancien = k;
      r.groupes.delete(ancien);
    }
    r.groupes.set(cle, { message, type, route, nombre: 1, premiere: maintenant, derniere: maintenant });
  } catch {
    // never let error reporting break the site
  }
}

/** Grouped errors for the report, most frequent first. */
export function erreursServeur(): { depuis: string; erreurs: Groupe[] } {
  const r = registre();
  return { depuis: r.depuis, erreurs: [...r.groupes.values()].sort((a, b) => b.nombre - a.nombre || (a.derniere < b.derniere ? 1 : -1)).map(g => ({ ...g })) };
}
