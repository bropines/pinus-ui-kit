import { el } from '../core/dom';
import { P } from '../core/config';
import { cx, prefersReducedMotion } from '../core/utils';
import { useStyles } from '../core/registry';
import { zoomCanvasStyles } from './viewer.styles';
import { frameLoop, tween, type FrameLoop } from './frames';
import {
  DEFAULT_ZOOM_LIMITS,
  centered,
  easeOutBack,
  easeOutCubic,
  estimateVelocity,
  fitZoom,
  flingStep,
  isAtFit,
  lerp,
  lerpView,
  pinchView,
  toContent,
  toView,
  wheelZoom,
  zoomAround,
  type PinchStart,
  type PointerSample,
  type Size,
  type Velocity,
  type View,
  type ZoomLimits,
} from './viewMath';

/** Anything a 2D canvas can draw. */
export type Drawable = HTMLImageElement | HTMLCanvasElement | ImageBitmap | HTMLVideoElement | OffscreenCanvas | SVGImageElement;

/** A rectangle on screen (client coordinates): a DOMRect, or anything shaped like one. */
export interface ScreenRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/**
 * How a new source replaces the old one (animations on only; otherwise it just appears fitted):
 * `slide` moves the old picture out and the new one in, carrying on from where a swipe left the
 * old one (direction 1: the new one comes from the right); `fade` cross-fades; `appear` scales the
 * picture up into place, or grows it out of `from` (a thumbnail's rect) when given.
 */
export type SourceTransition = { type: 'slide'; direction: 1 | -1 } | { type: 'fade' } | { type: 'appear'; from?: ScreenRect | null };

export interface AnimateOptions {
  /** false jumps instead of animating (default: animate, unless off for the view or reduced motion). */
  animate?: boolean;
}

export interface ZoomCanvasOptions {
  /** Zoom limits (default 0.05–20). */
  limits?: ZoomLimits;
  /** Fit small pictures up to the view instead of showing them at 100% (default false). */
  upscale?: boolean;
  /** Double tap zooms to this multiple of the fitting zoom, or back to fit when zoomed (default 2.5). */
  doubleTapZoom?: number;
  /**
   * Smooth zoom, fling, picture transitions (default true). Reduced motion always jumps.
   * Gestures that follow the finger are not animations and work the same either way.
   */
  animate?: boolean;
  /**
   * A sideways swipe at fit size (touch and pen, not the mouse). Return true if it paged, so the
   * picture does not snap back first. Without it a swipe just snaps back.
   */
  onSwipe?: (direction: 1 | -1) => boolean | void;
  /** After every change of zoom or position (gestures, fit, setView, every frame of an animation). */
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
   * `keepView`. Pass null to clear. `transition` animates the change (see SourceTransition).
   */
  setSource: (source: Drawable | null, options?: { size?: Size; keepView?: boolean; transition?: SourceTransition }) => void;
  /**
   * Draws `display` instead of the source, stretched over the source's size, so zoom and position
   * mean the same for both (a translated copy at 2x, a filtered version). null shows the source again.
   */
  setDisplay: (display: Drawable | null) => void;
  /** The content size in content pixels, or null without a source. */
  contentSize: () => Size | null;
  /** The view as drawn now (mid-animation: where the animation is). */
  getView: () => View;
  /** Jumps to a view (stops any animation). */
  setView: (view: View) => void;
  /** The zoom that fits the content in the view. */
  fitZoom: () => number;
  /** Back to fit size, centred (animated by default). */
  fit: (options?: AnimateOptions) => void;
  /** Zooms keeping the view point (x, y) in place; default: the centre (animated by default). */
  zoomTo: (zoom: number, x?: number, y?: number, options?: AnimateOptions) => void;
  /** Whether the view is at fit size (where a sideways swipe pages). */
  atFit: () => boolean;
  /** Whether an animation (zoom, fling, transition) is running. */
  animating: () => boolean;
  /** Stops a running animation where it is. Any pointer or wheel input does this too. */
  stopAnimation: () => void;
  /**
   * The closing animation: the picture shrinks a little and fades, or flies into `to` (a
   * thumbnail's rect). Input is ignored from then on. Returns its length in ms (0: nothing to animate).
   */
  animateOut: (to?: ScreenRect | null) => number;
  /** View CSS pixels → content pixels, and back. */
  toContent: (x: number, y: number) => { x: number; y: number };
  toView: (x: number, y: number) => { x: number; y: number };
  /** Re-reads the view size (it is also watched with ResizeObserver or window resize). */
  resize: () => void;
  redraw: () => void;
  /** Removes listeners and observers and stops animations. The element stays where you put it. */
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
  samples: PointerSample[];
}

interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The old picture while a transition moves it out. */
interface Outgoing {
  source: Drawable;
  size: Size;
  view: View;
  alpha: number;
}

type MotionKind = 'view' | 'wheel' | 'fling' | 'transition' | 'exit';

// Durations in ms: short, so the viewer answers at once
const ZOOM_MS = 260;
const WHEEL_MS = 120;
const SLIDE_MS = 300;
const FADE_MS = 220;
const APPEAR_MS = 300;
const HERO_MS = 340;
const EXIT_MS = 200;
const HERO_EXIT_MS = 280;
/** The space between two pictures while one slides in. */
const SLIDE_GAP = 24;
/** A release slower than this (px/ms) does not fling; faster is capped. */
const FLING_MIN = 0.1;
const FLING_MAX = 5;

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

const sameView = (a: View, b: View) => Math.abs(a.zoom - b.zoom) < 1e-9 && Math.abs(a.x - b.x) < 0.01 && Math.abs(a.y - b.y) < 0.01;

/** The view where the content covers `rect` and is centred on it, like a cropped thumbnail. */
const coverView = (content: Size, rect: Rect): View => {
  const zoom = Math.max(rect.width / (content.width || 1), rect.height / (content.height || 1));
  return { zoom, x: rect.x + (rect.width - content.width * zoom) / 2, y: rect.y + (rect.height - content.height * zoom) / 2 };
};

const lerpRect = (a: Rect, b: Rect, t: number): Rect => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
  width: lerp(a.width, b.width, t),
  height: lerp(a.height, b.height, t),
});

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/**
 * A canvas view of one picture with pan and zoom: wheel, drag, pinch, double tap, and a sideways
 * swipe at fit size. The canvas holds device pixels (devicePixelRatio), while zoom, position and
 * gestures are all in CSS pixels; only drawing knows about the difference. Zoom changes glide,
 * a released pan keeps gliding, and new pictures slide or fade in; any input stops an animation
 * where it is.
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

  // Animation state: one running motion at a time
  let motion: FrameLoop | null = null;
  let motionKind: MotionKind | null = null;
  let wheelTarget: View | null = null;
  let outgoing: Outgoing | null = null;
  let alpha = 1;
  let clip: Rect | null = null;
  let leaving = false;

  const animated = () => options.animate !== false && !prefersReducedMotion();
  const currentFit = () => (size ? fitZoom(size, viewSize, options.upscale) : 1);
  const fullRect = (): Rect => ({ x: 0, y: 0, width: viewSize.width, height: viewSize.height });
  const shownSource = (): Drawable | null => (display && drawable(display) ? display : source);

  function paint(shown: Drawable, at: Size, v: View, opacity: number, withAfterDraw: boolean, area: Rect | null): void {
    if (!ctx) return;
    ctx.save();
    ctx.scale(canvas.width / (viewSize.width || canvas.width || 1), canvas.height / (viewSize.height || canvas.height || 1));
    if (area) {
      ctx.beginPath();
      ctx.rect(area.x, area.y, area.width, area.height);
      ctx.clip();
    }
    ctx.globalAlpha = clamp01(opacity);
    ctx.translate(v.x, v.y);
    ctx.scale(v.zoom, v.zoom);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(shown, 0, 0, at.width, at.height);
    if (withAfterDraw) options.afterDraw?.(ctx, v);
    ctx.restore();
  }

  function redraw(): void {
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (outgoing && drawable(outgoing.source) && outgoing.alpha > 0) paint(outgoing.source, outgoing.size, outgoing.view, outgoing.alpha, false, null);
    if (!source || !size || !drawable(source)) return;
    paint(shownSource() as Drawable, size, view, alpha, true, clip);
  }

  function apply(next: View): void {
    view = next;
    redraw();
    options.onViewChange?.(view);
  }

  /** Stops the running animation where it is; a transition drops the old picture. */
  function stop(): void {
    if (!motion && !outgoing && alpha === 1 && !clip) return;
    motion?.cancel();
    motion = null;
    motionKind = null;
    wheelTarget = null;
    const hadExtras = !!outgoing || alpha !== 1 || !!clip;
    outgoing = null;
    alpha = 1;
    clip = null;
    if (hadExtras) redraw();
  }

  function finish(): void {
    motion = null;
    motionKind = null;
    wheelTarget = null;
  }

  /** Glides to `target`, or jumps there with animations off. */
  function animateView(target: View, duration: number, ease: (t: number) => number = easeOutBack, kind: MotionKind = 'view'): void {
    stop();
    if (!animated() || sameView(view, target)) {
      apply(target);
      return;
    }
    const from = view;
    motionKind = kind;
    motion = tween(duration, (t) => apply(lerpView(from, target, t >= 1 ? 1 : ease(t))), finish);
  }

  function fling(velocity: Velocity): void {
    stop();
    if (!size) return;
    let v = velocity;
    const speed = Math.hypot(v.x, v.y);
    if (speed > FLING_MAX) v = { x: (v.x / speed) * FLING_MAX, y: (v.y / speed) * FLING_MAX };
    motionKind = 'fling';
    motion = frameLoop((dt) => {
      if (!size) return false;
      const next = flingStep(view, v, dt, size, viewSize);
      v = next.velocity;
      apply(next.view);
      return Math.hypot(v.x, v.y) > 0.01;
    }, finish);
  }

  function fit(opts: AnimateOptions = {}): void {
    if (!size) return;
    const target = centered(size, viewSize, currentFit());
    if (opts.animate === false) {
      stop();
      apply(target);
    } else animateView(target, ZOOM_MS);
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
    if (wasFit && motionKind !== 'exit') fit({ animate: false });
    else redraw();
  }

  const local = (event: { clientX: number; clientY: number }) => {
    const rect = canvas.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };

  const localRect = (rect: ScreenRect): Rect => {
    const own = canvas.getBoundingClientRect();
    return { x: rect.left - own.left, y: rect.top - own.top, width: rect.width, height: rect.height };
  };

  const ignored = (target: EventTarget | null) => {
    const node = target as Element | null;
    return !!node && node !== canvas && !!node.closest?.(ignore);
  };

  const onWheel = (event: WheelEvent) => {
    if (!size || leaving) return;
    event.preventDefault();
    const point = local(event);
    // Notches in a row aim further from the last target instead of queueing up
    const base = motionKind === 'wheel' && wheelTarget ? wheelTarget : view;
    const target = wheelZoom(base, event.deltaY, point.x, point.y, limits);
    animateView(target, WHEEL_MS, easeOutCubic, 'wheel');
    if (motionKind === 'wheel') wheelTarget = target;
  };

  const onDown = (event: PointerEvent) => {
    lastPointer = event.pointerType;
    if (!size || leaving || (event.pointerType === 'mouse' && event.button !== 0)) return;
    if (ignored(event.target)) return;
    event.preventDefault();
    // A new touch catches the picture where it is
    stop();
    try {
      element.setPointerCapture(event.pointerId);
    } catch {
      // a synthetic or already finished pointer
    }
    const point = local(event);
    pointers.set(event.pointerId, point);
    if (pointers.size === 1) {
      gesture = {
        startX: point.x,
        startY: point.y,
        startView: view,
        startTime: Date.now(),
        moved: false,
        pinched: false,
        pinch: null,
        samples: [{ ...point, t: performance.now() }],
      };
      element.classList.add(`${P}-ui-zoom--grabbing`);
    } else if (pointers.size === 2 && gesture) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      gesture.pinch = { view, distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
      gesture.moved = true;
      gesture.pinched = true;
      gesture.samples = [];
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
    const now = performance.now();
    g.samples.push({ ...point, t: now });
    while (g.samples.length > 2 && (g.samples[0] as PointerSample).t < now - 120) g.samples.shift();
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
      gesture = { ...g, pinch: null, startX: rest.x, startY: rest.y, startView: view, samples: [{ ...rest, t: performance.now() }] };
      return;
    }
    if (pointers.size > 0) return;
    gesture = null;
    element.classList.remove(`${P}-ui-zoom--grabbing`);
    const fitNow = currentFit();
    // A zoomed picture let go while moving keeps gliding
    if (event.type === 'pointerup' && g.moved && !isAtFit(view.zoom, fitNow) && animated()) {
      const velocity = estimateVelocity(g.samples, performance.now());
      if (Math.hypot(velocity.x, velocity.y) > FLING_MIN) {
        fling(velocity);
        return;
      }
    }
    if (event.type !== 'pointerup' || event.pointerType === 'mouse') return;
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
    toggleZoom(point.x, point.y);
  };

  function toggleZoom(x: number, y: number): void {
    const fitNow = currentFit();
    if (view.zoom > fitNow * 1.05) fit();
    else animateView(zoomAround(view, fitNow * (options.doubleTapZoom ?? 2.5), x, y, limits), ZOOM_MS);
  }

  // The mouse's double click; a finger's double tap is handled in onUp (browsers also send it dblclick)
  const onDoubleClick = (event: MouseEvent) => {
    if (!size || leaving || lastPointer !== 'mouse') return;
    if (ignored(event.target)) return;
    const point = local(event);
    toggleZoom(point.x, point.y);
  };

  function transitionTo(prev: Outgoing | null, target: View, transition: SourceTransition): void {
    if (!size) return;
    if (transition.type === 'slide' && prev) {
      const d = transition.direction;
      const width = viewSize.width + SLIDE_GAP;
      // How far a swipe already carried the old picture: the slide carries on from there
      const prevFit = fitZoom(prev.size, viewSize, options.upscale);
      const already = isAtFit(prev.view.zoom, prevFit) ? prev.view.x - centered(prev.size, viewSize, prev.view.zoom).x : 0;
      const total = -d * width - already;
      const startShift = already + d * width;
      const duration = SLIDE_MS * Math.min(1, Math.max(0.45, Math.abs(total) / width));
      const oldView = prev.view;
      outgoing = prev;
      apply({ ...target, x: target.x + startShift });
      motionKind = 'transition';
      motion = tween(
        duration,
        (t) => {
          const s = total * (t >= 1 ? 1 : easeOutBack(t, 0.7));
          if (outgoing) outgoing.view = { ...oldView, x: oldView.x + s };
          apply({ ...target, x: target.x + startShift + s });
        },
        () => {
          finish();
          outgoing = null;
          apply(target);
        }
      );
      return;
    }
    if (transition.type === 'appear') {
      const from = transition.from ? localRect(transition.from) : null;
      const hero = !!from && from.width > 0 && from.height > 0;
      const start = hero ? coverView(size, from as Rect) : centered(size, viewSize, target.zoom * 0.92);
      const full = fullRect();
      alpha = hero ? 1 : 0;
      clip = hero ? (from as Rect) : null;
      apply(start);
      motionKind = 'transition';
      motion = tween(
        hero ? HERO_MS : APPEAR_MS,
        (t) => {
          const e = t >= 1 ? 1 : easeOutBack(t, hero ? 0.6 : 1.1);
          if (!hero) alpha = easeOutCubic(t);
          if (clip && from) clip = lerpRect(from, full, clamp01(e));
          apply(lerpView(start, target, e));
        },
        () => {
          finish();
          alpha = 1;
          clip = null;
          apply(target);
        }
      );
      return;
    }
    // A cross-fade (also a slide with nothing to slide away)
    outgoing = prev;
    alpha = 0;
    apply(target);
    motionKind = 'transition';
    motion = tween(
      FADE_MS,
      (t) => {
        const e = easeOutCubic(t);
        alpha = e;
        if (outgoing) outgoing.alpha = 1 - e;
        redraw();
      },
      () => {
        finish();
        outgoing = null;
        alpha = 1;
        redraw();
      }
    );
  }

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
      // What is on screen now (mid-transition: where it is) becomes the old picture
      const shown = shownSource();
      const prev: Outgoing | null = shown && size && drawable(shown) ? { source: shown, size, view: { ...view }, alpha: 1 } : null;
      stop();
      source = next;
      display = null;
      size = next ? (opts.size ?? naturalSize(next)) : null;
      if (!viewSize.width) resize();
      if (!next || !size || opts.keepView) {
        redraw();
        return;
      }
      const target = centered(size, viewSize, currentFit());
      if (opts.transition && animated() && drawable(next) && !leaving) transitionTo(prev, target, opts.transition);
      else apply(target);
    },
    setDisplay(next) {
      display = next;
      redraw();
    },
    contentSize: () => (size ? { ...size } : null),
    getView: () => ({ ...view }),
    setView: (next) => {
      stop();
      apply({ ...next });
    },
    fitZoom: currentFit,
    fit,
    zoomTo(zoom, x = viewSize.width / 2, y = viewSize.height / 2, opts = {}) {
      const target = zoomAround(view, zoom, x, y, limits);
      if (opts.animate === false) {
        stop();
        apply(target);
      } else animateView(target, ZOOM_MS);
    },
    atFit: () => isAtFit(view.zoom, currentFit()),
    animating: () => !!motion,
    stopAnimation: stop,
    animateOut(to) {
      stop();
      leaving = true;
      pointers.clear();
      gesture = null;
      if (!animated() || !source || !size || !drawable(source)) return 0;
      const rect = to ? localRect(to) : null;
      const hero = !!rect && rect.width > 0 && rect.height > 0;
      const from = view;
      const target = hero ? coverView(size, rect as Rect) : zoomAround(view, view.zoom * 0.92, viewSize.width / 2, viewSize.height / 2, { min: 0, max: Infinity });
      const full = fullRect();
      const duration = hero ? HERO_EXIT_MS : EXIT_MS;
      motionKind = 'exit';
      motion = tween(
        duration,
        (t) => {
          const e = easeOutCubic(t);
          if (hero) clip = lerpRect(full, rect as Rect, e);
          else alpha = 1 - e;
          apply(lerpView(from, target, e));
        },
        finish
      );
      return duration;
    },
    toContent: (x, y) => toContent(view, x, y),
    toView: (x, y) => toView(view, x, y),
    resize,
    redraw,
    destroy() {
      motion?.cancel();
      motion = null;
      motionKind = null;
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
