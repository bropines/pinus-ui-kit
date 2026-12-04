import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

const tint = (color: string) => ({
  background: `color-mix(in srgb, var(${color}) 15%, transparent)`,
  color: `var(${color})`,
  borderColor: `color-mix(in srgb, var(${color}) 30%, transparent)`,
});

export const badgeStyles: StyleDef = defineStyles('badge', 190, css({
  '.__P__-ui-badge': {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    padding: '2px 10px',
    border: '1px solid transparent',
    borderRadius: 'calc(var(--__P__-radius) - 2px)',
    fontSize: '12px',
    fontWeight: 600,
    lineHeight: '16px',
    whiteSpace: 'nowrap',
  },
  '.__P__-ui-badge svg.__P__-ui-icon': { width: '12px', height: '12px' },
  '.__P__-ui-badge--default': { background: 'var(--__P__-primary)', color: 'var(--__P__-primary-foreground)' },
  '.__P__-ui-badge--secondary': { background: 'var(--__P__-secondary)', color: 'var(--__P__-secondary-foreground)' },
  '.__P__-ui-badge--outline': { borderColor: 'var(--__P__-border)', color: 'var(--__P__-foreground)' },
  '.__P__-ui-badge--destructive': {
    background: 'var(--__P__-destructive)',
    color: 'var(--__P__-destructive-foreground)',
  },
  '.__P__-ui-badge--success': tint('--__P__-success'),
  '.__P__-ui-badge--warning': tint('--__P__-warning'),
}));
