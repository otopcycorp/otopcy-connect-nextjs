// Otopcy Connect pour Next.js : prépare .otopcy/rapport.json à chaque compilation (script « prebuild »).
// Contenu : versions de Next.js et de React, identifiant et date de la compilation, dépendances périmées (npm outdated)
// et failles connues (npm audit). Aucune donnée personnelle, aucun secret.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';

const version = nom => { try { return JSON.parse(readFileSync(`node_modules/${nom}/package.json`, 'utf8')).version; } catch { return ''; } };
const npmJson = args => { // npm répond avec un code d'erreur dès qu'il trouve quelque chose : seule la sortie compte
  const r = spawnSync('npm', [...args, '--json'], { encoding: 'utf8', maxBuffer: 50 * 1024 * 1024, shell: process.platform === 'win32' });
  try { return JSON.parse(r.stdout || '{}'); } catch { return {}; }
};

const perimees = Object.entries(npmJson(['outdated'])).map(([nom, d]) => ({ nom, actuelle: d.current || '', derniere: d.latest || '' })).filter(d => d.actuelle && d.derniere && d.actuelle !== d.derniere);
const audit = npmJson(['audit', '--omit=dev']);
const failles = Object.entries(audit.vulnerabilities || {}).map(([nom, v]) => {
  const via = (v.via || []).find(x => typeof x === 'object') || {};
  return { nom, gravite: v.severity || '', titre: via.title || '', lien: typeof via.url === 'string' && via.url.startsWith('https://') ? via.url : '' };
});

const build = { id: process.env.VERCEL_GIT_COMMIT_SHA || process.env.CF_PAGES_COMMIT_SHA || process.env.GITHUB_SHA || randomUUID(), date: new Date().toISOString() };
if (!existsSync('.otopcy')) mkdirSync('.otopcy');
writeFileSync('.otopcy/rapport.json', JSON.stringify({ next: version('next'), react: version('react'), build, dependances: { perimees, failles } }, null, 2));
console.log(`Otopcy Connect : rapport prêt (${perimees.length} dépendances périmées, ${failles.length} failles connues)`);
