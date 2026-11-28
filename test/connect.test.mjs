// Tests on the compiled package (npm test builds it first). Signatures are made like pro-connecteur does: Ed25519 over "<ms>.<site>".
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { VERSION, signatureValide } from '../dist/signature.js';
import { GET } from '../dist/route.js';
import pages from '../dist/pages.js';
import { middleware, proxy } from '../dist/middleware.js';
import { OtopcyVisites } from '../dist/visites.js';
import { preparerRapport, withOtopcy } from '../dist/config.js';
import { onRequestError, erreursServeur } from '../dist/erreurs.js';

const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const CLE = publicKey.export({ format: 'der', type: 'spki' }).subarray(12).toString('base64'); // raw 32-byte key, as shown in Pilote
const signer = (temps, site) => sign(null, Buffer.from(`${temps}.${site}`), privateKey).toString('base64');
const SITE = '7d0c3c1e-0000-4000-8000-000000000001';

test('the version matches package.json', () => {
  assert.equal(VERSION, JSON.parse(readFileSync(new URL('../package.json', import.meta.url))).version);
});

test('signatureValide accepts only a fresh signature for this site', async () => {
  const t = String(Date.now());
  assert.equal(await signatureValide(CLE, t, SITE, signer(t, SITE)), true);
  assert.equal(await signatureValide(CLE, t, SITE, signer(t, 'autre-site')), false, 'signed for another site');
  const vieux = String(Date.now() - 301_000);
  assert.equal(await signatureValide(CLE, vieux, SITE, signer(vieux, SITE)), false, 'older than 5 minutes');
  assert.equal(await signatureValide(CLE, t + '0', SITE, signer(t, SITE)), false, 'timestamp not 13 digits');
  const { publicKey: autre } = generateKeyPairSync('ed25519');
  assert.equal(await signatureValide(autre.export({ format: 'der', type: 'spki' }).subarray(12).toString('base64'), t, SITE, signer(t, SITE)), false, 'other key');
  assert.equal(await signatureValide(undefined, t, SITE, signer(t, SITE)), false, 'no key');
  assert.equal(await signatureValide(CLE, t, undefined, signer(t, SITE)), false, 'no site');
  assert.equal(await signatureValide('pas-du-base64!', t, SITE, 'xx'), false, 'garbage');
});

test('App Router GET: 404 without signature, report with one', async () => {
  process.env.OTOPCY_CLE_PUBLIQUE = CLE; process.env.OTOPCY_SITE = SITE;
  process.env.OTOPCY_RAPPORT = JSON.stringify({ next: '16.0.0', build: { id: 'abc' }, dependances: { perimees: [], failles: [] } });
  assert.equal((await GET(new Request('https://exemple.cm/api/otopcy'))).status, 404);
  const t = String(Date.now());
  const r = await GET(new Request('https://exemple.cm/api/otopcy', { headers: { 'x-otopcy-temps': t, 'x-otopcy-signature': signer(t, SITE) } }));
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('cache-control'), 'no-store');
  const j = await r.json();
  assert.equal(j.next, '16.0.0'); assert.equal(j.build.id, 'abc'); assert.equal(j.node, process.versions.node); assert.equal(j.connecteur, VERSION);
  delete process.env.OTOPCY_RAPPORT;
  const sans = await (await GET(new Request('https://exemple.cm/api/otopcy', { headers: { 'x-otopcy-temps': t, 'x-otopcy-signature': signer(t, SITE) } }))).json();
  assert.deepEqual(Object.keys(sans).sort(), ['connecteur', 'erreurs', 'erreurs_depuis', 'node'], 'without withOtopcy(): versions and errors only');
  assert.deepEqual(sans.erreurs, []);
});

test('Pages Router handler answers the same way', async () => {
  const res = () => ({ statusCode: 0, h: {}, corps: '', setHeader(k, v) { this.h[k] = v; }, end(c) { this.corps = c; } });
  const a = res(); await pages({ headers: {} }, a);
  assert.equal(a.statusCode, 404);
  const t = String(Date.now()), b = res();
  await pages({ headers: { 'x-otopcy-temps': t, 'x-otopcy-signature': signer(t, SITE) } }, b);
  assert.equal(b.statusCode, 200); assert.equal(JSON.parse(b.corps).connecteur, VERSION);
});

test('middleware: suspension page, Otopcy route left open, site online when Otopcy is unreachable', async () => {
  const vrai = globalThis.fetch; let appels = 0;
  try {
    globalThis.fetch = async () => { appels++; return new Response(JSON.stringify({ suspendu: true, reprise: '2099-01-01' })); };
    process.env.OTOPCY_SITE = 'site-suspendu';
    const r = await middleware(new Request('https://exemple.cm/', { headers: { 'accept-language': 'fr-FR,fr;q=0.9' } }));
    assert.equal(r.status, 503);
    assert.match(await r.text(), /Site temporairement indisponible/);
    assert.ok(Number(r.headers.get('retry-after')) > 3600);
    assert.match(await (await proxy(new Request('https://exemple.cm/a'))).text(), /temporarily unavailable/, 'English by default');
    assert.equal(await middleware(new Request('https://exemple.cm/api/otopcy')), undefined);
    assert.equal(appels, 1, 'status cached for 2 minutes');
    globalThis.fetch = async () => { throw new Error('hors ligne'); };
    process.env.OTOPCY_SITE = 'site-injoignable';
    assert.equal(await middleware(new Request('https://exemple.cm/')), undefined);
    delete process.env.OTOPCY_SITE;
    assert.equal(await middleware(new Request('https://exemple.cm/')), undefined, 'not configured');
  } finally { globalThis.fetch = vrai; }
});

test('OtopcyVisites renders the counter script with the site id', () => {
  process.env.OTOPCY_SITE = SITE;
  const el = OtopcyVisites({});
  assert.equal(el.type, 'script');
  assert.equal(el.props.src, 'https://otopcy.com/mesure.js');
  assert.equal(el.props['data-site'], SITE);
  assert.equal(OtopcyVisites({ site: 'autre' }).props['data-site'], 'autre');
  delete process.env.OTOPCY_SITE;
  assert.equal(OtopcyVisites({}), null);
});

test('withOtopcy keeps the config and prepares the report only at build time', async () => {
  delete process.env.OTOPCY_RAPPORT;
  const dev = await withOtopcy({ reactStrictMode: true, transpilePackages: ['x'] })('phase-development-server');
  assert.equal(dev.reactStrictMode, true);
  assert.deepEqual(dev.transpilePackages, ['x', '@otopcy/connect']);
  assert.equal(dev.env, undefined);
  assert.equal(process.env.OTOPCY_RAPPORT, undefined);
  process.env.OTOPCY_RAPPORT = '{"deja":1}'; // a build worker inherits the report from the main build process
  const build = await withOtopcy(async () => ({ env: { A: '1' } }))('phase-production-build');
  assert.deepEqual(build.env, { A: '1', OTOPCY_RAPPORT: '{"deja":1}' });
  delete process.env.OTOPCY_RAPPORT;
});

test('preparerRapport reads the installed versions', () => {
  const d = mkdtempSync(join(tmpdir(), 'otopcy-'));
  writeFileSync(join(d, 'package.json'), '{"name":"essai","version":"1.0.0"}');
  mkdirSync(join(d, 'node_modules/next'), { recursive: true });
  writeFileSync(join(d, 'node_modules/next/package.json'), '{"name":"next","version":"16.1.0"}');
  const r = preparerRapport(d);
  assert.equal(r.next, '16.1.0'); assert.equal(r.react, '');
  assert.ok(r.build.id && !Number.isNaN(Date.parse(r.build.date)));
  assert.ok(Array.isArray(r.dependances.perimees) && Array.isArray(r.dependances.failles));
});

test('server errors: grouped by type, route and message, counted, then served in the signed report', async () => {
  const ctx = { routerKind: 'App Router', routePath: '/blog/[slug]', routeType: 'render' };
  const req = { path: '/blog/mon-article?email=a@b.c', method: 'GET', headers: {} };
  onRequestError(new TypeError("Cannot read properties of undefined (reading 'titre')"), req, ctx);
  onRequestError(new TypeError("Cannot read properties of undefined (reading 'titre')"), req, ctx);
  onRequestError(new TypeError("Cannot read properties of undefined (reading 'titre')"), req, ctx);
  onRequestError(new Error('Commande 4512 introuvable'), req, { ...ctx, routePath: '/api/commandes', routeType: 'route' });
  onRequestError(new Error('Commande 9001 introuvable'), req, { ...ctx, routePath: '/api/commandes', routeType: 'route' });
  onRequestError(Object.assign(new Error('NEXT_NOT_FOUND'), { digest: 'NEXT_NOT_FOUND' }), req, ctx); // notFound(): not a bug
  onRequestError(Object.assign(new Error('NEXT_REDIRECT'), { digest: 'NEXT_REDIRECT;replace;/;307;' }), req, ctx);
  onRequestError('a string was thrown', req, undefined);
  const { erreurs, depuis } = erreursServeur();
  assert.ok(!isNaN(Date.parse(depuis)));
  assert.equal(erreurs.length, 3);
  assert.deepEqual([erreurs[0].type, erreurs[0].route, erreurs[0].nombre], ['TypeError', '/blog/[slug]', 3]);
  assert.deepEqual([erreurs[1].route, erreurs[1].nombre, erreurs[1].message], ['/api/commandes', 2, 'Commande 4512 introuvable']);
  assert.equal(erreurs[2].message, 'a string was thrown');
  assert.ok(!JSON.stringify(erreurs).includes('a@b.c'), 'the visited address is never kept');
  for (let i = 0; i < 60; i++) onRequestError(new Error(`erreur différente ${'x'.repeat(i)}`), req, ctx);
  assert.equal(erreursServeur().erreurs.length, 50, 'at most 50 groups');
  process.env.OTOPCY_CLE_PUBLIQUE = CLE; process.env.OTOPCY_SITE = SITE;
  const t = String(Date.now());
  const j = await (await GET(new Request('https://exemple.cm/api/otopcy', { headers: { 'x-otopcy-temps': t, 'x-otopcy-signature': signer(t, SITE) } }))).json();
  assert.equal(j.erreurs.length, 50); assert.equal(j.erreurs_depuis, depuis);
});
