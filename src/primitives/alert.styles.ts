import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';

const tint = (color: string) => ({
  background: `color-mix(in srgb, var(${color}) 10%, var(--__P__-card))`,
  borderColor: `color-mix(in srgb, var(${color}) 35%, transparent)`,
  color: `var(${color})`,
});

export const alertStyles: StyleDef = defineStyles('alert', 385, css({
  '.__P__-ui-alert': {
    position: 'relative',
    display: 'flex',
    alignItems: 'flex-start',
    gap: '12px',
    padding: '12px 16px',
    border: '1px solid var(--__P__-border)',
    borderRadius: 'var(--__P__-radius)',
    background: 'var(--__P__-card)',
    color: 'var(--__P__-card-foreground)',
    fontSize: '14px',
    lineHeight: '20px',
  },
  '.__P__-ui-alert svg.__P__-ui-alert__icon': {
    width: '16px',
    height: '16px',
    marginTop: '2px',
    flexShrink: 0,
    color: 'currentColor',
  },
  '.__P__-ui-alert__body': {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    flex: 1,
    minWidth: 0,
  },
  '.__P__-ui-alert__title': {
    fontSize: '14px',
    fontWeight: 600,
    lineHeight: '20px',
    letterSpacing: '-0.01em',
  },
  '.__P__-ui-alert__description': {
    fontSize: '13px',
    lineHeight: '19px',
    color: 'var(--__P__-muted-foreground)',
    overflowWrap: 'anywhere',
  },
  '.__P__-ui-alert__action': {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexShrink: 0,
    alignSelf: 'center',
  },
  '.__P__-ui-alert__close': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '24px',
    height: '24px',
    padding: 0,
    margin: '-2px -6px -2px 0',
    border: 'none',
    borderRadius: 'calc(var(--__P__-radius) - 4px)',
    background: 'transparent',
    color: 'currentColor',
    opacity: 0.6,
    cursor: 'pointer',
    flexShrink: 0,
    transition: 'opacity 0.15s, background 0.15s',
  },
  '.__P__-ui-alert__close:hover': {
    opacity: 1,
    background: 'color-mix(in srgb, currentColor 10%, transparent)',
  },
  '.__P__-ui-alert__close:focus-visible': {
    outline: '2px solid var(--__P__-ring)',
    outlineOffset: '2px',
    opacity: 1,
  },
  '.__P__-ui-alert__close svg.__P__-ui-icon': { width: '14px', height: '14px' },
  '.__P__-ui-alert--destructive': tint('--__P__-danger'),
  '.__P__-ui-alert--warning': tint('--__P__-warning'),
  '.__P__-ui-alert--success': tint('--__P__-success'),
  '.__P__-ui-alert--destructive .__P__-ui-alert__description, .__P__-ui-alert--warning .__P__-ui-alert__description, .__P__-ui-alert--success .__P__-ui-alert__description': {
    color: 'color-mix(in srgb, currentColor 82%, var(--__P__-foreground))',
  },
}));
