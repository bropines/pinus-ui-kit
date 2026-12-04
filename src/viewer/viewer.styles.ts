import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { LAYERS } from '../layers';

// A quick ease-out with a hint of spring for the chrome
const SPRING = 'cubic-bezier(0.34, 1.4, 0.64, 1)';
const OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
// The nav arrows are kit buttons: keep their colour transitions too
const chromeIn = `opacity 0.22s ${OUT}, transform 0.32s ${SPRING}, background-color 0.15s, color 0.15s, border-color 0.15s`;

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
    transition: 'opacity 0.2s, visibility 0.2s, background-color 0.26s',
    outline: 'none',
  },
  '.__P__-ui-lightbox--open': { opacity: 1, visibility: 'visible' },
  // Closing (or the moment before opening) into a thumbnail: the picture stays, the backdrop goes
  '.__P__-ui-lightbox--hero': { opacity: 1, visibility: 'visible', backgroundColor: 'transparent' },
  // A closing viewer takes no input
  '.__P__-ui-lightbox:not(.__P__-ui-lightbox--open)': { pointerEvents: 'none' },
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
    opacity: 0,
    transform: 'translateY(-10px)',
    transition: chromeIn,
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
    opacity: 0,
    transition: chromeIn,
  },
  '.__P__-ui-lightbox__nav svg.__P__-ui-icon': { width: '24px', height: '24px' },
  '.__P__-ui-lightbox__nav--prev': { left: 'max(16px, env(safe-area-inset-left))', transform: 'translate(-12px, -50%)' },
  '.__P__-ui-lightbox__nav--next': { right: 'max(16px, env(safe-area-inset-right))', transform: 'translate(12px, -50%)' },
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
    opacity: 0,
    transform: 'translateY(-10px)',
    transition: chromeIn,
  },
  // The chrome slides in just after the backdrop
  '.__P__-ui-lightbox--open .__P__-ui-lightbox__actions, .__P__-ui-lightbox--open .__P__-ui-lightbox__counter': {
    opacity: 1,
    transform: 'none',
    transitionDelay: '0.06s',
  },
  '.__P__-ui-lightbox--open .__P__-ui-lightbox__nav': { opacity: 1, transform: 'translateY(-50%)', transitionDelay: '0.06s' },
  // Idle while zoomed: the chrome steps aside
  '.__P__-ui-lightbox--open.__P__-ui-lightbox--idle .__P__-ui-lightbox__actions, .__P__-ui-lightbox--open.__P__-ui-lightbox--idle .__P__-ui-lightbox__counter': {
    opacity: 0,
    transform: 'translateY(-10px)',
    pointerEvents: 'none',
    transitionDelay: '0s',
  },
  '.__P__-ui-lightbox--open.__P__-ui-lightbox--idle .__P__-ui-lightbox__nav': { opacity: 0, pointerEvents: 'none', transitionDelay: '0s' },
  '.__P__-ui-lightbox--open.__P__-ui-lightbox--idle .__P__-ui-lightbox__nav--prev': { transform: 'translate(-12px, -50%)' },
  '.__P__-ui-lightbox--open.__P__-ui-lightbox--idle .__P__-ui-lightbox__nav--next': { transform: 'translate(12px, -50%)' },
  // The counter bumps when it changes
  '.__P__-ui-lightbox__counter--tick-a': { animation: `__P__-ui-lightbox-tick-a 0.28s ${SPRING}` },
  '.__P__-ui-lightbox__counter--tick-b': { animation: `__P__-ui-lightbox-tick-b 0.28s ${SPRING}` },
  '@keyframes __P__-ui-lightbox-tick-a': {
    from: { opacity: 0.4, transform: 'translateY(4px) scale(0.9)' },
    to: { opacity: 1, transform: 'none' },
  },
  '@keyframes __P__-ui-lightbox-tick-b': {
    from: { opacity: 0.4, transform: 'translateY(4px) scale(0.9)' },
    to: { opacity: 1, transform: 'none' },
  },
  // The project's own layer (a settings panel, overlays on the picture): it takes clicks only where it draws
  '.__P__-ui-lightbox__layer': { position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' },
  '.__P__-ui-lightbox__layer > *': { pointerEvents: 'auto' },
  // animate: false, and reduced motion: everything jumps
  '.__P__-ui-lightbox--static, .__P__-ui-lightbox--static .__P__-ui-zoom__canvas, .__P__-ui-lightbox--static .__P__-ui-lightbox__actions, .__P__-ui-lightbox--static .__P__-ui-lightbox__nav, .__P__-ui-lightbox--static .__P__-ui-lightbox__counter': {
    transition: 'none',
    animation: 'none',
  },
  '@media (prefers-reduced-motion: reduce)': {
    '.__P__-ui-lightbox, .__P__-ui-zoom__canvas, .__P__-ui-lightbox__actions, .__P__-ui-lightbox__nav, .__P__-ui-lightbox__counter': {
      transition: 'none',
      animation: 'none',
    },
  },
}));
