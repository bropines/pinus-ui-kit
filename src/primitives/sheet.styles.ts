import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { LAYERS } from '../layers';

const slide = (name: string, from: string) => ({
  [`@keyframes ${name}`]: { from: { transform: from }, to: { transform: 'none' } },
});

export const sheetStyles: StyleDef = defineStyles('sheet', 230, css({
  '.__P__-ui-sheet': {
    position: 'fixed',
    zIndex: LAYERS.modal,
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    padding: '24px',
    background: 'var(--__P__-background)',
    color: 'var(--__P__-foreground)',
    boxShadow: 'var(--__P__-shadow)',
    outline: 'none',
    animationDuration: '0.25s',
    animationTimingFunction: 'cubic-bezier(0.32, 0.72, 0, 1)',
  },
  '.__P__-ui-sheet--left, .__P__-ui-sheet--right': { top: 0, bottom: 0, width: '75%', maxWidth: '384px' },
  '.__P__-ui-sheet--left': { left: 0, borderRight: '1px solid var(--__P__-border)', animationName: '__P__-ui-sheet-left' },
  '.__P__-ui-sheet--right': {
    right: 0,
    borderLeft: '1px solid var(--__P__-border)',
    animationName: '__P__-ui-sheet-right',
  },
  '.__P__-ui-sheet--top, .__P__-ui-sheet--bottom': { left: 0, right: 0, maxHeight: 'calc(85 * var(--__P__-vh, 1vh))' },
  '.__P__-ui-sheet--top': { top: 0, borderBottom: '1px solid var(--__P__-border)', animationName: '__P__-ui-sheet-top' },
  '.__P__-ui-sheet--bottom': {
    bottom: 0,
    borderTop: '1px solid var(--__P__-border)',
    borderRadius: 'var(--__P__-radius) var(--__P__-radius) 0 0',
    animationName: '__P__-ui-sheet-bottom',
  },
  ...slide('__P__-ui-sheet-left', 'translateX(-100%)'),
  ...slide('__P__-ui-sheet-right', 'translateX(100%)'),
  ...slide('__P__-ui-sheet-top', 'translateY(-100%)'),
  ...slide('__P__-ui-sheet-bottom', 'translateY(100%)'),
}));

/**
 * Phones: a bottom sheet rides above the on-screen keyboard (`--__P__-kb`, measured from visualViewport on the
 * kit host) and keeps its content clear of the home indicator. Not part of the classic set.
 */
export const sheetMobileStyles: StyleDef = defineStyles('sheet-mobile', 235, css({
  '.__P__-ui-sheet--bottom': {
    bottom: 'var(--__P__-kb, 0px)',
    maxHeight: 'calc(85 * var(--__P__-vh, 1vh) - var(--__P__-kb, 0px))',
    paddingBottom: 'calc(24px + env(safe-area-inset-bottom, 0px))',
  },
}));
