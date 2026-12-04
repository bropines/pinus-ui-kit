// Palettes: a theme is four colours (page, cards, text, accent) and every kit token is derived from
// them. Presets and accents from BetterFanbox. Tokens go onto an element through the CSSOM
// (style.setProperty), which strict CSP allows.

import { P } from '../core/config';
import { defineStyles, type StyleDef } from '../core/registry';
import { kitIconTokens } from '../tokens';
import { luminance, mixHex, parseHex, readableOn } from './color';

export interface PaletteBase {
  bg: string;
  surface: string;
  text: string;
  accent: string;
}

export interface ThemePreset extends PaletteBase {
  id: string;
  /** English fallback; translate it in the project. */
  label: string;
}

export const PRESETS: readonly ThemePreset[] = [
  { id: 'dark', label: 'Dark', bg: '#111113', surface: '#1b1b1f', text: '#e6e6ea', accent: '#3ea6ff' },
  { id: 'midnight', label: 'Midnight (OLED black)', bg: '#000000', surface: '#0d0d0f', text: '#e4e4e7', accent: '#4cc2ff' },
  { id: 'dim', label: 'Dim blue', bg: '#15202b', surface: '#1c2a38', text: '#e1e8ed', accent: '#1d9bf0' },
  { id: 'nord', label: 'Nord', bg: '#2e3440', surface: '#3b4252', text: '#eceff4', accent: '#88c0d0' },
  { id: 'dusk', label: 'Dusk (violet)', bg: '#17141f', surface: '#221d2d', text: '#ece6f5', accent: '#c084fc' },
  { id: 'forest', label: 'Forest', bg: '#0f1712', surface: '#17221b', text: '#e3efe6', accent: '#4ade80' },
  { id: 'rose', label: 'Rose', bg: '#1a1215', surface: '#251a1e', text: '#f3e6ea', accent: '#fb7185' },
  { id: 'coffee', label: 'Coffee', bg: '#1c1714', surface: '#27201b', text: '#efe5da', accent: '#f0a35e' },
  { id: 'sepia', label: 'Sepia (light)', bg: '#efe6d6', surface: '#faf5eb', text: '#3d3326', accent: '#b5651d' },
  { id: 'paper', label: 'Soft light', bg: '#e9ecf0', surface: '#f6f7f9', text: '#1f2328', accent: '#0a7fd0' },
];

/** Named accents for `data-accent` and the accent picker. */
export const ACCENTS: Readonly<Record<string, string>> = {
  blue: '#3b82f6',
  cyan: '#06b6d4',
  green: '#22c55e',
  yellow: '#eab308',
  orange: '#f97316',
  red: '#ef4444',
  pink: '#ec4899',
  violet: '#8b5cf6',
};

/** Whether a palette is dark (light text on a dark page). */
export function isDarkPalette(base: Pick<PaletteBase, 'bg'>): boolean {
  const bg = parseHex(base.bg);
  return bg ? luminance(bg) < 0.3 : true;
}

/** Primary (buttons, checks, focus ring) in one colour. */
export function accentTokens(accent: string, muted: string, prefix: string = P): Record<string, string> {
  const on = readableOn(accent);
  return {
    [`--${prefix}-primary`]: accent,
    [`--${prefix}-primary-foreground`]: on,
    [`--${prefix}-ring`]: accent,
    ...kitIconTokens(on, muted, prefix),
  };
}

/** Every kit colour token from a palette. Plain hex: the icon tokens are SVG data URLs and cannot use color-mix(). */
export function paletteTokens(p: PaletteBase, prefix: string = P): Record<string, string> {
  const dark = isDarkPalette(p);
  const soft = mixHex(p.surface, p.text, dark ? 0.1 : 0.07);
  const border = mixHex(p.surface, p.text, dark ? 0.16 : 0.13);
  const muted = mixHex(p.text, p.bg, 0.38);
  const v = (name: string) => `--${prefix}-${name}`;
  return {
    [v('background')]: p.bg,
    [v('foreground')]: p.text,
    [v('card')]: p.surface,
    [v('card-foreground')]: p.text,
    [v('popover')]: p.surface,
    [v('popover-foreground')]: p.text,
    [v('secondary')]: soft,
    [v('secondary-foreground')]: p.text,
    [v('muted')]: soft,
    [v('muted-foreground')]: muted,
    [v('accent')]: soft,
    [v('accent-foreground')]: p.text,
    [v('border')]: border,
    [v('input')]: border,
    ...accentTokens(p.accent, muted, prefix),
  };
}

// The tokens each element got, per channel ('palette', 'accent', or the project's own)
const channels = new WeakMap<HTMLElement, Map<string, Record<string, string>>>();

/**
 * Puts tokens on an element as inline custom properties (CSSOM). Each channel replaces only what it
 * put there before; null clears the channel. Channels stack in a fixed order: 'palette' first, then
 * the others in the order they were first used, so an accent always wins over the palette however
 * the calls are ordered. Use it on the kit host (getKitHost()), a `.<prefix>-scope` or a preview.
 */
export function applyTokens(node: HTMLElement, tokens: Record<string, string> | null, channel = 'default'): void {
  const map = channels.get(node) ?? new Map<string, Record<string, string>>();
  channels.set(node, map);
  for (const old of map.values()) for (const name of Object.keys(old)) node.style.removeProperty(name);
  if (tokens) map.set(channel, tokens);
  else map.delete(channel);
  const order = [...map.keys()].sort((a, b) => (a === 'palette' ? -1 : b === 'palette' ? 1 : 0));
  for (const key of order) for (const [name, value] of Object.entries(map.get(key) ?? {})) node.style.setProperty(name, value);
}

/** Paints an element with a palette (and its colour-scheme); null goes back to the stylesheet theme. */
export function applyPalette(node: HTMLElement, palette: PaletteBase | null, prefix: string = P): void {
  applyTokens(node, palette ? paletteTokens(palette, prefix) : null, 'palette');
  node.style.colorScheme = palette ? (isDarkPalette(palette) ? 'dark' : 'light') : '';
}

/** Paints only the accent of an element (over its theme, whatever the call order); null clears it. */
export function applyAccent(node: HTMLElement, accent: string | null, muted = '#a1a1aa', prefix: string = P): void {
  applyTokens(node, accent ? accentTokens(accent, muted, prefix) : null, 'accent');
}

/**
 * `data-accent="<name>"` on the kit host or a scope recolours primary/ring/checks from ACCENTS.
 * Used automatically by setKitAccent(); call useStyles(accentStyles()) for scopes in the page.
 * Built on first call, so a bundle that never uses accents carries none of it.
 */
let accentDef: StyleDef | null = null;
export function accentStyles(): StyleDef {
  if (accentDef) return accentDef;
  accentDef = defineStyles('accents', 16, accentCss());
  return accentDef;
}

function accentCss(): string {
  return Object.entries(ACCENTS)
    .map(([name, hex]) => {
      const tokens = accentTokens(hex, '#a1a1aa', '__P__');
      const body = Object.entries(tokens)
        .map(([k, val]) => `  ${k}: ${val};`)
        .join('\n');
      return `:host([data-accent="${name}"]), :is(.__P__-scope, .__P__-tokens)[data-accent="${name}"] {\n${body}\n}\n`;
    })
    .join('');
}
