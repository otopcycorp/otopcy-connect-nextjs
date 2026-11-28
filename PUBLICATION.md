# Publier @otopcy/connect sur npm

État au 28 novembre 2026 : la version 1.0.1 est en ligne sur npm, avec provenance, publiée sans jeton (publieur de confiance validé, jeton provisoire et secret `NPM_TOKEN` supprimés). La version `0.0.0-stage` de la liste est un emplacement créé par npm pour la publication préparée, pas une version du paquet. Les 8 tests passent (`npm test`), et le paquet a été essayé sur un vrai site Next.js 16.4.6 : route App Router, route Pages Router, route Edge et compteur de visites.

Version 1.1.0 (28 novembre 2026, fin d'après-midi) : erreurs du serveur regroupées (`@otopcy/connect/erreurs`, avec `instrumentation.ts`), 9 tests. Copie et étiquette `v1.1.0` envoyées au dépôt public : le workflow la prépare sur npm, elle attend votre approbation sur npmjs.com (Staged Packages).

## Pourquoi un dépôt GitHub public à part

npm ne signe la provenance (le lien vérifiable entre le paquet et son code source) que pour un dépôt **public**. Le dépôt du site, `otopcycorp/Otopcy-website`, est privé. Le paquet se publie donc depuis un petit dépôt public, `otopcycorp/otopcy-connect-nextjs`, qui reçoit seulement le contenu de `connecteurs/nextjs/`. Le code reste écrit ici ; le dépôt public en est une copie. Il ne contient aucun secret : le code du paquet est de toute façon lisible par tous sur npm.

Le fichier `.github/workflows/publier.yml` de ce dossier devient, dans le dépôt public, le workflow qui prépare la publication sur npm à chaque étiquette de version (`v1.0.0`, `v1.0.1`...). Il vérifie que l'étiquette correspond à `package.json`, lance les tests, puis prépare la version sur npm avec provenance ; vous la validez ensuite sur npm.

## Ce que vous faites (une fois)

1. **Compte npm `otopcy`** (créé le 28 novembre 2026, adresse hello@otopcy.com), avec la double authentification. Son nom porte directement les paquets `@otopcy/...` : pas d'organisation. Sur npm, un compte et une organisation ne peuvent pas avoir le même nom. Pour travailler à plusieurs plus tard, npm propose de convertir le compte en organisation (Create New Organization, « Convert @otopcy into an org »).
2. **Dépôt GitHub public** `otopcycorp/otopcy-connect-nextjs` : créé le 28 novembre 2026 et rempli avec ce dossier.
3. **Envoyer le dossier** dans ce dépôt, depuis la racine du dépôt du site :
   ```bash
   git push https://github.com/otopcycorp/otopcy-connect-nextjs.git "$(git subtree split --prefix connecteurs/nextjs)":refs/heads/main
   ```
4. **Première publication (1.0.0, 28 novembre 2026)** : faite avec un jeton npm provisoire (secret `NPM_TOKEN` du dépôt public), puis l'étiquette `v1.0.0`. Le paquet est sur https://www.npmjs.com/package/@otopcy/connect, avec la mention de provenance.
5. **Publication sans jeton** : sur la page du paquet, Settings, Trusted Publisher, GitHub Actions : dépôt `otopcycorp/otopcy-connect-nextjs`, workflow `publier.yml`, environnement `npm`, sans cocher « Allow npm publish ». GitHub ne fait donc que préparer chaque version (`npm stage publish`) ; elle n'est en ligne qu'après votre validation sur npm. Ensuite, supprimer le secret `NPM_TOKEN` du dépôt et le jeton sur npmjs.com (Access Tokens).

## Chaque nouvelle version

1. Modifier `src/`, compléter `test/`, puis monter la version à deux endroits : `package.json` et la constante `VERSION` de `src/signature.ts` (un test vérifie qu'elles sont égales). Ajouter une section au `CHANGELOG.md`.
2. `npm test` dans ce dossier.
3. Enregistrer dans le dépôt du site, puis envoyer la copie et l'étiquette (étape 3 ci-dessus, puis la même commande avec `refs/tags/v<numéro>` au lieu de `refs/heads/main`).
4. Le workflow « Préparer sur npm » lance les tests et prépare la version. Sur npmjs.com, Staged Packages (ou `npm stage approve <identifiant>`), vérifier puis approuver la version avec la double authentification : elle est alors en ligne.

## Bannière du README

`assets/banner.png` (1544 × 500) se refait depuis `assets/source.html`, à la racine de ce dossier :
```bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --hide-scrollbars --allow-file-access-from-files --force-device-scale-factor=1 --window-size=1544,500 --screenshot="$PWD/assets/banner.png" "file://$PWD/assets/source.html"
```
Le README l'affiche depuis le dépôt public (adresse `raw.githubusercontent.com`), pour npm comme pour GitHub. La page d'explication du site est `site/otopcy-connect-nextjs.html` (otopcy.com/otopcy-connect-nextjs).

## Compatibilité à surveiller

- Le protocole de signature est celui de `supabase/functions/pro-connecteur` (`tirerNext`) : signature Ed25519 de `<horodatage en ms>.<identifiant du site>`, en-têtes `x-otopcy-temps` et `x-otopcy-signature`. Toute modification d'un côté doit se faire des deux côtés.
- Le rapport est lu par `analyserNext` (`supabase/functions/pro-connecteur/analyse.ts`) : champs `next`, `react`, `node`, `connecteur`, `build`, `dependances.perimees`, `dependances.failles`, `erreurs` et `erreurs_depuis` (1.1.0).
- Les sites qui avaient copié l'ancienne route continuent de fonctionner : le protocole n'a pas changé.
