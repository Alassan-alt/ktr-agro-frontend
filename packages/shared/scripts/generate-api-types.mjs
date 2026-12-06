#!/usr/bin/env node
/**
 * Régénère les types TypeScript depuis l'OpenAPI.
 *
 *   npm run api:types                                  → depuis docs/openapi-draft.yaml (brouillon local)
 *   OPENAPI_URL=http://localhost:8000/openapi.json npm run api:types   → depuis FastAPI quand il est disponible
 *
 * Sortie : packages/shared/src/api/generated/schema.d.ts (non édité à la main).
 * Les schémas Zod de src/schemas.ts restent la validation d'exécution ; à terme, comparer les deux
 * (le test de contrat de la CI peut échouer si FastAPI et le front divergent).
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const source = process.env.OPENAPI_URL ?? resolve(here, '../../../docs/openapi-draft.yaml');
const out = resolve(here, '../src/api/generated/schema.d.ts');
mkdirSync(dirname(out), { recursive: true });

console.log(`OpenAPI : ${source}\nSortie  : ${out}`);
const bin = resolve(here, '../../../node_modules/.bin/openapi-typescript');
const r = spawnSync(bin, [source, '-o', out], { stdio: 'inherit' });
if (r.status !== 0) {
  console.error(
    "Échec de la génération. Si l'URL est injoignable, démarrez FastAPI ou utilisez le brouillon.",
  );
  process.exit(r.status ?? 1);
}
