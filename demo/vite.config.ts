// The demo: one classic script (works from file:// and under the page's strict CSP) plus index.html.
// `--mode streams` builds the second page, streams.html: the player on real HLS and DASH streams
// through hls.js and dash.js (dev dependencies; only that page imports them, never the kit).
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

export default defineConfig(({ mode }) => {
  const streams = mode === 'streams';
  return {
    publicDir: here('./public'),
    build: {
      outDir: here('../demo-dist'),
      // The streams build runs second and adds its script next to the main demo's
      emptyOutDir: !streams,
      // The streams page carries hls.js and dash.js: minified, it loads 1 MB less
      minify: streams,
      lib: streams
        ? { entry: here('./streams.ts'), formats: ['iife'], name: 'uikStreams', fileName: () => 'streams.js' }
        : { entry: here('./main.ts'), formats: ['iife'], name: 'uikDemo', fileName: () => 'demo.js' },
    },
  };
});
