# @otopcy/connect

Connects a Next.js website to [Otopcy+ Pro](https://otopcy.com/otopcy-plus-pro), the website care service by Otopcy. Version française : [README.fr.md](README.fr.md).

Once installed, Otopcy reads every hour, through a request it signs:

- the versions of Next.js, React and Node.js;
- the id and date of the current build;
- outdated dependencies (`npm outdated`) and known vulnerabilities (`npm audit`), computed at build time.

It also adds a cookieless visit counter and lets Otopcy put up a neutral "temporarily unavailable" page when a site is suspended.

Works with the App Router and the Pages Router, on Node.js and on the Edge runtime, from Next.js 13.4.

## Install in 3 steps

**1. Install the package and set two environment variables** at your host (Vercel, Netlify, your server...). Their values are shown in your Otopcy account. Neither is a secret. Both must be available at build time and at run time (the default on Vercel and Netlify).

```bash
npm install @otopcy/connect
```

```
OTOPCY_CLE_PUBLIQUE=<Otopcy's public key>
OTOPCY_SITE=<your site id at Otopcy>
```

**2. Wrap your Next.js config**, so the report is prepared at each build:

```js
// next.config.mjs
import { withOtopcy } from '@otopcy/connect/config';

export default withOtopcy({
  // your existing config
});
```

**3. Add the route, the middleware and the counter**, one line each:

```ts
// app/api/otopcy/route.ts (App Router)
export { GET } from '@otopcy/connect/route';

// or pages/api/otopcy.ts (Pages Router)
export { default } from '@otopcy/connect/pages';
```

```ts
// proxy.ts (Next.js 16 and later)
export { proxy } from '@otopcy/connect/middleware';
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };

// or middleware.ts (Next.js 13 to 15)
export { middleware } from '@otopcy/connect/middleware';
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
```

```tsx
// app/layout.tsx (or pages/_document.tsx), inside <body>
import { OtopcyVisites } from '@otopcy/connect/visites';

<OtopcyVisites />
```

With a `src/` folder, these files go in `src/` as usual. Deploy: Otopcy's team then turns the connector on for your site.

## Already have a middleware?

Call `suspendu()` at the start of yours:

```ts
import { suspendu, pageIndisponible } from '@otopcy/connect/middleware';

export async function middleware(req) {
  if (!req.nextUrl.pathname.startsWith('/api/otopcy') && await suspendu()) return pageIndisponible(req.headers.get('accept-language') || '');
  // your middleware
}
```

## Security

- `/api/otopcy` answers `404` to any request without a valid Ed25519 signature from Otopcy, made less than 5 minutes ago. The signature carries the site id: a request signed for another site is refused.
- The package holds no secret. The public key only verifies signatures.
- The report holds no personal data: package names, versions and vulnerability titles.
- The visit counter (`https://otopcy.com/mesure.js`) sets no cookie, uses no browser storage and keeps no IP address.
- The suspension status is read at most every 2 minutes. If Otopcy does not answer, the site stays online. Visitors never see the reason for a suspension.

## License

MIT, see [LICENSE](LICENSE).
