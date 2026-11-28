<p align="center"><a href="https://otopcy.com/otopcy-connect-nextjs"><img src="https://raw.githubusercontent.com/otopcycorp/otopcy-connect-nextjs/main/assets/banner.png" alt="Otopcy Connect for Next.js" width="100%"></a></p>

# @otopcy/connect

Le paquet officiel d'Otopcy pour Next.js. Il relie votre site à [Otopcy+ Pro](https://otopcy.com/fr/otopcy-plus-pro), le service gratuit de suivi de sites d'Otopcy. Guide pas à pas : [otopcy.com/fr/otopcy-connect-nextjs](https://otopcy.com/fr/otopcy-connect-nextjs). English version: [README.md](README.md).

Une fois installé, Otopcy relève chaque heure, avec une requête qu'il signe :

- les versions de Next.js, de React et de Node.js ;
- l'identifiant et la date de la compilation en ligne ;
- les dépendances périmées (`npm outdated`) et leurs failles connues (`npm audit`), calculées à la compilation ;
- les erreurs du serveur, regroupées et comptées (dès la version 1.1.0, avec `instrumentation.ts`).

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

## Erreurs du serveur (Next.js 15 et plus)

Ajoutez une ligne de plus, dans `instrumentation.ts` à la racine du projet (ou dans `src/`) :

```ts
// instrumentation.ts
export { onRequestError } from '@otopcy/connect/erreurs';
```

Chaque erreur levée pendant l'affichage d'une page, dans une route, une action serveur ou le middleware est regroupée par type, message et modèle de route (`/blog/[slug]`), puis comptée. Otopcy les affiche dans « Voir le détail » du site. Le projet a déjà un `instrumentation.ts` ? Appelez `onRequestError(err, request, context)` depuis le vôtre.

Les compteurs vivent dans la mémoire du serveur, depuis son dernier démarrage (50 groupes au plus). Chez un hébergeur sans serveur fixe, chaque instance garde les siens : Otopcy montre ceux de l'instance qui répond.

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
- Le rapport ne contient aucune donnée personnelle : noms de paquets, versions, titres de failles et, pour les erreurs du serveur, leur type, leur message et le modèle de route, jamais l'adresse visitée ni la requête.
- Le compteur de visites (`https://otopcy.com/mesure.js`) ne pose aucun cookie, n'utilise aucun stockage du navigateur et ne garde aucune adresse IP.
- L'état de suspension est relu au plus toutes les 2 minutes. Si Otopcy ne répond pas, le site reste en ligne. Les visiteurs ne voient jamais le motif d'une suspension.

## Mise à jour d'un site

Un site compilé ne se met pas à jour en place. Si le dépôt GitHub du site est relié à Otopcy (application Otopcy Connect), le client clique « Proposer la mise à jour » sur une dépendance : Otopcy ouvre une demande de fusion, l'hébergeur publie un aperçu, le client le teste puis valide. Sinon, il la demande à l'équipe avec une demande d'amélioration.

## Liens et support

- **Votre espace Otopcy+ Pro** : [otopcy.com/fr/compte](https://otopcy.com/fr/compte#pro). Ajoutez votre site, puis cliquez sur « Installer sur mon site Next.js » pour voir vos deux valeurs.
- **Guide pas à pas** : [otopcy.com/fr/otopcy-connect-nextjs](https://otopcy.com/fr/otopcy-connect-nextjs)
- **Support** : [hello@otopcy.com](mailto:hello@otopcy.com). L'équipe peut aussi installer le paquet pour vous, et active le relevé de votre site une fois déployé.
- **Code source et signalements** : [github.com/otopcycorp/otopcy-connect-nextjs](https://github.com/otopcycorp/otopcy-connect-nextjs)

## Licence

MIT, voir [LICENSE](LICENSE).
