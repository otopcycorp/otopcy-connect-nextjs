// next.config.mjs  →  export default withOtopcy({ ...your config });
// At each production build, prepares the report Otopcy reads through /api/otopcy: versions of Next.js and React,
// build id and date, outdated dependencies (npm outdated) and known vulnerabilities (npm audit --omit=dev).
// No personal data, no secret. The report is inlined into the build: nothing to commit, nothing to ignore.
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { join } from 'node:path';

type Config = Record<string, any>;
type FabriqueConfig = (phase: string, ctx?: any) => Config | Promise<Config>;

const npmJson = (args: string[], dossier: string) => { // npm exits with an error code as soon as it finds something: only its output matters
  const r = spawnSync('npm', [...args, '--json'], { cwd: dossier, encoding: 'utf8', maxBuffer: 50 * 1024 * 1024, shell: process.platform === 'win32' });
  try { return JSON.parse(r.stdout || '{}'); } catch { return {}; }
};

/** The report served to Otopcy, computed in the project folder. */
export function preparerRapport(dossier = process.cwd()) {
  const exiger = createRequire(join(dossier, 'package.json'));
  const version = (nom: string) => { try { return String(exiger(`${nom}/package.json`).version || ''); } catch { return ''; } };
  const perimees = Object.entries(npmJson(['outdated'], dossier) as Record<string, { current?: string; latest?: string }>)
    .map(([nom, d]) => ({ nom, actuelle: d.current || '', derniere: d.latest || '' }))
    .filter(d => d.actuelle && d.derniere && d.actuelle !== d.derniere);
  const audit = npmJson(['audit', '--omit=dev'], dossier);
  const failles = Object.entries((audit.vulnerabilities || {}) as Record<string, { severity?: string; via?: unknown[] }>).map(([nom, v]) => {
    const via = ((v.via || []).find(x => typeof x === 'object') || {}) as { title?: string; url?: unknown };
    return { nom, gravite: v.severity || '', titre: via.title || '', lien: typeof via.url === 'string' && via.url.startsWith('https://') ? via.url : '' };
  });
  const build = { id: process.env.VERCEL_GIT_COMMIT_SHA || process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || randomUUID(), date: new Date().toISOString() };
  return { next: version('next'), react: version('react'), build, dependances: { perimees, failles } };
}

/** Wraps your Next.js config: the Otopcy report is prepared once per build and inlined as OTOPCY_RAPPORT. */
export function withOtopcy(config: Config | FabriqueConfig = {}): FabriqueConfig {
  return async (phase, ctx) => {
    const base = typeof config === 'function' ? await config(phase, ctx) : config;
    // build workers load the config again: they inherit the report through process.env and do not run npm twice
    if (phase === 'phase-production-build' && !process.env.OTOPCY_RAPPORT) {
      const rapport = preparerRapport();
      process.env.OTOPCY_RAPPORT = JSON.stringify(rapport);
      console.log(`Otopcy Connect: report ready (${rapport.dependances.perimees.length} outdated dependencies, ${rapport.dependances.failles.length} known vulnerabilities)`);
    }
    return {
      ...base,
      ...(process.env.OTOPCY_RAPPORT && { env: { ...base.env, OTOPCY_RAPPORT: process.env.OTOPCY_RAPPORT } }),
      // bundled, so that OTOPCY_RAPPORT is inlined in the Pages Router too
      transpilePackages: [...new Set([...(base.transpilePackages || []), '@otopcy/connect'])],
    };
  };
}
