# Publier @otopcy/connect sur npm

État au 28 novembre 2026 : le paquet (version 1.0.0) est prêt. Ses 8 tests passent (`npm test`), et il a été essayé sur un vrai site Next.js 16.4.6 : route App Router, route Pages Router, route Edge et compteur de visites. Il n'est pas encore publié.

## Pourquoi un dépôt GitHub public à part

npm ne signe la provenance (le lien vérifiable entre le paquet et son code source) que pour un dépôt **public**. Le dépôt du site, `otopcycorp/Otopcy-website`, est privé. Le paquet se publie donc depuis un petit dépôt public, `otopcycorp/otopcy-connect-nextjs`, qui reçoit seulement le contenu de `connecteurs/nextjs/`. Le code reste écrit ici ; le dépôt public en est une copie. Il ne contient aucun secret : le code du paquet est de toute façon lisible par tous sur npm.

Le fichier `.github/workflows/publier.yml` de ce dossier devient, dans le dépôt public, le workflow qui publie sur npm à chaque étiquette de version (`v1.0.0`, `v1.0.1`...). Il vérifie que l'étiquette correspond à `package.json`, lance les tests, puis publie avec provenance.

## Ce que vous faites (une fois)

1. **Compte npm `otopcy`** (créé le 28 novembre 2026, adresse hello@otopcy.com), avec la double authentification. Son nom porte directement les paquets `@otopcy/...` : pas d'organisation. Sur npm, un compte et une organisation ne peuvent pas avoir le même nom. Pour travailler à plusieurs plus tard, npm propose de convertir le compte en organisation (Create New Organization, « Convert @otopcy into an org »).
2. **Dépôt GitHub public** `otopcycorp/otopcy-connect-nextjs` : créé le 28 novembre 2026 et rempli avec ce dossier.
3. **Envoyer le dossier** dans ce dépôt, depuis la racine du dépôt du site :
   ```bash
   git push https://github.com/otopcycorp/otopcy-connect-nextjs.git "$(git subtree split --prefix connecteurs/nextjs)":refs/heads/main
   ```
4. **Jeton npm pour la première publication** : sur npmjs.com, Access Tokens, Generate New Token, « Granular Access Token », droit « Read and write » sur les paquets du compte `otopcy`, durée courte. Dans le dépôt public : Settings, Secrets and variables, Actions, New repository secret, nom `NPM_TOKEN`. Vous seul saisissez ce jeton.
5. **Publier la version 1.0.0** : créer l'étiquette sur la copie envoyée.
   ```bash
   git push https://github.com/otopcycorp/otopcy-connect-nextjs.git "$(git subtree split --prefix connecteurs/nextjs)":refs/tags/v1.0.0
   ```
   Le workflow « Publier sur npm » se lance dans l'onglet Actions du dépôt public. Une fois vert, le paquet est sur https://www.npmjs.com/package/@otopcy/connect, avec la mention de provenance.
6. **Passer à la publication sans jeton** (recommandé) : sur la page du paquet, Settings, Trusted Publisher, GitHub Actions : dépôt `otopcycorp/otopcy-connect-nextjs`, workflow `publier.yml`, environnement `npm`. Puis supprimer le secret `NPM_TOKEN` du dépôt et le jeton sur npmjs.com. Les versions suivantes se publient alors sans aucun jeton stocké.

## Chaque nouvelle version

1. Modifier `src/`, compléter `test/`, puis monter la version à deux endroits : `package.json` et la constante `VERSION` de `src/signature.ts` (un test vérifie qu'elles sont égales). Ajouter une section au `CHANGELOG.md`.
2. `npm test` dans ce dossier.
3. Enregistrer dans le dépôt du site, puis envoyer la copie et l'étiquette (étapes 3 et 5 ci-dessus, avec le nouveau numéro).

## Compatibilité à surveiller

- Le protocole de signature est celui de `supabase/functions/pro-connecteur` (`tirerNext`) : signature Ed25519 de `<horodatage en ms>.<identifiant du site>`, en-têtes `x-otopcy-temps` et `x-otopcy-signature`. Toute modification d'un côté doit se faire des deux côtés.
- Le rapport est lu par `analyserNext` (`supabase/functions/pro-connecteur/analyse.ts`) : champs `next`, `react`, `node`, `connecteur`, `build`, `dependances.perimees`, `dependances.failles`.
- Les sites qui avaient copié l'ancienne route continuent de fonctionner : le protocole n'a pas changé.
