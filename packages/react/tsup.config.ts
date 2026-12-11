import { defineConfig } from 'tsup'

const base = { format: ['esm'] as const, dts: true, target: 'es2020', external: ['react', 'react-dom'] }

export default defineConfig([
  // components + hooks run on the client in Next.js App Router
  { ...base, entry: { index: 'src/index.ts' }, clean: true, banner: { js: "'use client'" } },
  // server-only helpers (getCmsContent) must NOT carry 'use client'
  { ...base, entry: { server: 'src/server.ts' } },
])
