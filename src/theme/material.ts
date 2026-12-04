// Material You colour: a whole scheme from one seed colour. Tonal palettes in the spirit of M3's
// HCT: tone is CIELAB L* (exactly as in HCT), hue and chroma are CIELAB LCh (close to CAM16's), and
// each colour takes the most chroma the sRGB gamut allows at its tone. No library: Google's
// material-color-utilities would be a runtime dependency, and the kit has none.

import { P } from '../core/config';
import { kitIconTokens } from '../tokens';
import { applyTokens } from './palette';

// ---- colour maths: sRGB <-> CIELAB (D65) --------------------------------------------------------

type Vec3 = [number, number, number];

const WHITE: Vec3 = [95.047, 100, 108.883];

function parse(hex: string): Vec3 | null {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) return null;
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as Vec3;
}

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

function rgbToLab([r, g, b]: Vec3): Vec3 {
  const [lr, lg, lb] = [toLinear(r), toLinear(g), toLinear(b)];
  const xyz: Vec3 = [
    (0.4124 * lr + 0.3576 * lg + 0.1805 * lb) * 100,
    (0.2126 * lr + 0.7152 * lg + 0.0722 * lb) * 100,
    (0.0193 * lr + 0.1192 * lg + 0.9505 * lb) * 100,
  ];
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  const [fx, fy, fz] = xyz.map((v, i) => f(v / (WHITE[i] as number))) as Vec3;
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

/** Lab to linear sRGB (may be out of 0..1). */
function labToLinear([l, a, bb]: Vec3): Vec3 {
  const fy = (l + 16) / 116;
  const fx = fy + a / 500;
  const fz = fy - bb / 200;
  const inv = (t: number) => (t ** 3 > 216 / 24389 ? t ** 3 : (116 * t - 16) / (24389 / 27));
  const [x, y, z] = [inv(fx) * WHITE[0], inv(fy) * WHITE[1], inv(fz) * WHITE[2]].map((v) => v / 100) as Vec3;
  return [
    3.2406 * x - 1.5372 * y - 0.4986 * z,
    -0.9689 * x + 1.8758 * y + 0.0415 * z,
    0.0557 * x - 0.204 * y + 1.057 * z,
  ];
}

const inGamut = (rgb: Vec3) => rgb.every((v) => v >= -0.0001 && v <= 1.0001);

const hex2 = (v: number) => Math.round(Math.min(255, Math.max(0, fromLinear(v)))).toString(16).padStart(2, '0');

/** The colour at a tone (L*, 0..100) with this hue (degrees) and as much of this chroma as sRGB holds. */
export function hctColor(hue: number, chroma: number, tone: number): string {
  if (tone <= 0) return '#000000';
  if (tone >= 100) return '#ffffff';
  const rad = (hue * Math.PI) / 180;
  const at = (c: number) => labToLinear([tone, c * Math.cos(rad), c * Math.sin(rad)]);
  let rgb = at(chroma);
  if (!inGamut(rgb)) {
    // The most chroma that fits: bisect between grey (always in gamut) and the asked chroma
    let lo = 0;
    let hi = chroma;
    for (let i = 0; i < 18; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(at(mid))) lo = mid;
      else hi = mid;
    }
    rgb = at(lo);
  }
  return `#${hex2(rgb[0])}${hex2(rgb[1])}${hex2(rgb[2])}`;
}

/** Hue (degrees), chroma and tone of a colour. */
export function hctOf(hex: string): { hue: number; chroma: number; tone: number } | null {
  const rgb = parse(hex);
  if (!rgb) return null;
  const [l, a, b] = rgbToLab(rgb);
  const hue = ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;
  return { hue, chroma: Math.hypot(a, b), tone: l };
}

/** A tonal palette: tone (0..100) to colour, at one hue and chroma. */
export type TonalPalette = (tone: number) => string;

export function tonalPalette(hue: number, chroma: number): TonalPalette {
  return (tone) => hctColor(hue, chroma, tone);
}

// ---- the scheme -------------------------------------------------------------------------------------

export interface MaterialScheme {
  primary: string;
  onPrimary: string;
  primaryContainer: string;
  onPrimaryContainer: string;
  secondary: string;
  onSecondary: string;
  secondaryContainer: string;
  onSecondaryContainer: string;
  tertiary: string;
  onTertiary: string;
  tertiaryContainer: string;
  onTertiaryContainer: string;
  error: string;
  onError: string;
  errorContainer: string;
  onErrorContainer: string;
  surface: string;
  onSurface: string;
  onSurfaceVariant: string;
  surfaceContainerLowest: string;
  surfaceContainerLow: string;
  surfaceContainer: string;
  surfaceContainerHigh: string;
  surfaceContainerHighest: string;
  outline: string;
  outlineVariant: string;
  inverseSurface: string;
  inverseOnSurface: string;
  inversePrimary: string;
}

export interface MaterialSchemeOptions {
  dark?: boolean;
  /**
   * 'tonal' (default, M3's tonal spot): a calm primary, near-grey surfaces.
   * 'vibrant': a saturated primary and tinted surfaces. 'neutral': almost monochrome.
   */
  variant?: 'tonal' | 'vibrant' | 'neutral';
}

const CHROMA = {
  tonal: { primary: 40, secondary: 16, tertiary: 26, neutral: 5, neutralVariant: 9 },
  vibrant: { primary: 72, secondary: 26, tertiary: 34, neutral: 10, neutralVariant: 14 },
  neutral: { primary: 14, secondary: 6, tertiary: 10, neutral: 2, neutralVariant: 3 },
} as const;

// Tones per role: [light, dark]
const TONES: Record<keyof MaterialScheme, readonly [string, number, number]> = {
  primary: ['p', 40, 80],
  onPrimary: ['p', 100, 20],
  primaryContainer: ['p', 90, 30],
  onPrimaryContainer: ['p', 10, 90],
  secondary: ['s', 40, 80],
  onSecondary: ['s', 100, 20],
  secondaryContainer: ['s', 90, 30],
  onSecondaryContainer: ['s', 10, 90],
  tertiary: ['t', 40, 80],
  onTertiary: ['t', 100, 20],
  tertiaryContainer: ['t', 90, 30],
  onTertiaryContainer: ['t', 10, 90],
  error: ['e', 40, 80],
  onError: ['e', 100, 20],
  errorContainer: ['e', 90, 30],
  onErrorContainer: ['e', 10, 90],
  surface: ['n', 98, 6],
  onSurface: ['n', 10, 90],
  onSurfaceVariant: ['v', 30, 80],
  surfaceContainerLowest: ['n', 100, 4],
  surfaceContainerLow: ['n', 96, 10],
  surfaceContainer: ['n', 94, 12],
  surfaceContainerHigh: ['n', 92, 17],
  surfaceContainerHighest: ['n', 90, 22],
  outline: ['v', 50, 60],
  outlineVariant: ['v', 80, 30],
  inverseSurface: ['n', 20, 90],
  inverseOnSurface: ['n', 95, 20],
  inversePrimary: ['p', 80, 40],
};

/** Every M3 colour role from one seed colour (any hex). An unreadable seed falls back to M3's purple. */
export function materialScheme(seed: string, options: MaterialSchemeOptions = {}): MaterialScheme {
  const source = hctOf(seed) ?? hctOf('#6750a4');
  const hue = source?.hue ?? 300;
  const c = CHROMA[options.variant ?? 'tonal'];
  // A grey seed keeps a grey scheme; a vivid one keeps more of its own chroma in 'vibrant'
  const seedChroma = source?.chroma ?? 40;
  const primaryChroma = options.variant === 'vibrant' ? Math.max(c.primary, seedChroma) : Math.min(c.primary, Math.max(seedChroma, 8));
  const palettes: Record<string, TonalPalette> = {
    p: tonalPalette(hue, primaryChroma),
    s: tonalPalette(hue, Math.min(c.secondary, primaryChroma)),
    t: tonalPalette((hue + 60) % 360, Math.min(c.tertiary, Math.max(primaryChroma, 12))),
    e: tonalPalette(38, 72),
    n: tonalPalette(hue, c.neutral),
    v: tonalPalette(hue, c.neutralVariant),
  };
  const dark = !!options.dark;
  const out = {} as MaterialScheme;
  for (const [role, [palette, light, darkTone]] of Object.entries(TONES) as Array<[keyof MaterialScheme, readonly [string, number, number]]>) {
    out[role] = (palettes[palette] as TonalPalette)(dark ? darkTone : light);
  }
  return out;
}

const kebab = (name: string) => name.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);

/**
 * A scheme as kit tokens: the kit's own (background, primary, card, border…) mapped from the M3
 * roles, plus every role as `--<prefix>-m3-<role>` for the Material skin.
 */
export function materialTokens(seed: string, options: MaterialSchemeOptions = {}, prefix: string = P): Record<string, string> {
  const s = materialScheme(seed, options);
  const v = (name: string) => `--${prefix}-${name}`;
  const tokens: Record<string, string> = {
    [v('background')]: s.surface,
    [v('foreground')]: s.onSurface,
    [v('card')]: s.surfaceContainerLow,
    [v('card-foreground')]: s.onSurface,
    [v('popover')]: s.surfaceContainer,
    [v('popover-foreground')]: s.onSurface,
    [v('primary')]: s.primary,
    [v('primary-foreground')]: s.onPrimary,
    [v('secondary')]: s.secondaryContainer,
    [v('secondary-foreground')]: s.onSecondaryContainer,
    [v('muted')]: s.surfaceContainerHighest,
    [v('muted-foreground')]: s.onSurfaceVariant,
    [v('accent')]: s.secondaryContainer,
    [v('accent-foreground')]: s.onSecondaryContainer,
    [v('destructive')]: s.error,
    [v('destructive-foreground')]: s.onError,
    [v('danger')]: s.error,
    [v('border')]: s.outlineVariant,
    [v('input')]: s.outline,
    [v('ring')]: s.primary,
    [v('overlay')]: 'rgba(0, 0, 0, 0.32)',
    [v('shadow')]: '0 1px 3px 1px rgba(0,0,0,0.15), 0 1px 2px rgba(0,0,0,0.3)',
    ...kitIconTokens(s.onPrimary, s.onSurfaceVariant, prefix),
  };
  for (const [role, value] of Object.entries(s)) tokens[v(`m3-${kebab(role)}`)] = value;
  return tokens;
}

/**
 * Paints an element (the kit host, a scope) with a Material scheme from a seed; null goes back to
 * the stylesheet theme. It takes the 'palette' channel, so applyAccent() still wins over it.
 */
export function applyMaterial(node: HTMLElement, seed: string | null, options: MaterialSchemeOptions = {}, prefix: string = P): void {
  applyTokens(node, seed ? materialTokens(seed, options, prefix) : null, 'palette');
  node.style.colorScheme = seed ? (options.dark ? 'dark' : 'light') : '';
}
