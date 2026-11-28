# Changelog

## 1.0.0 (2026-11-28)

First npm release. Replaces the files that were copied by hand into each project.

- `@otopcy/connect/route` and `@otopcy/connect/pages`: the signed `/api/otopcy` route, for the App Router and the Pages Router. Signature checked with Web Crypto, so it also runs on the Edge runtime.
- `@otopcy/connect/config`: `withOtopcy()` prepares the dependency report at each production build and inlines it. The `prebuild` script and the `.otopcy/` folder are no longer needed.
- `@otopcy/connect/middleware`: suspension page, as `middleware` (Next.js 13 to 15) or `proxy` (Next.js 16 and later), in French or English depending on the visitor's browser.
- `@otopcy/connect/visites`: `<OtopcyVisites />`, the cookieless visit counter.
