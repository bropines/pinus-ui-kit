// A bundle that draws only a button must not carry the rest of the kit: per-component tree-shaking
// (Lens point 7: bundles are unminified and read at install).
import { join } from 'node:path';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';

describe('tree-shaking', () => {
  it('a button-only bundle has no slider, combobox, palette or colour picker code', async () => {
    const out = await build({
      configFile: false,
      logLevel: 'silent',
      build: {
        write: false,
        minify: false,
        lib: { entry: join(process.cwd(), 'test/treeshake/entry.ts'), formats: ['es'], fileName: 'entry' },
      },
    });
    const results = Array.isArray(out) ? out : [out];
    const code = results
      .flatMap((r) => ('output' in r ? r.output : []))
      .map((chunk) => ('code' in chunk ? chunk.code : ''))
      .join('\n');
    expect(code).toContain('-ui-btn');
    for (const absent of ['ui-slider', 'ui-combobox', 'ui-cp-', 'ui-tiles', 'midnight', 'ui-toast', 'ui-tabs', 'ui-dialog']) {
      expect(code, absent).not.toContain(absent);
    }
    expect(code.length).toBeLessThan(40_000);
  }, 60_000);
});
