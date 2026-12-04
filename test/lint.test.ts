// Hard rules from the consuming projects, checked on the sources: CSP (no style attributes, no
// markup), px only, no dynamic import, no userscript APIs, nothing tied to document.body.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const SRC = join(process.cwd(), 'src');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? files(path) : path.endsWith('.ts') ? [path] : [];
  });
}

// Comments may talk about the rules; only code counts
const code = (text: string) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`\\])\/\/.*$/gm, '$1');

const sources = files(SRC).map((path) => ({ path: relative(process.cwd(), path), text: code(readFileSync(path, 'utf8')) }));

const rules: Array<[string, RegExp]> = [
  ['rem units', /\d(?:\.\d+)?rem\b/],
  ["setAttribute('style')", /setAttribute\(\s*['"`]style['"`]/],
  ['style= in markup', /<[a-z][^>]*\sstyle\s*=/i],
  ['innerHTML / outerHTML / insertAdjacentHTML', /\b(innerHTML|outerHTML|insertAdjacentHTML)\b/],
  ['document.write', /document\.write/],
  ['dynamic import()', /\bimport\s*\(/],
  ['GM_ / GM. APIs', /\bGM[_.]\w+/],
  ['unsafeWindow', /\bunsafeWindow\b/],
  ['document.body', /document\.body/],
  ['globals on window', /\bwindow\.\w+\s*=[^=]/],
  ['globalThis writes', /\bglobalThis\.\w+\s*=[^=]/],
];

describe('source rules', () => {
  it('scans the sources', () => {
    expect(sources.length).toBeGreaterThan(40);
  });

  for (const [name, re] of rules) {
    it(`no ${name}`, () => {
      const hits = sources.filter((s) => re.test(s.text)).map((s) => s.path);
      expect(hits).toEqual([]);
    });
  }

  it('every style source uses the __P__ placeholder, never a fixed prefix', () => {
    const fixed = sources.filter((s) => /\.(?:kdl|pfd|lt)-ui-|--(?:kdl|pfd|lt)-/.test(s.text)).map((s) => s.path);
    expect(fixed).toEqual([]);
  });

  it('no doc placeholder (<prefix>, <p>) left in code, only in comments', () => {
    const hits = sources.filter((s) => /<prefix>|<p>-/.test(s.text)).map((s) => s.path);
    expect(hits).toEqual([]);
  });

  it('__P__ appears only in CSS sources that go through renderCss', () => {
    const cssSources = /(?:\.styles\.ts|[\\/]tokens\.ts|[\\/]coreStyles\.ts|[\\/]core[\\/](?:css|lightCss)\.ts|[\\/]theme[\\/]palette\.ts)$/;
    const hits = sources.filter((s) => s.text.includes('__P__') && !cssSources.test(s.path)).map((s) => s.path);
    expect(hits).toEqual([]);
  });

  it('DOM selector and class APIs never get a placeholder', () => {
    const api = /(?:querySelector(?:All)?|closest|matches|getElementById|classList\.\w+|className\s*[:=])\s*(?:<[^>]*>)?\(?\s*[`'"][^`'"]*(?:__P__|<prefix>|<p>)/;
    expect(sources.filter((s) => api.test(s.text)).map((s) => s.path)).toEqual([]);
  });

  it('no module touches the DOM at load time (top-level document/window calls)', () => {
    const topLevel = /^(?:document|window)\.[\w.]+\(/m;
    expect(sources.filter((s) => topLevel.test(s.text)).map((s) => s.path)).toEqual([]);
  });
});
