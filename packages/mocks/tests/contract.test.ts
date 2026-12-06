import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import { describe, expect, it } from 'vitest';
import { buildRoutes } from '../src';

const spec = parse(readFileSync(resolve(__dirname, '../../../docs/openapi-draft.yaml'), 'utf8')) as {
  paths: Record<string, Record<string, unknown>>;
};
const HTTP = ['get', 'post', 'put', 'patch', 'delete'];

const specOps = new Set<string>();
for (const [path, item] of Object.entries(spec.paths)) {
  for (const m of Object.keys(item))
    if (HTTP.includes(m)) specOps.add(`${m.toUpperCase()} ${path.replace(/\{(\w+)\}/g, ':$1')}`);
}
const mockOps = new Set(buildRoutes().map((r) => `${r.method} ${r.pattern}`));

describe('contrat : docs/openapi-draft.yaml ↔ faux backend', () => {
  it('le brouillon décrit au moins 45 opérations', () => {
    expect(specOps.size).toBeGreaterThanOrEqual(45);
  });

  it('chaque route du mock est décrite dans le brouillon OpenAPI', () => {
    const undocumented = [...mockOps].filter((o) => !specOps.has(o));
    expect(undocumented).toEqual([]);
  });

  it('chaque opération du brouillon est implémentée par le mock (hors webhooks, réservés au prestataire)', () => {
    const missing = [...specOps].filter((o) => !mockOps.has(o) && !o.includes('/payments/webhooks/'));
    expect(missing).toEqual([]);
  });
});
