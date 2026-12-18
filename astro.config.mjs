import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import react from '@astrojs/react';

// Next.js used to load .env.local into process.env; lib/ reads process.env, so keep that behaviour in dev and build.
try { process.loadEnvFile('.env.local'); } catch { /* no .env.local: use the real environment */ }

export default defineConfig({
  output: 'server',
  adapter: node({ mode: 'standalone', bodySizeLimit: 4 * 1024 * 1024 }), // package photo uploads (max 3 MB + form fields)
  integrations: [react()],
  server: { port: 3000 },
  vite: { ssr: { external: ['better-sqlite3'] } }, // native module: load from node_modules at runtime
});
