import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { LAYERS } from '../layers';

export const zoomCanvasStyles: StyleDef = defineStyles('zoom-canvas', 460, css({
  '.__P__-ui-zoom': {
    position: 'relative',
    overflow: 'hidden',
    // Every touch gesture is ours: the page underneath must not scroll or zoom
    touchAction: 'none',
    userSelect: 'none',
    WebkitUserSelect: 'none',
    WebkitTouchCallout: 'none',
    cursor: 'grab',
  },
  '.__P__-ui-zoom--grabbing': { cursor: 'grabbing' },
  '.__P__-ui-zoom__canvas': {
    position: 'absolute',
    top: 0,
    left: 0,
    display: 'block',
    transition: 'opacity 0.2s linear',
  },
}));

export const lightboxStyles: StyleDef = defineStyles('lightbox', 465, css({
  '.__P__-ui-lightbox': {
    position: 'fixed',
    inset: 0,
    zIndex: LAYERS.overlay,
    background: 'var(--__P__-overlay)',
    color: 'var(--__P__-foreground)',
    opacity: 0,
    visibility: 'hidden',
    transition: 'opacity 0.2s, visibility 0.2s',
    outline: 'none',
  },
  '.__P__-ui-lightbox--open': { opacity: 1, visibility: 'visible' },
  '.__P__-ui-lightbox [hidden]': { display: 'none !important' },
  '.__P__-ui-lightbox__stage': { position: 'absolute', inset: 0 },
  '.__P__-ui-lightbox--loading .__P__-ui-zoom__canvas': { opacity: 0.5 },
  '.__P__-ui-lightbox__actions': {
    position: 'absolute',
    top: 'max(16px, env(safe-area-inset-top))',
    right: 'max(16px, env(safe-area-inset-right))',
    zIndex: 2,
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: '8px',
  },
  '.__P__-ui-lightbox__actions [data-state="on"]': {
    background: 'var(--__P__-primary)',
    color: 'var(--__P__-primary-foreground)',
  },
  '.__P__-ui-lightbox__nav': {
    position: 'absolute',
    top: '50%',
    zIndex: 2,
    width: '44px',
    height: '72px',
    transform: 'translateY(-50%)',
  },
  '.__P__-ui-lightbox__nav svg.__P__-ui-icon': { width: '24px', height: '24px' },
  '.__P__-ui-lightbox__nav--prev': { left: 'max(16px, env(safe-area-inset-left))' },
  '.__P__-ui-lightbox__nav--next': { right: 'max(16px, env(safe-area-inset-right))' },
  '.__P__-ui-lightbox__counter': {
    position: 'absolute',
    top: 'max(16px, env(safe-area-inset-top))',
    left: 'max(16px, env(safe-area-inset-left))',
    zIndex: 2,
    padding: '4px 10px',
    borderRadius: '999px',
    background: 'var(--__P__-secondary)',
    color: 'var(--__P__-secondary-foreground)',
    font: '500 12px/20px var(--__P__-font, inherit)',
    fontVariantNumeric: 'tabular-nums',
    pointerEvents: 'none',
  },
  // The project's own layer (a settings panel, overlays on the picture): it takes clicks only where it draws
  '.__P__-ui-lightbox__layer': { position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' },
  '.__P__-ui-lightbox__layer > *': { pointerEvents: 'auto' },
  '@media (prefers-reduced-motion: reduce)': {
    '.__P__-ui-lightbox, .__P__-ui-zoom__canvas': { transition: 'none' },
  },
}));
