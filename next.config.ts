import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { NextConfig } from 'next';

// Share only the public API endpoint with the browser bundle.
const path = resolve(process.cwd(), '../backend/.env');
const apiUrl =
  process.env.NEXT_PUBLIC_API_URL ||
  (existsSync(path)
    ? readFileSync(path, 'utf8').match(
        /^NEXT_PUBLIC_API_URL\s*=\s*["']?([^\s"'#]+)/m,
      )?.[1]
    : undefined);

const nextConfig: NextConfig = {
  env: apiUrl ? { NEXT_PUBLIC_API_URL: apiUrl } : {},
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
