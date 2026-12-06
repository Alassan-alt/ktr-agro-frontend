# backend/ — emplacement du service FastAPI

Ce dossier est un **placeholder**. Le backend (FastAPI) est développé par ailleurs ; il peut être
copié ici ou rester dans son propre dépôt. Le front ne dépend que du **contrat HTTP** ci-dessous.

## Ce que le front attend

| Sujet                | Attente                                                                                                                                            |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| Base de l'API        | `/api/v1` (REST, JSON, UTF-8)                                                                                                                      |
| Documentation        | OpenAPI généré par FastAPI : `GET /openapi.json` (et `/docs`)                                                                                      |
| Brouillon de contrat | [`../docs/openapi-draft.yaml`](../docs/openapi-draft.yaml) (48 chemins, à confronter à l'OpenAPI réel)                                             |
| Enveloppe            | `{ "code": "OK", "message": "…", "data": …, "pagination": {page,pageSize,total,totalPages}, "errors": [{field,code,message}] }`                    |
| Auth                 | `Authorization: Bearer <access_token>` ; renouvellement via `POST /auth/refresh` (le client rejoue la requête une fois)                            |
| Idempotence          | en-tête `Idempotency-Key` (UUID) sur `POST /orders` et `POST /payments/initiate` ; rejouer la même clé doit renvoyer la même réponse               |
| Webhooks de paiement | `POST /payments/webhooks/{provider}` : appelé **uniquement par le prestataire** (signature vérifiée côté serveur). Le front ne les appelle jamais. |
| Règles métier        | **toutes côté serveur** : kit = riz **et** huile, prix, stock, statuts, rôles. Le front pré-valide pour l'UX mais ne décide de rien.               |
| Statuts              | commande, paiement et livraison sont des statuts **indépendants**                                                                                  |

## CORS (développement)

Autoriser ces origines, avec `Authorization`, `Content-Type`, `Idempotency-Key` en en-têtes autorisés :

- `http://localhost:3000` — site web (`apps/web`)
- `http://localhost:3001` — back-office (`apps/admin`)
- `http://localhost:8081` et `http://localhost:19006` — Expo (web) ; sur téléphone physique, les requêtes natives ne sont pas soumises au CORS
- les domaines de production, à définir

Alternative sans CORS en local : les apps Vite (web, admin) proxifient `/api/v1/*` vers `BACKEND_URL` (`server.proxy` dans `vite.config.ts`).

## Brancher le front sur le vrai backend

1. Lancer FastAPI sur `http://localhost:8000`.
2. Dans `apps/web/.env.local` et `apps/admin/.env.local` : `VITE_USE_MOCKS=false`, `BACKEND_URL=http://localhost:8000`.
3. Mobile (`apps/mobile/.env`) : `EXPO_PUBLIC_USE_MOCKS=false`, `EXPO_PUBLIC_API_URL=http://<IP-de-la-machine>:8000/api/v1`.
4. Régénérer les types : `OPENAPI_URL=http://localhost:8000/openapi.json npm run api:types`, puis `npm run typecheck`.

Voir aussi [`../docs/points-a-valider.md`](../docs/points-a-valider.md).
