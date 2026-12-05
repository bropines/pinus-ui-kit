import { beforeAll, describe, expect, it } from 'vitest';
import * as kit from '../src/index';
import { usedCss } from '../src/core/registry';

beforeAll(() => kit.configureKit({ prefix: 'kdl' }));

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** Splits a selector list on commas outside parentheses. */
function topLevel(list: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    if (list[i] === '(') depth++;
    else if (list[i] === ')') depth--;
    else if (list[i] === ',' && depth === 0) {
      out.push(list.slice(start, i));
      start = i + 1;
    }
  }
  return [...out, list.slice(start)];
}
const distance = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - (rgb(b)[i] as number)));

describe('Material colour', () => {
  it('a colour at a tone has that L*, and stays in sRGB', () => {
    for (const tone of [10, 40, 80, 95]) {
      const hex = kit.hctColor(280, 60, tone);
      expect(hex).toMatch(/^#[\da-f]{6}$/);
      expect(Math.abs((kit.hctOf(hex)?.tone ?? 0) - tone)).toBeLessThan(1.2);
    }
    expect(kit.hctColor(0, 50, 0)).toBe('#000000');
    expect(kit.hctColor(0, 50, 100)).toBe('#ffffff');
  });

  it('gives M3 baseline colours from the baseline seed (#6750a4)', () => {
    const light = kit.materialScheme('#6750a4');
    const dark = kit.materialScheme('#6750a4', { dark: true });
    // Google's published baseline: primary #6750A4 / #D0BCFF, surface #FEF7FF / #141218
    expect(distance(light.primary, '#6750a4')).toBeLessThan(24);
    expect(distance(dark.primary, '#d0bcff')).toBeLessThan(16);
    expect(distance(dark.surface, '#141218')).toBeLessThan(10);
    expect(light.onPrimary).toBe('#ffffff');
  });

  it('containers climb in tone, and dark is dark', () => {
    const tone = (hex: string) => kit.hctOf(hex)?.tone ?? 0;
    const d = kit.materialScheme('#0061a4', { dark: true });
    const order = [d.surfaceContainerLowest, d.surface, d.surfaceContainerLow, d.surfaceContainer, d.surfaceContainerHigh, d.surfaceContainerHighest].map(tone);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(tone(d.surface)).toBeLessThan(10);
    expect(tone(kit.materialScheme('#0061a4').surface)).toBeGreaterThan(95);
  });

  it('vibrant is more colourful than neutral; a bad seed falls back', () => {
    const chroma = (hex: string) => kit.hctOf(hex)?.chroma ?? 0;
    expect(chroma(kit.materialScheme('#ff0000', { variant: 'vibrant' }).primary)).toBeGreaterThan(chroma(kit.materialScheme('#ff0000', { variant: 'neutral' }).primary));
    expect(kit.materialScheme('nonsense').primary).toBe(kit.materialScheme('#6750a4').primary);
  });

  it('maps roles onto kit tokens and adds every role as --<prefix>-m3-*', () => {
    const t = kit.materialTokens('#6750a4', { dark: true });
    const s = kit.materialScheme('#6750a4', { dark: true });
    expect(t['--kdl-background']).toBe(s.surface);
    expect(t['--kdl-primary']).toBe(s.primary);
    expect(t['--kdl-secondary']).toBe(s.secondaryContainer);
    expect(t['--kdl-m3-surface-container-high']).toBe(s.surfaceContainerHigh);
    expect(t['--kdl-check']).toContain('data:image/svg+xml');
  });

  it('applyMaterial paints and clears an element', () => {
    const node = document.createElement('div');
    kit.applyMaterial(node, '#006a6a', { dark: false });
    expect(node.style.getPropertyValue('--kdl-m3-primary')).not.toBe('');
    expect(node.style.colorScheme).toBe('light');
    kit.applyMaterial(node, null);
    expect(node.style.getPropertyValue('--kdl-m3-primary')).toBe('');
  });
});

describe('Material skin', () => {
  it('setKitSkin puts data-skin on the host and loads the skin; null takes it off', () => {
    kit.setKitSkin('material');
    expect(kit.getKitHost().dataset['skin']).toBe('material');
    const css = usedCss();
    expect(css).toContain(':host([data-skin="material"]) .kdl-ui-btn');
    expect(css).toContain('.kdl-scope[data-skin="material"] .kdl-ui-switch__thumb');
    expect(css).toContain('kdl-m3-wave');
    kit.setKitSkin(null);
    expect(kit.getKitHost().dataset['skin']).toBeUndefined();
  });

  it('applySkin marks a scope', () => {
    const scope = kit.kitScope([]);
    kit.applySkin(scope, 'material');
    expect(scope.dataset['skin']).toBe('material');
    kit.applySkin(scope, null);
    expect(scope.dataset['skin']).toBeUndefined();
  });

  it('every skin rule has both roots (no selector escapes the skin)', () => {
    const css = kit.materialSkinStyles.css;
    const preludes = css.split('{').slice(0, -1).map((chunk) => chunk.split('}').pop()?.trim() ?? '');
    for (const prelude of preludes) {
      if (!prelude || prelude.startsWith('@') || /^(from|to|\d+%)$/.test(prelude)) continue;
      for (const sel of topLevel(prelude)) expect(sel.trim()).toMatch(/^(:host\(\[data-skin="material"\]|\.__P__-scope\[data-skin="material"\])/);
    }
  });

  it('moves on the M3 Expressive springs, as linear() with a bezier fallback', () => {
    const css = kit.materialSkinStyles.css;
    for (const name of ['fast-spatial', 'default-spatial', 'fast-effects', 'default-effects']) {
      expect(css).toMatch(new RegExp(`--__P__-m3-${name}: linear\\(0, [^)]+, 1\\);`));
      expect(css).toMatch(new RegExp(`--__P__-m3-${name}-dur: \\d+ms;`));
    }
    // fast spatial (stiffness 800, damping 0.6) overshoots; effects springs never do
    const curve = (name: string) => (new RegExp(`--__P__-m3-${name}: linear\\(([^)]+)\\)`).exec(css)?.[1] ?? '').split(', ').map(Number);
    expect(Math.max(...curve('fast-spatial'))).toBeGreaterThan(1.05);
    expect(Math.max(...curve('fast-effects'))).toBeLessThanOrEqual(1);
    expect(css).toContain('@supports (transition-timing-function: linear(0, 1))');
    expect(css).toContain('border-radius var(--__P__-m3-fast-spatial-dur');
  });

  it('draws the wavy bar from an SVG sine and flattens it near the ends', () => {
    const css = kit.materialSkinStyles.css;
    expect(css).toContain('mask: url("data:image/svg+xml,');
    expect(css).toContain('[data-edge]');
    const bar = kit.progress({ value: 5 });
    expect(bar.dataset['edge']).toBe('start');
    kit.setProgress(bar, 50);
    expect(bar.dataset['edge']).toBeUndefined();
    kit.setProgress(bar, 97);
    expect(bar.dataset['edge']).toBe('end');
    kit.setProgress(bar, null);
    expect(bar.dataset['edge']).toBeUndefined();
    // Where CSP blocks data: images the roots get data-wave="flat": no mask, a flat bar
    expect(css).toContain('.__P__-scope[data-skin="material"][data-wave="flat"] .__P__-ui-progress__indicator::before { display: none; }');
  });

  it('keeps motion off when the page asks for it', () => {
    expect(kit.materialSkinStyles.css).toContain(':not([data-motion="off"])');
    expect(kit.materialSkinStyles.css).toContain('prefers-reduced-motion: no-preference');
  });
});

describe('Ring progress', () => {
  it('draws a ring that setProgress fills, with a gap for the Material track', () => {
    const ring = kit.progress({ shape: 'circle', value: 25, size: 56, ariaLabel: 'Ring' });
    expect(ring.classList.contains('kdl-ui-progress--circle')).toBe(true);
    expect(ring.querySelector('svg.kdl-ui-progress__ring')).not.toBeNull();
    expect(ring.querySelector('.kdl-ui-progress__wave')?.getAttribute('d')).toMatch(/^M[\d. L]+$/);
    expect(ring.style.getPropertyValue('--kdl-ui-ring-size')).toBe('56px');
    expect(ring.style.getPropertyValue('--kdl-ui-arc')).toBe('25.00 100');
    const rest = parseFloat(ring.style.getPropertyValue('--kdl-ui-rest'));
    expect(rest).toBeGreaterThan(60);
    expect(rest).toBeLessThan(75);
    kit.setProgress(ring, 100);
    expect(ring.dataset['state']).toBe('complete');
    expect(ring.style.getPropertyValue('--kdl-ui-rest')).toBe('0.00 100');
    kit.setProgress(ring, null);
    expect(ring.dataset['state']).toBe('indeterminate');
    expect(usedCss()).toContain('kdl-ui-ring-dash');
  });

  it('the Material skin keeps bar rules off the ring', () => {
    const css = kit.materialSkinStyles.css;
    expect(css).toContain('.__P__-ui-progress:not(.__P__-ui-progress--circle)');
    expect(css).toContain('.__P__-ui-progress.__P__-ui-progress--circle .__P__-ui-progress__wave');
  });
});
