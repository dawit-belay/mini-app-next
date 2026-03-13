import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'standalone',
  basePath: '/mini-app',
  assetPrefix: '/mini-app',
};

export default nextConfig;
