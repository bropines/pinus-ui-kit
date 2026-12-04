import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { M } from '../motion/tokens.styles';
import { pillRules } from '../motion/shared.styles';

/** Segmented control: a radiogroup of buttons with a pill that slides to the chosen one. */
export const segmentedStyles: StyleDef = defineStyles('segmented', 320, css({
  ...pillRules('.__P__-ui-seg', '.__P__-ui-seg__item[aria-checked="true"]'),
  '.__P__-ui-seg': {
    position: 'relative',
    isolation: 'isolate',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '2px',
    maxWidth: '100%',
    height: '36px',
    padding: '4px',
    borderRadius: 'var(--__P__-radius)',
    background: 'var(--__P__-muted)',
    color: 'var(--__P__-muted-foreground)',
  },
  '.__P__-ui-seg--full': { display: 'flex', width: '100%' },
  '.__P__-ui-seg--sm': { height: '32px', padding: '3px' },
  '.__P__-ui-seg__item': {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    flex: '1 0 auto',
    height: '100%',
    padding: '0 12px',
    borderRadius: 'calc(var(--__P__-radius) - 2px)',
    fontSize: '14px',
    fontWeight: 500,
    whiteSpace: 'nowrap',
    WebkitTapHighlightColor: 'transparent',
    transition: `color 0.15s, background-color 0.15s, box-shadow 0.15s, transform ${M.dur} ${M.spring}`,
  },
  '.__P__-ui-seg--sm .__P__-ui-seg__item': { padding: '0 10px', fontSize: '13px' },
  '.__P__-ui-seg__item:hover, .__P__-ui-seg__item[aria-checked="true"]': { color: 'var(--__P__-foreground)' },
  // Before the pill is measured (or where it cannot be), the chosen item carries the look itself
  '.__P__-ui-seg__item[aria-checked="true"]': {
    background: 'var(--__P__-background)',
    boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
  },
  '.__P__-ui-seg__item:active:not(:disabled)': { transform: `scale(calc(1 - 0.05 * ${M.k}))` },
  '.__P__-ui-seg__item:disabled': { opacity: 0.5, pointerEvents: 'none' },
}));
