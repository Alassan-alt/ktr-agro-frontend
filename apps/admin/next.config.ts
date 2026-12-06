import type { NextConfig } from 'next';

const useMocks = (process.env.NEXT_PUBLIC_USE_MOCKS ?? 'true') === 'true';
const backend = process.env.BACKEND_URL ?? 'http://localhost:8000';

const config: NextConfig = {
  // Les paquets du monorepo sont publiés en TypeScript source : Next doit les compiler.
  transpilePackages: ['@ktr/shared', '@ktr/mocks', '@ktr/app-core'],
  reactStrictMode: true,
  // API réelle : le navigateur appelle /api/v1 (même origine) et Next relaie vers FastAPI → pas de CORS en dev.
  async rewrites() {
    if (useMocks) return [];
    return [{ source: '/api/v1/:path*', destination: `${backend}/api/v1/:path*` }];
  },
};

export default config;
