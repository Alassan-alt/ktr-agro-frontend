/** Génère une clé d'idempotence (UUID v4). Utilise crypto.randomUUID quand disponible. */
export function newIdempotencyKey(): string {
  const c = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto;
  if (c?.randomUUID) return c.randomUUID();
  // Repli (anciens runtimes RN) : suffisant comme clé de déduplication, pas pour de la cryptographie.
  const hex = (n: number) =>
    Array.from({ length: n }, () => Math.floor(Math.random() * 16).toString(16)).join('');
  return `${hex(8)}-${hex(4)}-4${hex(3)}-a${hex(3)}-${hex(12)}`;
}

/** Requêtes pour lesquelles le client ajoute automatiquement l'en-tête Idempotency-Key. */
export function needsIdempotencyKey(method: string, path: string): boolean {
  if (method.toUpperCase() !== 'POST') return false;
  return path === '/orders' || path === '/payments/initiate';
}
