import { defineConfig } from 'tsup'

export default defineConfig([
  // npm package: ESM modules + types. @cms/protocol stays external (it is a dependency).
  { entry: { index: 'src/index.ts', editor: 'src/editor/overlay.ts' }, format: ['esm'], dts: true, clean: true, target: 'es2020' },
  // drop-in <script> for non-React sites: everything bundled, exposes window.CMS
  { entry: { cms: 'src/browser.ts' }, format: ['iife'], minify: true, target: 'es2020', noExternal: [/.*/], outExtension: () => ({ js: '.js' }) },
])
