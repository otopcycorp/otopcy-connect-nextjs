<p align="center"><a href="https://otopcy.com/otopcy-connect-nextjs"><img src="https://raw.githubusercontent.com/otopcycorp/otopcy-connect-nextjs/main/assets/banner.png" alt="Otopcy Connect for Next.js" width="100%"></a></p>

# @otopcy/connect

Le paquet officiel d'Otopcy pour Next.js. Il relie votre site à [Otopcy+ Pro](https://otopcy.com/fr/otopcy-plus-pro), le service gratuit de suivi de sites d'Otopcy. Guide pas à pas : [otopcy.com/fr/otopcy-connect-nextjs](https://otopcy.com/fr/otopcy-connect-nextjs). English version: [README.md](README.md).

Une fois installé, Otopcy relève chaque heure, avec une requête qu'il signe :

- les versions de Next.js, de React et de Node.js ;
- l'identifiant et la date de la compilation en ligne ;
- les dépendances périmées (`npm outdated`) et leurs failles connues (`npm audit`), calculées à la compilation.

Le paquet ajoute aussi un compteur de visites sans cookie, et permet à Otopcy d'afficher une page neutre « temporairement indisponible » quand un site est suspendu.

Fonctionne avec l'App Router et le Pages Router, sur Node.js et sur l'environnement Edge, à partir de Next.js 13.4.

## Installation en 3 étapes

**1. Installer le paquet et créer deux variables d'environnement** chez l'hébergeur (Vercel, Netlify, votre serveur...). Leurs valeurs sont affichées dans votre compte Otopcy. Aucune n'est secrète. Les deux doivent être disponibles à la compilation et à l'exécution (c'est le réglage par défaut chez Vercel et Netlify).

```bash
npm install @otopcy/connect
```

```
OTOPCY_CLE_PUBLIQUE=<la clé publique d'Otopcy>
OTOPCY_SITE=<l'identifiant de votre site chez Otopcy>
```

**2. Envelopper la configuration Next.js**, pour que le rapport soit préparé à chaque compilation :

```js
// next.config.mjs
import { withOtopcy } from '@otopcy/connect/config';

export default withOtopcy({
  // votre configuration actuelle
});
```

**3. Ajouter la route, le middleware et le compteur**, une ligne chacun :

```ts
// app/api/otopcy/route.ts (App Router)
export { GET } from '@otopcy/connect/route';

// ou pages/api/otopcy.ts (Pages Router)
export { default } from '@otopcy/connect/pages';
```

```ts
// proxy.ts (Next.js 16 et suivants)
export { proxy } from '@otopcy/connect/middleware';
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };

// ou middleware.ts (Next.js 13 à 15)
export { middleware } from '@otopcy/connect/middleware';
export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] };
```

```tsx
// app/layout.tsx (ou pages/_document.tsx), dans <body>
import { OtopcyVisites } from '@otopcy/connect/visites';

<OtopcyVisites />
```

Avec un dossier `src/`, ces fichiers vont dans `src/`, comme d'habitude. Déployer : l'équipe Otopcy active ensuite le connecteur de votre site.

## Le projet a déjà un middleware ?

Appeler `suspendu()` au début du vôtre :

```ts
import { suspendu, pageIndisponible } from '@otopcy/connect/middleware';

export async function middleware(req) {
  if (!req.nextUrl.pathname.startsWith('/api/otopcy') && await suspendu()) return pageIndisponible(req.headers.get('accept-language') || '');
  // votre middleware
}
```

## Sécurité

- `/api/otopcy` répond `404` à toute requête sans signature Ed25519 valide d'Otopcy, faite il y a moins de 5 minutes. La signature porte l'identifiant du site : une requête signée pour un autre site est refusée.
- Le paquet ne contient aucun secret. La clé publique sert seulement à vérifier les signatures.
- Le rapport ne contient aucune donnée personnelle : noms de paquets, versions et titres de failles.
- Le compteur de visites (`https://otopcy.com/mesure.js`) ne pose aucun cookie, n'utilise aucun stockage du navigateur et ne garde aucune adresse IP.
- L'état de suspension est relu au plus toutes les 2 minutes. Si Otopcy ne répond pas, le site reste en ligne. Les visiteurs ne voient jamais le motif d'une suspension.

## Mise à jour d'un site

Un site compilé ne se met pas à jour en place. Le client demande la mise à jour depuis son espace, avec une demande d'amélioration. L'équipe met à jour les dépendances, teste, puis déploie.

## Liens et support

- **Votre espace Otopcy+ Pro** : [otopcy.com/fr/compte](https://otopcy.com/fr/compte#pro). Ajoutez votre site, puis cliquez sur « Installer sur mon site Next.js » pour voir vos deux valeurs.
- **Guide pas à pas** : [otopcy.com/fr/otopcy-connect-nextjs](https://otopcy.com/fr/otopcy-connect-nextjs)
- **Support** : [hello@otopcy.com](mailto:hello@otopcy.com). L'équipe peut aussi installer le paquet pour vous, et active le relevé de votre site une fois déployé.
- **Code source et signalements** : [github.com/otopcycorp/otopcy-connect-nextjs](https://github.com/otopcycorp/otopcy-connect-nextjs)

## Licence

MIT, voir [LICENSE](LICENSE).
