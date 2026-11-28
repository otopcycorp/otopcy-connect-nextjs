// Otopcy visit counter: no cookie, no browser storage, no personal data (https://otopcy.com/mesure.js).
// Render <OtopcyVisites /> once, in app/layout.tsx (App Router) or pages/_document.tsx (Pages Router).
// It is rendered on the server, where OTOPCY_SITE is read; pass `site` to set the id yourself.
import { createElement, type ReactElement } from 'react';

export function OtopcyVisites({ site = process.env.OTOPCY_SITE }: { site?: string }): ReactElement | null {
  if (!site) return null;
  return createElement('script', { defer: true, src: 'https://otopcy.com/mesure.js', 'data-site': site });
}
