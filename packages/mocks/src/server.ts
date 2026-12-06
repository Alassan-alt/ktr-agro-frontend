/**
 * Serveur HTTP de mock : expose le faux backend sur http://localhost:4010/api/v1.
 * Utile pour tester le vrai chemin réseau (CORS, proxy Next, app mobile sur téléphone).
 */
import { createServer } from 'node:http';
import { createMockFetch } from './index';

const port = Number(process.env['MOCK_SERVER_PORT'] ?? 4010);
const mock = createMockFetch({ latencyMs: 150 });

const cors = {
  'Access-Control-Allow-Origin': process.env['MOCK_CORS_ORIGIN'] ?? '*',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Idempotency-Key',
  'Access-Control-Allow-Methods': 'GET,POST,PATCH,PUT,DELETE,OPTIONS',
};

createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, cors).end();
    return;
  }
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers[k] = v;
  const body = chunks.length ? Buffer.concat(chunks).toString('utf8') : undefined;
  const r = await mock(`http://localhost:${port}${req.url ?? '/'}`, {
    method: req.method ?? 'GET',
    headers,
    ...(body ? { body } : {}),
  });
  res.writeHead(r.status, { ...cors, 'Content-Type': 'application/json; charset=utf-8' });
  res.end(await r.text());
}).listen(port, () => {
  console.log(`Mock KTR AGRO prêt sur http://localhost:${port}/api/v1  (ex. GET /products)`);
  console.log('Compte client : awa@example.ci / demo1234  —  Admin : admin@ktr-agro.test / admin1234');
});
