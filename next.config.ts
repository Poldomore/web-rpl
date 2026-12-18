import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  distDir: process.env.NEXT_DIST_DIR || '.next', // lets a second dev server run beside another without sharing build files
  experimental: { serverActions: { bodySizeLimit: '4mb' } }, // package photo uploads
};

export default nextConfig;
