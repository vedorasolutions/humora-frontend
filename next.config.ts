import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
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
