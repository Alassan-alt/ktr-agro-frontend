# KTR AGRO — front (monorepo) v0.2 (React + Vite)

Boutique en ligne de produits agricoles et de kits (riz, huile, …) pour la Côte d'Ivoire : interface en
français, prix en **FCFA (XOF)**, paiement **Mobile Money**. Ce dépôt contient **uniquement le front** ;
le backend (FastAPI, REST `/api/v1`, OpenAPI) est réalisé séparément. Tant qu'il n'est pas prêt,
tout fonctionne avec un **faux backend en mémoire** (mocks).

> Tooling repris du monorepo Lumo : TypeScript strict, ESLint, Prettier, EditorConfig, CI GitHub Actions front uniquement.

## Structure

```
apps/
  web/      Boutique (React 19 + Vite + React Router, Tailwind)  → http://localhost:3000
  admin/    Back-office (React 19 + Vite + React Router) : rôles, listes de gestion → http://localhost:3001
  mobile/   Application Expo (expo-router, 5 onglets)
packages/
  shared/   Types + schémas Zod, client API (/api/v1), règles pures (kit, panier, prix),
            matrice des rôles, génération des types OpenAPI
  app-core/ Logique partagée web/mobile : session, panier (anonyme → fusionné au login), hooks React Query
  mocks/    Faux backend en mémoire (+ serveur HTTP optionnel)
docs/
  openapi-draft.yaml     Brouillon de contrat OpenAPI 3.1
  points-a-valider.md    Décisions ouvertes avec le backend / le métier
backend/    Placeholder (attentes du front : voir backend/README.md)
```

Les paquets `@ktr/*` sont consommés **en TypeScript source** (pas d'étape de build intermédiaire).

## Prérequis

- Node.js ≥ 20 (22 recommandé, comme la CI) et npm ≥ 10
- Pour le mobile : application **Expo Go** sur un téléphone, ou un émulateur Android/iOS

## Démarrage

```bash
npm install
npm run dev:web      # boutique       → http://localhost:3000 (Vite, rechargement à chaud)
npm run dev:admin    # back-office    → http://localhost:3001
npm run dev:mobile   # Expo (QR code)
```

Comptes de démonstration (mocks) :

| Rôle                                                     | Identifiant                                                                              | Mot de passe |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------ |
| Client                                                   | `awa@example.ci`                                                                         | `demo1234`   |
| Admin                                                    | `admin@ktr-agro.test`                                                                    | `admin1234`  |
| Catalogue, stock, commandes, finance, livraison, support | `catalogue@`, `stock@`, `commandes@`, `finance@`, `livreur@`, `support@` `ktr-agro.test` | `admin1234`  |

Démos de paiement : numéro payeur se terminant par `99` → échec ; `98` → reste « en vérification » ;
sinon confirmé au 3ᵉ sondage. Code SMS démo : `123456`.

## Commandes

| Commande                                | Rôle                                                                                                                                            |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run check`                         | tout enchaîner : lint, typecheck, tests, builds web/admin, export mobile                                                                        |
| `npm run lint` / `npm run format`       | ESLint / Prettier                                                                                                                               |
| `npm run typecheck`                     | `tsc --noEmit` dans chaque workspace                                                                                                            |
| `npm test`                              | tests Vitest (règles kit, fusion de panier, client API, mocks, contrat OpenAPI, routes web/admin avec Testing Library)                          |
| `npm run build`                         | `vite build` web + admin (sortie dans `apps/<app>/dist`)                                                                                        |
| `npm run preview:web` / `preview:admin` | sert le build de production en local (3000 / 3001) pour vérifier le fallback SPA ; lancer `npm run build` avant                                 |
| `npm run build:mobile`                  | `expo export` Android + iOS                                                                                                                     |
| `npm run mock:server`                   | faux backend HTTP sur `http://localhost:4010/api/v1`                                                                                            |
| `npm run api:types`                     | régénère `packages/shared/src/api/generated/schema.d.ts` depuis `docs/openapi-draft.yaml` (ou `OPENAPI_URL=http://localhost:8000/openapi.json`) |

## Mocks ou vraie API

Variables (voir `.env.example`, à copier en `apps/<app>/.env.local` ; `apps/mobile/.env` pour Expo) :

| Variable                                    | Rôle                                                                                                      |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `VITE_USE_MOCKS` / `EXPO_PUBLIC_USE_MOCKS`  | `true` (défaut) = faux backend ; `false` = API réelle                                                     |
| `VITE_API_BASE_URL` / `EXPO_PUBLIC_API_URL` | base de l'API (`/api/v1` côté web/admin, URL complète côté mobile)                                        |
| `BACKEND_URL`                               | cible du proxy Vite (dev et preview) vers FastAPI (`http://localhost:8000`), jamais exposée au navigateur |

Les variables `VITE_*` sont figées au moment du `vite build` (elles ne se changent pas après coup sur le serveur).

Passage au réel : `*_USE_MOCKS=false`, lancer FastAPI, puis `npm run api:types` et `npm run typecheck`.
Le test `packages/mocks/tests/contract.test.ts` vérifie que les routes du mock et le brouillon OpenAPI restent alignés.

## Déploiement du site et du back-office (SPA)

`web` et `admin` sont des **applications monopages** : `npm run build` produit `apps/<app>/dist` (fichiers statiques).
Le serveur doit renvoyer `index.html` pour toute URL inconnue (`/catalogue`, `/compte/commandes`…), sinon un
rafraîchissement ou un lien direct donne une 404. C'est déjà prévu :

- **Vercel** : `apps/<app>/vercel.json` (réécriture `/(.*)` → `/index.html`) ; choisir `apps/web` ou `apps/admin` comme dossier racine.
- **Netlify / Cloudflare Pages** : `apps/<app>/public/_redirects` (`/*  /index.html  200`), copié dans `dist`.
- **Nginx** : `location / { try_files $uri /index.html; }`.
- **API** : en production, le navigateur appelle `VITE_API_BASE_URL` ; prévoir un reverse proxy `/api/v1` → FastAPI
  (même origine) ou configurer le CORS côté FastAPI avec une URL absolue.

Limite à connaître : sans rendu serveur, le référencement Google de la boutique (SEO) est un peu moins bon qu'avec Next.js.
Les titres d'onglet sont gérés par page (hook `useDocumentTitle`).

## Règles importantes côté front

- **Toutes les règles métier sont côté serveur** (prix, stock, statuts, droits). Le front pré-valide pour l'UX.
- **Kit sur mesure** : doit contenir du riz **et** de l'huile ; le front appelle `/kits/validate` puis `/kits/price-preview` avant l'ajout au panier.
- **Panier anonyme** conservé localement puis fusionné après connexion (`planCartMerge`, stratégie à valider).
- Le client API ajoute un `Idempotency-Key` sur `POST /orders` et `POST /payments/initiate`, et **n'expose aucun webhook** de paiement.
- Le masquage d'interface par rôle dans l'admin n'est **pas** une sécurité : le serveur doit répondre 403.

## À convenir avec le backend

Voir [`docs/points-a-valider.md`](docs/points-a-valider.md). En priorité : mode de connexion (mot de passe/OTP), gestion
des jetons, prestataire de paiement et statuts, enveloppe d'erreurs, règle de fusion du panier, barème de livraison,
matrice des rôles. Ensuite : comparer `docs/openapi-draft.yaml` avec le `/openapi.json` réel de FastAPI.

## Ce qui est volontairement simplifié (v0.1)

- Pas de backend réel ; aucune image produit (pictogrammes) ; textes légaux/FAQ/À propos = placeholders.
- Back-office : listes et actions minimales (pas d'éditeur de composition de kit, d'historique de stock, d'attribution de livreur, de rapprochement de paiements, d'audit).
- Pièces jointes des réclamations, notifications push, formulaire de contact : non reliés.
- Mobile : composants React Native simples, sans icônes ni assets.
- Aucun test de bout en bout navigateur ; couverture = tests unitaires, tests de fumée des routes (Testing Library) + builds.

## Prochaines étapes

1. Valider les points ouverts et figer le contrat OpenAPI avec le backend.
2. Brancher la vraie API, régénérer les types, retirer les écarts.
3. Intégrer le prestataire Mobile Money (écran d'attente/résultat prêt côté front).
4. Identité visuelle, images, textes légaux, SEO (balises par page, prérendu éventuel).
5. Compléter le back-office, puis tests E2E (Playwright) et déploiement.
