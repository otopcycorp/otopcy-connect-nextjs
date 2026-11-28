# Changelog

## 1.1.0 (2026-11-28)

- `@otopcy/connect/erreurs`: `onRequestError` for `instrumentation.ts` (Next.js 15 and later). Server errors are grouped by type, message and route pattern, counted, and added to the signed report (`erreurs`, `erreurs_depuis`). No request or visitor data is kept.

## 1.0.1 (2026-11-28)

- Otopcy banner, step-by-step guide (otopcy.com/otopcy-connect-nextjs), links and support contact in the README.
- Published with npm trusted publishing (no stored token): each version is staged by GitHub Actions, then approved by the account owner with two-factor authentication.
- No change to the code.

## 1.0.0 (2026-11-28)

First npm release. Replaces the files that were copied by hand into each project.

- `@otopcy/connect/route` and `@otopcy/connect/pages`: the signed `/api/otopcy` route, for the App Router and the Pages Router. Signature checked with Web Crypto, so it also runs on the Edge runtime.
- `@otopcy/connect/config`: `withOtopcy()` prepares the dependency report at each production build and inlines it. The `prebuild` script and the `.otopcy/` folder are no longer needed.
- `@otopcy/connect/middleware`: suspension page, as `middleware` (Next.js 13 to 15) or `proxy` (Next.js 16 and later), in French or English depending on the visitor's browser.
- `@otopcy/connect/visites`: `<OtopcyVisites />`, the cookieless visit counter.
