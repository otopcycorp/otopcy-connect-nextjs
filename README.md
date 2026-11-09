# Otopcy Connect pour Next.js

Relie un site Next.js réalisé par Otopcy à l'espace client Otopcy+ Pro. Otopcy appelle la route `/api/otopcy` chaque heure, avec une requête signée. Le site renvoie :

- ses versions de Next.js, de React et de Node.js ;
- l'identifiant et la date de sa compilation ;
- ses dépendances périmées et leurs failles connues.

Sans signature valide d'Otopcy, la route répond 404.

## Installation (équipe Otopcy)

1. Copier `app/api/otopcy/route.ts` dans le projet.
   - Avec un dossier `src/`, le placer dans `src/app/api/otopcy/route.ts`.
   - Corriger alors le chemin de l'import du rapport : `../../../../.otopcy/rapport.json`.
2. Copier `scripts/otopcy-rapport.mjs`, puis ajouter dans `package.json` :
   ```json
   "scripts": { "prebuild": "node scripts/otopcy-rapport.mjs" }
   ```
3. Dans `tsconfig.json`, vérifier que `"resolveJsonModule": true` est présent. C'est le réglage par défaut de Next.js.
4. Ajouter `.otopcy/` au `.gitignore`.
5. Chez l'hébergeur, créer deux variables d'environnement, affichées dans Otopcy Pilote, Otopcy+ Pro, Comptes Pro. Aucune n'est secrète.
   - `OTOPCY_CLE_PUBLIQUE` : la clé publique d'Otopcy.
   - `OTOPCY_SITE` : l'identifiant du site chez Otopcy. La signature d'Otopcy porte cet identifiant : une requête signée pour un autre site est refusée.
6. Copier `middleware.ts` à la racine du projet, ou dans `src/`. C'est lui qui applique une suspension décidée dans Pilote. Si le projet a déjà un middleware, y ajouter l'appel à `suspendu()`.
7. Déployer, puis dans Pilote, sur la ligne du site, cliquer sur « Activer le connecteur Next.js » puis « Relever maintenant ».

## Ce qui n'est pas fait à distance

Un site compilé ne se met pas à jour en place. Le client demande la mise à jour depuis son espace, avec une demande d'amélioration. L'équipe met à jour les dépendances, teste, puis déploie.
