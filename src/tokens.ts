import { css, renderCss } from './core/css';
import { P } from './core/config';
import { defineStyles, type StyleDef } from './core/registry';

const svgUrl = (inner: string, stroke: string, width = 2) =>
  `url("data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`
  )}")`;
const CHEVRON = '<path d="m6 9 6 6 6-6"/>';
const CHECK = '<path d="M20 6 9 17l-5-5"/>';
const DASH = '<path d="M5 12h14"/>';

const FONT =
  "Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, 'Noto Sans', sans-serif";

/** shadcn zinc palette, dark. */
const dark = {
  '--__P__-background': '#09090b',
  '--__P__-foreground': '#fafafa',
  '--__P__-card': '#09090b',
  '--__P__-card-foreground': '#fafafa',
  '--__P__-popover': '#09090b',
  '--__P__-popover-foreground': '#fafafa',
  '--__P__-primary': '#fafafa',
  '--__P__-primary-foreground': '#18181b',
  '--__P__-secondary': '#27272a',
  '--__P__-secondary-foreground': '#fafafa',
  '--__P__-muted': '#27272a',
  '--__P__-muted-foreground': '#a1a1aa',
  '--__P__-accent': '#27272a',
  '--__P__-accent-foreground': '#fafafa',
  '--__P__-destructive': '#7f1d1d',
  '--__P__-destructive-foreground': '#fafafa',
  '--__P__-danger': '#f87171',
  '--__P__-success': '#22c55e',
  '--__P__-warning': '#f59e0b',
  '--__P__-border': '#27272a',
  '--__P__-input': '#27272a',
  '--__P__-ring': '#d4d4d8',
  '--__P__-overlay': 'rgba(0, 0, 0, 0.8)',
  '--__P__-shadow': '0 10px 15px -3px rgba(0,0,0,0.4), 0 4px 6px -4px rgba(0,0,0,0.4)',
  '--__P__-chevron': svgUrl(CHEVRON, '#a1a1aa'),
  '--__P__-check': svgUrl(CHECK, '#18181b', 3),
  '--__P__-dash': svgUrl(DASH, '#18181b', 3),
  colorScheme: 'dark',
};

/** shadcn zinc palette, light. */
const light = {
  '--__P__-background': '#ffffff',
  '--__P__-foreground': '#09090b',
  '--__P__-card': '#ffffff',
  '--__P__-card-foreground': '#09090b',
  '--__P__-popover': '#ffffff',
  '--__P__-popover-foreground': '#09090b',
  '--__P__-primary': '#18181b',
  '--__P__-primary-foreground': '#fafafa',
  '--__P__-secondary': '#f4f4f5',
  '--__P__-secondary-foreground': '#18181b',
  '--__P__-muted': '#f4f4f5',
  '--__P__-muted-foreground': '#71717a',
  '--__P__-accent': '#f4f4f5',
  '--__P__-accent-foreground': '#18181b',
  '--__P__-destructive': '#ef4444',
  '--__P__-destructive-foreground': '#fafafa',
  '--__P__-danger': '#dc2626',
  '--__P__-success': '#16a34a',
  '--__P__-warning': '#d97706',
  '--__P__-border': '#e4e4e7',
  '--__P__-input': '#e4e4e7',
  '--__P__-ring': '#18181b',
  '--__P__-overlay': 'rgba(0, 0, 0, 0.5)',
  '--__P__-shadow': '0 10px 15px -3px rgba(0,0,0,0.1), 0 4px 6px -4px rgba(0,0,0,0.1)',
  '--__P__-chevron': svgUrl(CHEVRON, '#71717a'),
  '--__P__-check': svgUrl(CHECK, '#fafafa', 3),
  '--__P__-dash': svgUrl(DASH, '#fafafa', 3),
  colorScheme: 'light',
};

export type KitTheme = 'dark' | 'light';

const withPrefix = (vars: Record<string, string>, prefix: string): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(vars)) if (k.startsWith('--')) out[renderCss(k, prefix)] = v;
  return out;
};

/** The palette of a theme as CSS variables (variables only, no `colorScheme`), for code that maps them onto non-kit markup. */
export function kitThemeTokens(theme: KitTheme, prefix: string = P): Readonly<Record<string, string>> {
  return withPrefix(theme === 'light' ? light : dark, prefix);
}

/** The dark palette (what Kemono called KIT_DARK_TOKENS): CSS variables only, without `colorScheme: dark`. */
export function kitDarkTokens(prefix: string = P): Readonly<Record<string, string>> {
  return kitThemeTokens('dark', prefix);
}

export const KIT_FONT = FONT;

/** The icon tokens drawn in a given colour: the check/dash sit on --<prefix>-primary, the chevron is muted */
export function kitIconTokens(onPrimary: string, muted: string, prefix: string = P): Record<string, string> {
  return withPrefix(
    {
      '--__P__-chevron': svgUrl(CHEVRON, muted),
      '--__P__-check': svgUrl(CHECK, onPrimary, 3),
      '--__P__-dash': svgUrl(DASH, onPrimary, 3),
    },
    prefix
  );
}

/**
 * Theme variables: dark on :host / .__P__-scope / .__P__-tokens; light with data-theme="light" or .__P__-theme-light.
 * `.__P__-tokens` carries only these variables (no reset), for third-party markup such as Plyr.
 */
export const tokenStyles: StyleDef = defineStyles('token', 10, css({
  ':host, .__P__-scope, .__P__-tokens': {
    ...dark,
    // px, never rem: inside a shadow root rem is the page's root size
    '--__P__-radius': '8px',
    '--__P__-font': FONT,
  },
  ':host([data-theme="light"]), :is(.__P__-scope, .__P__-tokens):is([data-theme="light"], .__P__-theme-light)': light,
  ':is(.__P__-scope, .__P__-tokens):is([data-theme="dark"], .__P__-theme-dark)': dark,
}));

/**
 * Theme additions outside the classic Kemono set: `data-theme="system"` follows the OS, and an explicit
 * dark theme on the host. Mounted with the tokens.
 */
export const themeExtraStyles: StyleDef = defineStyles('theme-extra', 15, css({
  ':host([data-theme="dark"])': dark,
  '@media (prefers-color-scheme: light)': {
    ':host([data-theme="system"]), :is(.__P__-scope, .__P__-tokens)[data-theme="system"]': light,
  },
}));
