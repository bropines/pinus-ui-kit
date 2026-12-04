// The demo: one classic script (works from file:// and under the page's strict CSP) plus index.html.
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig({
  publicDir: here('./public'),
  build: {
    outDir: here('../demo-dist'),
    emptyOutDir: true,
    minify: false,
    lib: { entry: here('./main.ts'), formats: ['iife'], name: 'uikDemo', fileName: () => 'demo.js' },
  },
});
