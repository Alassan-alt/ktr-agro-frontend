import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { loadEnv } from 'vite';
import { defineConfig } from 'vitest/config';

const PORT = 3000;

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const useMocks = (env['VITE_USE_MOCKS'] ?? 'true') === 'true';
  const backend = env['BACKEND_URL'] ?? 'http://localhost:8000';
  // API réelle : le navigateur appelle /api/v1 (même origine) et Vite relaie vers FastAPI → pas de CORS en dev.
  // (Équivalent des rewrites Next supprimés. En production, c'est le reverse proxy / l'hébergeur qui le fait.)
  const proxy = useMocks ? undefined : { '/api/v1': { target: backend, changeOrigin: true } };

  return {
    plugins: [react(), tailwindcss()],
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    server: { port: PORT, strictPort: true, ...(proxy ? { proxy } : {}) },
    preview: { port: PORT, strictPort: true, ...(proxy ? { proxy } : {}) },
    test: {
      environment: 'jsdom',
      setupFiles: ['./tests/setup.ts'],
      include: ['tests/**/*.test.{ts,tsx}'],
      css: false,
    },
  };
});
