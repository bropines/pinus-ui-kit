import { css } from './core/css';
import { defineStyles, type StyleDef } from './core/registry';

/** Prefixes a selector for both the shadow root and light-DOM scopes. */
export const scoped = (sel: string) => `:host ${sel}, .__P__-scope ${sel}`;
const ALL = `${scoped('*')}, ${scoped('*::before')}, ${scoped('*::after')}`;

/** Scoped reset: shields kit markup in the page from site styles. */
export const baseStyles: StyleDef = defineStyles('base', 20, css({
  ':host': { all: 'initial' },
  ':host, .__P__-scope': {
    fontFamily: 'var(--__P__-font)',
    fontSize: '14px',
    fontWeight: 400,
    lineHeight: 1.5,
    letterSpacing: 'normal',
    textAlign: 'left',
    textTransform: 'none',
    color: 'var(--__P__-foreground)',
    WebkitFontSmoothing: 'antialiased',
    MozOsxFontSmoothing: 'grayscale',
  },
  [ALL]: {
    boxSizing: 'border-box',
    borderWidth: 0,
    borderStyle: 'solid',
    borderColor: 'var(--__P__-border)',
  },
  // Thin, token-coloured scrollbars everywhere in the kit instead of the system ones
  [scoped('*')]: { scrollbarWidth: 'thin', scrollbarColor: 'var(--__P__-border) transparent' },
  [scoped('*::-webkit-scrollbar')]: { width: '10px', height: '10px' },
  [scoped('*::-webkit-scrollbar-track')]: { background: 'transparent' },
  [scoped('*::-webkit-scrollbar-button')]: { display: 'none' },
  [scoped('*::-webkit-scrollbar-thumb')]: {
    background: 'var(--__P__-border)',
    borderRadius: '9999px',
    border: '3px solid transparent',
    backgroundClip: 'padding-box',
  },
  [scoped('*::-webkit-scrollbar-thumb:hover')]: { backgroundColor: 'var(--__P__-muted-foreground)' },
  [scoped(':where(button, input, select, textarea)')]: {
    font: 'inherit',
    color: 'inherit',
    letterSpacing: 'inherit',
    textTransform: 'none',
    textShadow: 'none',
    boxShadow: 'none',
    margin: 0,
    padding: 0,
    background: 'transparent',
    minWidth: 0,
    minHeight: 0,
    maxWidth: 'none',
    float: 'none',
  },
  [scoped(':where(button)')]: { cursor: 'pointer', lineHeight: 'inherit' },
  [scoped(':where(h1, h2, h3, h4, h5, h6, p, ul, ol, figure)')]: { margin: 0, padding: 0, font: 'inherit' },
  [scoped(':where(a)')]: { color: 'inherit', textDecoration: 'inherit' },
  [scoped(':focus-visible')]: { outline: '2px solid var(--__P__-ring)', outlineOffset: '2px' },
  [scoped(':focus:not(:focus-visible)')]: { outline: 'none' },
  [scoped('svg.__P__-ui-icon')]: {
    display: 'inline-block',
    width: '16px',
    height: '16px',
    flexShrink: 0,
    fill: 'none',
    stroke: 'currentColor',
    pointerEvents: 'none',
  },
  [scoped('.__P__-ui-spin')]: { animation: '__P__-ui-spin 1s linear infinite' },
  [scoped('.__P__-ui-sr-only')]: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    padding: 0,
    margin: '-1px',
    overflow: 'hidden',
    clip: 'rect(0, 0, 0, 0)',
    whiteSpace: 'nowrap',
  },
  [scoped('.__P__-ui-muted')]: { color: 'var(--__P__-muted-foreground)' },
  [scoped('.__P__-ui-stack')]: { display: 'flex', flexDirection: 'column', gap: '16px' },
  [scoped('.__P__-ui-row')]: { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '8px' },
  '@keyframes __P__-ui-spin': { to: { transform: 'rotate(360deg)' } },
  '@keyframes __P__-ui-fade-in': { from: { opacity: 0 }, to: { opacity: 1 } },
  '@keyframes __P__-ui-pop-in': {
    from: { opacity: 0, transform: 'scale(0.96)' },
    to: { opacity: 1, transform: 'scale(1)' },
  },
  '@keyframes __P__-ui-slide-up': {
    from: { opacity: 0, transform: 'translateY(16px)' },
    to: { opacity: 1, transform: 'translateY(0)' },
  },
  '@media (prefers-reduced-motion: reduce)': {
    [ALL]: { animationDuration: '0.01ms !important', transitionDuration: '0.01ms !important' },
  },
}));
