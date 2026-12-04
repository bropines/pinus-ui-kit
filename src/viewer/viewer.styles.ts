import { css } from '../core/css';
import { defineStyles, type StyleDef } from '../core/registry';
import { LAYERS } from '../layers';
import { M } from '../motion/tokens.styles';

// The chrome slides in on the kit's spring; distances shrink with --P-motion ('subtle', 'off').
// The nav arrows are kit buttons: keep their colour transitions too
const chromeIn = `opacity ${M.dur} ${M.out}, transform ${M.slow} ${M.spring}, background-color 0.15s, color 0.15s, border-color 0.15s`;
const lift = (px: number) => `translateY(calc(${px}px * ${M.k}))`;
const side = (px: number) => `translate(calc(${px}px * ${M.k}), -50%)`;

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
    transition: `opacity ${M.dur} linear`,
  },
}));

export const lightboxStyles: StyleDef = defineStyles('lightbox', 465, css({
  '.__P__-ui-lightbox': {
    position: 'fixed',
    inset: 0,
    zIndex: LAYERS.overlay,
    color: 'var(--__P__-foreground)',
    opacity: 0,
    visibility: 'hidden',
    transition: `opacity ${M.dur} ${M.out}, visibility ${M.dur}`,
    outline: 'none',
  },
  // Its own layer, so a drag to close fades it with one opacity write
  '.__P__-ui-lightbox__backdrop': {
    position: 'absolute',
    inset: 0,
    background: 'var(--__P__-overlay)',
    transition: `opacity ${M.dur} ${M.out}`,
  },
  '.__P__-ui-lightbox--open': { opacity: 1, visibility: 'visible' },
  // Closing (or the moment before opening) into a thumbnail: the picture stays, the backdrop goes
  '.__P__-ui-lightbox--hero': { opacity: 1, visibility: 'visible' },
  '.__P__-ui-lightbox--hero .__P__-ui-lightbox__backdrop': { opacity: 0 },
  // A closing viewer takes no input
  '.__P__-ui-lightbox:not(.__P__-ui-lightbox--open)': { pointerEvents: 'none' },
  '.__P__-ui-lightbox [hidden]': { display: 'none !important' },
  '.__P__-ui-lightbox__stage': { position: 'absolute', inset: 0 },
  // Loading: a picture still on screen from before dims; a thumbnail standing in does not
  '.__P__-ui-lightbox--loading:not(.__P__-ui-lightbox--preview) .__P__-ui-zoom__canvas': { opacity: 0.5 },
  '.__P__-ui-lightbox--loading .__P__-ui-lightbox__stage::after': {
    content: '""',
    position: 'absolute',
    top: '50%',
    left: '50%',
    width: '28px',
    height: '28px',
    margin: '-14px 0 0 -14px',
    borderRadius: '50%',
    border: '3px solid var(--__P__-secondary)',
    borderTopColor: 'var(--__P__-foreground)',
    pointerEvents: 'none',
    animation: `__P__-ui-lightbox-spin 0.8s linear infinite, __P__-ui-m-fade-in ${M.dur} ${M.out}`,
  },
  '@keyframes __P__-ui-lightbox-spin': { to: { transform: 'rotate(360deg)' } },
  // A drag to close: the chrome steps aside, the backdrop follows the finger with no lag
  '.__P__-ui-lightbox--dragging .__P__-ui-lightbox__backdrop': { transition: 'none' },
  '.__P__-ui-lightbox__error': {
    position: 'absolute',
    top: '50%',
    left: '50%',
    zIndex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '12px',
    boxSizing: 'border-box',
    maxWidth: 'min(320px, calc(100vw - 32px))',
    padding: '20px 24px',
    // A surface of its own, so it reads over a busy page behind the backdrop
    border: '1px solid var(--__P__-border)',
    borderRadius: 'var(--__P__-radius)',
    background: 'var(--__P__-popover)',
    color: 'var(--__P__-popover-foreground)',
    boxShadow: 'var(--__P__-shadow)',
    transform: 'translate(-50%, -50%)',
    textAlign: 'center',
    font: '500 14px/20px var(--__P__-font, inherit)',
    animation: `__P__-ui-m-pop-in ${M.dur} ${M.spring}`,
  },
  '.__P__-ui-lightbox__error > svg.__P__-ui-icon': { width: '40px', height: '40px', opacity: 0.6 },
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
    transform: lift(-10),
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
  '.__P__-ui-lightbox__nav--prev': { left: 'max(16px, env(safe-area-inset-left))', transform: side(-12) },
  '.__P__-ui-lightbox__nav--next': { right: 'max(16px, env(safe-area-inset-right))', transform: side(12) },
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
    transform: lift(-10),
    transition: chromeIn,
  },
  // Caption and thumbnails along the bottom
  '.__P__-ui-lightbox__bottom': {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 2,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px',
    padding: '0 max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left))',
    pointerEvents: 'none',
    opacity: 0,
    transform: lift(10),
    transition: chromeIn,
  },
  '.__P__-ui-lightbox__caption': {
    maxWidth: 'min(720px, 100%)',
    maxHeight: '30vh',
    overflow: 'auto',
    padding: '6px 12px',
    borderRadius: 'var(--__P__-radius, 8px)',
    background: 'var(--__P__-secondary)',
    color: 'var(--__P__-secondary-foreground)',
    font: '400 13px/19px var(--__P__-font, inherit)',
    textAlign: 'center',
    pointerEvents: 'auto',
  },
  '.__P__-ui-lightbox__thumbs': {
    display: 'flex',
    gap: '6px',
    maxWidth: '100%',
    overflowX: 'auto',
    padding: '4px',
    scrollbarWidth: 'none',
    pointerEvents: 'auto',
  },
  '.__P__-ui-lightbox__thumb': {
    flex: '0 0 auto',
    width: '56px',
    height: '56px',
    padding: 0,
    border: 0,
    borderRadius: '6px',
    overflow: 'hidden',
    background: 'var(--__P__-secondary)',
    cursor: 'pointer',
    opacity: 0.55,
    transition: `opacity ${M.fast} ${M.out}, transform ${M.dur} ${M.spring}, box-shadow ${M.fast}`,
  },
  '.__P__-ui-lightbox__thumb > img': { display: 'block', width: '100%', height: '100%', objectFit: 'cover' },
  '.__P__-ui-lightbox__thumb:hover': { opacity: 0.85 },
  '.__P__-ui-lightbox__thumb:active': { transform: `scale(calc(1 - 0.08 * ${M.k}))` },
  '.__P__-ui-lightbox__thumb:focus-visible': { outline: '2px solid var(--__P__-ring, currentColor)', outlineOffset: '2px' },
  '.__P__-ui-lightbox__thumb[aria-current="true"]': {
    opacity: 1,
    boxShadow: '0 0 0 2px var(--__P__-foreground)',
    transform: `translateY(calc(-2px * ${M.k}))`,
  },
  // Slideshow: a thin bar fills up until the next picture
  '.__P__-ui-lightbox__progress': {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 2,
    height: '3px',
    background: 'var(--__P__-primary)',
    transform: 'scaleX(0)',
    transformOrigin: 'left',
    pointerEvents: 'none',
  },
  '.__P__-ui-lightbox__progress--a': { animation: '__P__-ui-lightbox-fill-a var(--__P__-lightbox-slide, 4s) linear forwards' },
  '.__P__-ui-lightbox__progress--b': { animation: '__P__-ui-lightbox-fill-b var(--__P__-lightbox-slide, 4s) linear forwards' },
  '@keyframes __P__-ui-lightbox-fill-a': { to: { transform: 'scaleX(1)' } },
  '@keyframes __P__-ui-lightbox-fill-b': { to: { transform: 'scaleX(1)' } },
  // For screen readers only: "3 / 12: what it shows"
  '.__P__-ui-lightbox__status': {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  },
  // The chrome slides in just after the backdrop
  '.__P__-ui-lightbox--open .__P__-ui-lightbox__actions, .__P__-ui-lightbox--open .__P__-ui-lightbox__counter, .__P__-ui-lightbox--open .__P__-ui-lightbox__bottom': {
    opacity: 1,
    transform: 'none',
    transitionDelay: '0.06s',
  },
  '.__P__-ui-lightbox--open .__P__-ui-lightbox__nav': { opacity: 1, transform: 'translateY(-50%)', transitionDelay: '0.06s' },
  // Idle while zoomed, hidden by a tap, or dragged to close: the chrome steps aside
  [[':is(.__P__-ui-lightbox--idle, .__P__-ui-lightbox--dragging) .__P__-ui-lightbox__actions', ':is(.__P__-ui-lightbox--idle, .__P__-ui-lightbox--dragging) .__P__-ui-lightbox__counter'].map((s) => `.__P__-ui-lightbox--open${s}`).join(', ')]: {
    opacity: 0,
    transform: lift(-10),
    pointerEvents: 'none',
    transitionDelay: '0s',
  },
  '.__P__-ui-lightbox--open:is(.__P__-ui-lightbox--idle, .__P__-ui-lightbox--dragging) .__P__-ui-lightbox__bottom': {
    opacity: 0,
    transform: lift(10),
    transitionDelay: '0s',
  },
  '.__P__-ui-lightbox--open:is(.__P__-ui-lightbox--idle, .__P__-ui-lightbox--dragging) .__P__-ui-lightbox__bottom > *': { pointerEvents: 'none' },
  '.__P__-ui-lightbox--open:is(.__P__-ui-lightbox--idle, .__P__-ui-lightbox--dragging) .__P__-ui-lightbox__nav': { opacity: 0, pointerEvents: 'none', transitionDelay: '0s' },
  '.__P__-ui-lightbox--open:is(.__P__-ui-lightbox--idle, .__P__-ui-lightbox--dragging) .__P__-ui-lightbox__nav--prev': { transform: side(-12) },
  '.__P__-ui-lightbox--open:is(.__P__-ui-lightbox--idle, .__P__-ui-lightbox--dragging) .__P__-ui-lightbox__nav--next': { transform: side(12) },
  // The counter bumps when it changes
  '.__P__-ui-lightbox__counter--tick-a': { animation: `__P__-ui-lightbox-tick-a 0.28s ${M.spring}` },
  '.__P__-ui-lightbox__counter--tick-b': { animation: `__P__-ui-lightbox-tick-b 0.28s ${M.spring}` },
  '@keyframes __P__-ui-lightbox-tick-a': {
    from: { opacity: 0.4, transform: `translateY(calc(4px * ${M.k})) scale(calc(1 - 0.1 * ${M.k}))` },
    to: { opacity: 1, transform: 'none' },
  },
  '@keyframes __P__-ui-lightbox-tick-b': {
    from: { opacity: 0.4, transform: `translateY(calc(4px * ${M.k})) scale(calc(1 - 0.1 * ${M.k}))` },
    to: { opacity: 1, transform: 'none' },
  },
  // The project's own layer (a settings panel, overlays on the picture): it takes clicks only where it draws
  '.__P__-ui-lightbox__layer': { position: 'absolute', inset: 0, zIndex: 3, pointerEvents: 'none' },
  '.__P__-ui-lightbox__layer > *': { pointerEvents: 'auto' },
  // animate: false, and reduced motion: everything jumps (the spinner still turns)
  '.__P__-ui-lightbox--static, .__P__-ui-lightbox--static :is(.__P__-ui-lightbox__backdrop, .__P__-ui-zoom__canvas, .__P__-ui-lightbox__actions, .__P__-ui-lightbox__nav, .__P__-ui-lightbox__counter, .__P__-ui-lightbox__bottom, .__P__-ui-lightbox__error, .__P__-ui-lightbox__thumb)': {
    transition: 'none',
    animation: 'none',
  },
  '@media (prefers-reduced-motion: reduce)': {
    '.__P__-ui-lightbox, :is(.__P__-ui-lightbox__backdrop, .__P__-ui-zoom__canvas, .__P__-ui-lightbox__actions, .__P__-ui-lightbox__nav, .__P__-ui-lightbox__counter, .__P__-ui-lightbox__bottom, .__P__-ui-lightbox__error, .__P__-ui-lightbox__thumb)': {
      transition: 'none',
      animation: 'none',
    },
  },
}));
