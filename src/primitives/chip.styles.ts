import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

const tint = (color: string) => ({
  background: `color-mix(in srgb, var(${color}) 15%, transparent)`,
  color: `var(${color})`,
  borderColor: `color-mix(in srgb, var(${color}) 30%, transparent)`,
});

export const chipStyles: StyleDef = defineStyles('chip', 390, css({
  '.__P__-ui-chip': {
    display: 'inline-flex',
    alignItems: 'center',
    border: '1px solid transparent',
    borderRadius: '9999px',
    fontSize: '12px',
    fontWeight: 500,
    lineHeight: '16px',
    whiteSpace: 'nowrap',
    userSelect: 'none',
    transition: 'background 0.15s, border-color 0.15s, color 0.15s, box-shadow 0.15s',
  },
  '.__P__-ui-chip__body': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '3px 10px',
    border: 'none',
    borderRadius: '9999px',
    background: 'transparent',
    color: 'inherit',
    font: 'inherit',
    lineHeight: 'inherit',
  },
  'button.__P__-ui-chip__body': { cursor: 'pointer' },
  'button.__P__-ui-chip__body:focus-visible': {
    outline: '2px solid var(--__P__-ring)',
    outlineOffset: '1px',
  },
  '.__P__-ui-chip--removable .__P__-ui-chip__body': { paddingRight: '4px' },
  '.__P__-ui-chip__body svg.__P__-ui-icon': { width: '12px', height: '12px', flexShrink: 0 },
  '.__P__-ui-chip__prefix': { opacity: 0.65, fontWeight: 400 },
  '.__P__-ui-chip__remove': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '18px',
    height: '18px',
    marginRight: '3px',
    padding: 0,
    border: 'none',
    borderRadius: '9999px',
    background: 'transparent',
    color: 'currentColor',
    opacity: 0.7,
    cursor: 'pointer',
    flexShrink: 0,
    transition: 'opacity 0.15s, background 0.15s',
  },
  '.__P__-ui-chip__remove:hover': {
    opacity: 1,
    background: 'color-mix(in srgb, currentColor 15%, transparent)',
  },
  '.__P__-ui-chip__remove:focus-visible': {
    outline: '2px solid var(--__P__-ring)',
    outlineOffset: '1px',
    opacity: 1,
  },
  '.__P__-ui-chip__remove svg.__P__-ui-icon': { width: '11px', height: '11px' },
  '.__P__-ui-chip--default': {
    background: 'var(--__P__-primary)',
    color: 'var(--__P__-primary-foreground)',
  },
  '.__P__-ui-chip--clickable.__P__-ui-chip--default:hover': {
    background: 'color-mix(in srgb, var(--__P__-primary) 90%, transparent)',
  },
  '.__P__-ui-chip--secondary': {
    background: 'var(--__P__-secondary)',
    color: 'var(--__P__-secondary-foreground)',
  },
  '.__P__-ui-chip--clickable.__P__-ui-chip--secondary:hover': {
    background: 'color-mix(in srgb, var(--__P__-secondary) 82%, var(--__P__-foreground))',
  },
  '.__P__-ui-chip--outline': {
    background: 'transparent',
    borderColor: 'var(--__P__-border)',
    color: 'var(--__P__-foreground)',
  },
  '.__P__-ui-chip--clickable.__P__-ui-chip--outline:hover': {
    background: 'var(--__P__-accent)',
    color: 'var(--__P__-accent-foreground)',
  },
  '.__P__-ui-chip--destructive': {
    background: 'var(--__P__-destructive)',
    color: 'var(--__P__-destructive-foreground)',
  },
  '.__P__-ui-chip--clickable.__P__-ui-chip--destructive:hover': {
    background: 'color-mix(in srgb, var(--__P__-destructive) 88%, transparent)',
  },
  '.__P__-ui-chip--success': tint('--__P__-success'),
  '.__P__-ui-chip--clickable.__P__-ui-chip--success:hover': {
    background: 'color-mix(in srgb, var(--__P__-success) 24%, transparent)',
  },
  '.__P__-ui-chip--warning': tint('--__P__-warning'),
  '.__P__-ui-chip--clickable.__P__-ui-chip--warning:hover': {
    background: 'color-mix(in srgb, var(--__P__-warning) 24%, transparent)',
  },
  '.__P__-ui-chip--active.__P__-ui-chip--outline, .__P__-ui-chip--active.__P__-ui-chip--secondary': {
    background: 'var(--__P__-primary)',
    color: 'var(--__P__-primary-foreground)',
    borderColor: 'var(--__P__-primary)',
  },
  '.__P__-ui-chip--active:not(.__P__-ui-chip--outline):not(.__P__-ui-chip--secondary)': {
    boxShadow: '0 0 0 2px var(--__P__-ring)',
  },
}));
