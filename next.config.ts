import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { NextConfig } from 'next';

// Forward browser API requests through the frontend origin so session cookies
// work when the frontend and backend are hosted on different sites.
const path = resolve(process.cwd(), '../humora-backend/.env');
const apiUrl =
  process.env.NEXT_PUBLIC_API_URL ||
  (existsSync(path)
    ? readFileSync(path, 'utf8').match(
        /^NEXT_PUBLIC_API_URL\s*=\s*["']?([^\s"'#]+)/m,
      )?.[1]
    : undefined);

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: '/api/v1/:path*',
        destination: `${(apiUrl || 'http://localhost:4000/api/v1').replace(/\/+$/, '')}/:path*`,
      },
    ];
  },
  reactStrictMode: true,
  allowedDevOrigins: ['127.0.0.1'],
  agentRules: false,
  experimental: {
    workerThreads: true,
    useTypeScriptCli: false,
    agentUpgrade: false,
  },
};

export default nextConfig;
