// Site-theme variables and page backdrops (from BetterFanbox). A site theme speaks in `--<prefix>-t-*`
// variables (page, surfaces, borders, text, accent) derived from a palette, so a page restyle and
// its preview stay the same rules when the palette changes.

import { P } from '../core/config';
import { luminance, parseHex } from './color';
import { isDarkPalette, type PaletteBase } from './palette';

export interface SiteVarsOptions {
  /** A backdrop picture is behind the page: the page turns transparent and surfaces may go glassy. */
  backdrop?: boolean;
  /** 30..100: surface opacity over a backdrop. */
  surfaceOpacity?: number;
}

/** The `--<prefix>-t-*` variables of a palette. Raised surfaces, borders and muted text are derived. */
export function paletteVars(base: PaletteBase, opts: SiteVarsOptions = {}, prefix: string = P): Record<string, string> {
  const dark = isDarkPalette(base);
  const t = (name: string) => `--${prefix}-t-${name}`;
  const mix = (a: string, pa: number, b: string) => `color-mix(in srgb, ${a} ${pa}%, ${b})`;
  const text = `var(${t('text')})`;
  const s = `var(${t('surface-solid')})`;
  const op = Math.min(100, Math.max(30, opts.surfaceOpacity ?? 100));
  const glass = (v: string) => (opts.backdrop && op < 100 ? mix(v, op, 'transparent') : v);
  const accent = parseHex(base.accent) ?? { r: 0, g: 150, b: 250, a: 1 };
  return {
    [t('bg')]: base.bg,
    [t('surface-solid')]: base.surface,
    [t('text')]: base.text,
    [t('accent')]: base.accent,
    [t('accent-text')]: luminance(accent) > 0.45 ? '#111' : '#fff',
    [t('page')]: opts.backdrop ? 'transparent' : `var(${t('bg')})`,
    [t('surface')]: glass(s),
    [t('surface2')]: glass(mix(s, dark ? 90 : 94, text)),
    [t('surface3')]: glass(mix(s, dark ? 82 : 88, text)),
    [t('border')]: mix(s, dark ? 84 : 86, text),
    [t('border-strong')]: mix(s, dark ? 70 : 72, text),
    [t('muted')]: mix(text, dark ? 68 : 72, s),
    [t('subtle')]: mix(text, dark ? 48 : 52, s),
    [t('hover')]: mix(text, dark ? 7 : 5, 'transparent'),
  };
}

/** paletteVars as a CSS rule (for a page-level sheet), with color-scheme. */
export function paletteVarsCss(base: PaletteBase, selector = ':root', opts: SiteVarsOptions = {}, prefix: string = P): string {
  const body = Object.entries(paletteVars(base, opts, prefix))
    .map(([k, v]) => `${k}:${v};`)
    .join('');
  return `${selector}{${body}color-scheme:${isDarkPalette(base) ? 'dark' : 'light'};}`;
}

export type BackdropKind = 'none' | 'aurora' | 'sunset' | 'ocean' | 'nebula' | 'dots' | 'grid' | 'image';

export interface Backdrop {
  kind: BackdropKind;
  image?: string;
  /** px */
  blur?: number;
  /** 0–90: how much the picture is veiled toward the page colour. */
  dim?: number;
}

const tint = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

/** A CSS url() for a user picture: only http(s) and data:image URLs, quotes escaped. */
export function safeImageUrl(url: string): string | null {
  const u = url.trim();
  if (!/^(https?:\/\/|data:image\/(png|jpe?g|gif|webp|avif);base64,)/i.test(u)) return null;
  return `url("${u.replace(/["\\\n\r]/g, (ch) => encodeURIComponent(ch))}")`;
}

/** The background layers of a backdrop (uses the `--<prefix>-t-*` variables), or null for none. */
export function backdropLayers(b: Backdrop, prefix: string = P): string | null {
  const t = (name: string) => `var(--${prefix}-t-${name})`;
  switch (b.kind) {
    case 'aurora':
      return [
        `radial-gradient(60% 50% at 12% 8%, ${tint(t('accent'), 32)}, transparent 70%)`,
        `radial-gradient(45% 40% at 88% 18%, ${tint('#a855f7', 26)}, transparent 70%)`,
        `radial-gradient(60% 55% at 50% 105%, ${tint('#14b8a6', 22)}, transparent 70%)`,
      ].join(',');
    case 'sunset':
      return `linear-gradient(165deg, ${tint('#f97316', 22)}, ${tint('#db2777', 16)} 45%, ${tint('#7c3aed', 18)})`;
    case 'ocean':
      return `linear-gradient(180deg, ${tint('#0ea5e9', 18)}, ${tint('#1e3a8a', 24)})`;
    case 'nebula':
      return [
        `radial-gradient(40% 35% at 75% 25%, ${tint('#ec4899', 24)}, transparent 70%)`,
        `radial-gradient(45% 40% at 20% 70%, ${tint('#6366f1', 26)}, transparent 70%)`,
        `radial-gradient(30% 30% at 55% 55%, ${tint(t('accent'), 14)}, transparent 70%)`,
      ].join(',');
    case 'dots':
      return `radial-gradient(${tint(t('text'), 16)} 1px, transparent 1.6px) 0 0/22px 22px`;
    case 'grid':
      return [
        `linear-gradient(${tint(t('text'), 7)} 1px, transparent 1px) 0 0/32px 32px`,
        `linear-gradient(90deg, ${tint(t('text'), 7)} 1px, transparent 1px) 0 0/32px 32px`,
      ].join(',');
    case 'image': {
      const url = b.image ? safeImageUrl(b.image) : null;
      if (!url) return null;
      const dim = Math.min(90, Math.max(0, b.dim ?? 40));
      const veil = tint(t('bg'), dim);
      return `linear-gradient(${veil}, ${veil}), ${url} center/cover no-repeat`;
    }
    default:
      return null;
  }
}

/** CSS for a backdrop fixed behind the page (`html::before`), or '' for none. */
export function backdropCss(b: Backdrop, prefix: string = P): string {
  const layers = backdropLayers(b, prefix);
  if (!layers) return '';
  const blur = b.kind === 'image' ? Math.min(40, Math.max(0, b.blur ?? 0)) : 0;
  const bleed = blur ? `${-blur * 2}px` : '0';
  return `html::before{content:"";position:fixed;inset:${bleed};z-index:-1;pointer-events:none;background:${layers};background-color:var(--${prefix}-t-bg);${
    blur ? `filter:blur(${blur}px);` : ''
  }}`;
}
