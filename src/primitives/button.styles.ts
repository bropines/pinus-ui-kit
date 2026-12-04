import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

const mix = (color: string, pct: number) => `color-mix(in srgb, var(${color}) ${pct}%, transparent)`;

export const buttonStyles: StyleDef = defineStyles('button', 100, css({
  '.__P__-ui-btn': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    height: '36px',
    padding: '0 16px',
    borderRadius: 'calc(var(--__P__-radius) - 2px)',
    border: '1px solid transparent',
    fontSize: '14px',
    fontWeight: 500,
    lineHeight: 1,
    whiteSpace: 'nowrap',
    textDecoration: 'none',
    userSelect: 'none',
    cursor: 'pointer',
    transition: 'background-color 0.15s, color 0.15s, border-color 0.15s, opacity 0.15s',
  },
  '.__P__-ui-btn:disabled, .__P__-ui-btn[aria-disabled="true"]': { opacity: 0.5, pointerEvents: 'none' },
  '.__P__-ui-btn[data-loading]': { opacity: 0.7 },
  '.__P__-ui-btn--default': {
    background: 'var(--__P__-primary)',
    color: 'var(--__P__-primary-foreground)',
    boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
  },
  '.__P__-ui-btn--default:hover': { background: mix('--__P__-primary', 90) },
  '.__P__-ui-btn--secondary': { background: 'var(--__P__-secondary)', color: 'var(--__P__-secondary-foreground)' },
  '.__P__-ui-btn--secondary:hover': { background: mix('--__P__-secondary', 80) },
  '.__P__-ui-btn--outline': {
    background: 'var(--__P__-background)',
    color: 'var(--__P__-foreground)',
    borderColor: 'var(--__P__-input)',
    boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
  },
  '.__P__-ui-btn--outline:hover, .__P__-ui-btn--ghost:hover': {
    background: 'var(--__P__-accent)',
    color: 'var(--__P__-accent-foreground)',
  },
  '.__P__-ui-btn--ghost': { background: 'transparent', color: 'var(--__P__-foreground)' },
  '.__P__-ui-btn--destructive': {
    background: 'var(--__P__-destructive)',
    color: 'var(--__P__-destructive-foreground)',
  },
  '.__P__-ui-btn--destructive:hover': { background: mix('--__P__-destructive', 90) },
  '.__P__-ui-btn--link': {
    background: 'transparent',
    color: 'var(--__P__-primary)',
    textUnderlineOffset: '4px',
    padding: '0 4px',
  },
  '.__P__-ui-btn--link:hover': { textDecoration: 'underline' },
  '.__P__-ui-btn--size-sm': { height: '32px', padding: '0 12px', fontSize: '13px', gap: '6px' },
  '.__P__-ui-btn--size-lg': { height: '40px', padding: '0 32px' },
  '.__P__-ui-btn--size-icon': { width: '36px', padding: 0 },
  '.__P__-ui-btn__spinner + .__P__-ui-icon': { display: 'none' },
}));
