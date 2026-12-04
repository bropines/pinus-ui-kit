import { el } from '../core/dom';
import { P } from '../core/config';
import { cx } from '../core/utils';
import { useStyles } from '../core/registry';
import { zoomCanvasStyles } from './viewer.styles';
import {
  DEFAULT_ZOOM_LIMITS,
  centered,
  fitZoom,
  isAtFit,
  pinchView,
  toContent,
  toView,
  wheelZoom,
  zoomAround,
  type PinchStart,
  type Size,
  type View,
  type ZoomLimits,
} from './viewMath';

/** Anything a 2D canvas can draw. */
export type Drawable = HTMLImageElement | HTMLCanvasElement | ImageBitmap | HTMLVideoElement | OffscreenCanvas | SVGImageElement;

export interface ZoomCanvasOptions {
  /** Zoom limits (default 0.05–20). */
  limits?: ZoomLimits;
  /** Fit small pictures up to the view instead of showing them at 100% (default false). */
  upscale?: boolean;
  /** Double tap zooms to this multiple of the fitting zoom, or back to fit when zoomed (default 2.5). */
  doubleTapZoom?: number;
  /**
   * A sideways swipe at fit size (touch and pen, not the mouse). Return true if it paged, so the
   * picture does not snap back first. Without it a swipe just snaps back.
   */
  onSwipe?: (direction: 1 | -1) => boolean | void;
  /** After every change of zoom or position (gestures, fit, setView). */
  onViewChange?: (view: View) => void;
  /**
   * Draws on top of the picture, in content pixels (the context is already scaled and moved):
   * boxes, highlights, a translation drawn in parts.
   */
  afterDraw?: (ctx: CanvasRenderingContext2D, view: View) => void;
  /**
   * Presses that start on these keep their own clicks and never pan (default: buttons, links,
   * form controls and anything marked `data-<prefix>-viewer-ignore`).
   */
  ignore?: string;
  className?: string;
}

export interface ZoomCanvasHandle {
  /** The view: put it anywhere with a size. The canvas fills it. */
  element: HTMLDivElement;
  canvas: HTMLCanvasElement;
  /**
   * The picture and its size in content pixels (default: its natural size). Fits it unless
   * `keepView`. Pass null to clear.
   */
  setSource: (source: Drawable | null, options?: { size?: Size; keepView?: boolean }) => void;
  /**
   * Draws `display` instead of the source, stretched over the source's size, so zoom and position
   * mean the same for both (a translated copy at 2x, a filtered version). null shows the source again.
   */
  setDisplay: (display: Drawable | null) => void;
  /** The content size in content pixels, or null without a source. */
  contentSize: () => Size | null;
  getView: () => View;
  setView: (view: View) => void;
  /** The zoom that fits the content in the view. */
  fitZoom: () => number;
  /** Back to fit size, centred. */
  fit: () => void;
  /** Zooms keeping the view point (x, y) in place; default: the centre. */
  zoomTo: (zoom: number, x?: number, y?: number) => void;
  /** Whether the view is at fit size (where a sideways swipe pages). */
  atFit: () => boolean;
  /** View CSS pixels → content pixels, and back. */
  toContent: (x: number, y: number) => { x: number; y: number };
  toView: (x: number, y: number) => { x: number; y: number };
  /** Re-reads the view size (it is also watched with ResizeObserver or window resize). */
  resize: () => void;
  redraw: () => void;
  /** Removes listeners and observers. The element stays where you put it. */
  destroy: () => void;
}

interface Gesture {
  startX: number;
  startY: number;
  startView: View;
  startTime: number;
  moved: boolean;
  pinched: boolean;
  pinch: PinchStart | null;
}

// Duck-typed, not instanceof: a userscript sandbox may hand over elements from another realm
const naturalSize = (source: Drawable): Size => {
  if ('naturalWidth' in source) return { width: source.naturalWidth, height: source.naturalHeight };
  if ('videoWidth' in source) return { width: source.videoWidth, height: source.videoHeight };
  const { width, height } = source;
  return typeof width === 'number' && typeof height === 'number'
    ? { width, height }
    : { width: (width as SVGAnimatedLength).baseVal.value, height: (height as SVGAnimatedLength).baseVal.value };
};

// An image still loading, or one that failed, makes drawImage throw
const drawable = (source: Drawable): boolean =>
  !('naturalWidth' in source) || (source.complete && source.naturalWidth > 0);

/**
 * A canvas view of one picture with pan and zoom: wheel, drag, pinch, double tap, and a sideways
 * swipe at fit size. The canvas holds device pixels (devicePixelRatio), while zoom, position and
 * gestures are all in CSS pixels; only drawing knows about the difference.
 */
export function zoomCanvas(options: ZoomCanvasOptions = {}): ZoomCanvasHandle {
  useStyles(zoomCanvasStyles);
  const limits = options.limits ?? DEFAULT_ZOOM_LIMITS;
  const ignore = options.ignore ?? `button, a, input, select, textarea, [contenteditable], [data-${P}-viewer-ignore]`;
  const canvas = el('canvas', { className: `${P}-ui-zoom__canvas` });
  const element = el('div', { className: cx(`${P}-ui-zoom`, options.className) }, [canvas]);
  const ctx = canvas.getContext('2d');

  let source: Drawable | null = null;
  let display: Drawable | null = null;
  let size: Size | null = null;
  let viewSize: Size = { width: 0, height: 0 };
  let view: View = { zoom: 1, x: 0, y: 0 };
  let gesture: Gesture | null = null;
  let lastTap = 0;
  let lastPointer = 'mouse';
  const pointers = new Map<number, { x: number; y: number }>();

  const currentFit = () => (size ? fitZoom(size, viewSize, options.upscale) : 1);

  function redraw(): void {
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!source || !size || !drawable(source)) return;
    const shown = display && drawable(display) ? display : source;
    ctx.save();
    ctx.scale(canvas.width / (viewSize.width || canvas.width || 1), canvas.height / (viewSize.height || canvas.height || 1));
    ctx.translate(view.x, view.y);
    ctx.scale(view.zoom, view.zoom);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(shown, 0, 0, size.width, size.height);
    options.afterDraw?.(ctx, view);
    ctx.restore();
  }

  function apply(next: View): void {
    view = next;
    redraw();
    options.onViewChange?.(view);
  }

  function fit(): void {
    if (!size) return;
    apply(centered(size, viewSize, currentFit()));
  }

  function resize(): void {
    const width = element.clientWidth || viewSize.width;
    const height = element.clientHeight || viewSize.height;
    if (!width || !height) return;
    const wasFit = !!size && isAtFit(view.zoom, currentFit()) && view.zoom >= currentFit() * 0.99;
    const density = window.devicePixelRatio || 1;
    viewSize = { width, height };
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    // A picture at fit size stays fitted when the view changes (a rotated phone); a zoomed one stays put
    if (wasFit) fit();
    else redraw();
  }

  const local = (event: { clientX: number; clientY: number }) => {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const onWheel = (event: WheelEvent) => {
    if (!size) return;
    event.preventDefault();
    const point = local(event);
    apply(wheelZoom(view, event.deltaY, point.x, point.y, limits));
  };

  const onDown = (event: PointerEvent) => {
    lastPointer = event.pointerType;
    if (!size || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const target = event.target as Element | null;
    if (target && target !== canvas && target.closest?.(ignore)) return;
    event.preventDefault();
    try {
      element.setPointerCapture(event.pointerId);
    } catch {
      // a synthetic or already finished pointer
    }
    const point = local(event);
    pointers.set(event.pointerId, point);
    if (pointers.size === 1) {
      gesture = { startX: point.x, startY: point.y, startView: view, startTime: Date.now(), moved: false, pinched: false, pinch: null };
      element.classList.add(`${P}-ui-zoom--grabbing`);
    } else if (pointers.size === 2 && gesture) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      gesture.pinch = { view, distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
      gesture.moved = true;
      gesture.pinched = true;
    }
  };

  const onMove = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId) || !gesture) return;
    event.preventDefault();
    const point = local(event);
    pointers.set(event.pointerId, point);
    const g = gesture;
    if (g.pinch && pointers.size >= 2) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      apply(pinchView(g.pinch, Math.hypot(a.x - b.x, a.y - b.y) || 1, (a.x + b.x) / 2, (a.y + b.y) / 2, limits));
      return;
    }
    const dx = point.x - g.startX;
    const dy = point.y - g.startY;
    if (!g.moved && Math.hypot(dx, dy) > 6) g.moved = true;
    if (!g.moved) return;
    // At fit size a touch drag sideways is a swipe between pictures: the picture follows the finger sideways only
    const swipe = event.pointerType !== 'mouse' && isAtFit(view.zoom, currentFit());
    apply({ zoom: view.zoom, x: g.startView.x + dx, y: g.startView.y + (swipe ? 0 : dy) });
  };

  const onUp = (event: PointerEvent) => {
    const point = pointers.get(event.pointerId);
    if (!point) return;
    pointers.delete(event.pointerId);
    const g = gesture;
    if (!g) return;
    if (pointers.size === 1 && g.pinch) {
      // One finger lifted after a pinch: carry on panning with the other from where it is
      const [rest] = [...pointers.values()] as [{ x: number; y: number }];
      gesture = { ...g, pinch: null, startX: rest.x, startY: rest.y, startView: view };
      return;
    }
    if (pointers.size > 0) return;
    gesture = null;
    element.classList.remove(`${P}-ui-zoom--grabbing`);
    if (event.type !== 'pointerup' || event.pointerType === 'mouse') return;
    const fitNow = currentFit();
    const dx = point.x - g.startX;
    // A swipe counts only when the picture was and still is at fit size, with no pinch on the way
    const atFit = !g.pinched && isAtFit(g.startView.zoom, fitNow) && isAtFit(view.zoom, fitNow);
    if (atFit && g.moved) {
      const paged = Math.abs(dx) > 60 && Date.now() - g.startTime < 600 && options.onSwipe?.(dx < 0 ? 1 : -1);
      if (!paged) fit();
      return;
    }
    if (g.moved) return;
    const now = Date.now();
    if (now - lastTap >= 300) {
      lastTap = now;
      return;
    }
    lastTap = 0;
    // Double tap: zoom in at the finger, or back to fit when already zoomed
    if (view.zoom > fitNow * 1.05) fit();
    else apply(zoomAround(view, fitNow * (options.doubleTapZoom ?? 2.5), point.x, point.y, limits));
  };

  // The mouse's double click; a finger's double tap is handled in onUp (browsers also send it dblclick)
  const onDoubleClick = (event: MouseEvent) => {
    if (!size || lastPointer !== 'mouse') return;
    const target = event.target as Element | null;
    if (target && target !== canvas && target.closest?.(ignore)) return;
    const point = local(event);
    const fitNow = currentFit();
    if (view.zoom > fitNow * 1.05) fit();
    else apply(zoomAround(view, fitNow * (options.doubleTapZoom ?? 2.5), point.x, point.y, limits));
  };

  element.addEventListener('wheel', onWheel, { passive: false });
  element.addEventListener('pointerdown', onDown);
  element.addEventListener('pointermove', onMove);
  element.addEventListener('pointerup', onUp);
  element.addEventListener('pointercancel', onUp);
  element.addEventListener('lostpointercapture', onUp);
  element.addEventListener('dblclick', onDoubleClick);

  // Nothing closes or resets on resize (a hiding address bar fires it): this only re-measures
  let observer: ResizeObserver | null = null;
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(() => resize());
    observer.observe(element);
  } else window.addEventListener('resize', resize);

  return {
    element,
    canvas,
    setSource(next, opts = {}) {
      source = next;
      display = null;
      size = next ? (opts.size ?? naturalSize(next)) : null;
      if (!viewSize.width) resize();
      if (next && !opts.keepView) fit();
      else redraw();
    },
    setDisplay(next) {
      display = next;
      redraw();
    },
    contentSize: () => (size ? { ...size } : null),
    getView: () => ({ ...view }),
    setView: (next) => apply({ ...next }),
    fitZoom: currentFit,
    fit,
    zoomTo(zoom, x = viewSize.width / 2, y = viewSize.height / 2) {
      apply(zoomAround(view, zoom, x, y, limits));
    },
    atFit: () => isAtFit(view.zoom, currentFit()),
    toContent: (x, y) => toContent(view, x, y),
    toView: (x, y) => toView(view, x, y),
    resize,
    redraw,
    destroy() {
      observer?.disconnect();
      window.removeEventListener('resize', resize);
      element.removeEventListener('wheel', onWheel);
      element.removeEventListener('pointerdown', onDown);
      element.removeEventListener('pointermove', onMove);
      element.removeEventListener('pointerup', onUp);
      element.removeEventListener('pointercancel', onUp);
      element.removeEventListener('lostpointercapture', onUp);
      element.removeEventListener('dblclick', onDoubleClick);
      pointers.clear();
    },
  };
}
