import { el } from '../core/dom';
import { P } from '../core/config';
import { cx } from '../core/utils';
import { useStyles } from '../core/registry';
import { motionLevel } from '../motion/motion';
import { zoomCanvasStyles } from './viewer.styles';
import { frameLoop, tween, type FrameLoop } from './frames';
import {
  DEFAULT_ZOOM_LIMITS,
  centered,
  clampToBounds,
  easeOutBack,
  easeOutCubic,
  estimateVelocity,
  fitZoom,
  flingStep,
  isAtFit,
  lerp,
  lerpView,
  normalizeTurn,
  pinchView,
  rubberBand,
  rubberView,
  softZoom,
  toContent,
  toView,
  turnPoint,
  turnedSize,
  unturnPoint,
  wheelScale,
  zoomAround,
  type PinchStart,
  type PointerSample,
  type Size,
  type Turn,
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

/** The pictures beside this one, drawn while a sideways swipe drags it (see setNeighbours). */
export interface ZoomNeighbours {
  /** The picture before / after, once it can be drawn (null: there is one, not ready yet). */
  prev?: Drawable | null;
  next?: Drawable | null;
  /** Whether there is a picture on that side at all (default true). Without one the drag resists. */
  hasPrev?: boolean;
  hasNext?: boolean;
}

export interface ZoomCanvasOptions {
  /** Zoom limits (default 0.05–20). */
  limits?: ZoomLimits;
  /** Fit small pictures up to the view instead of showing them at 100% (default false). */
  upscale?: boolean;
  /** Double tap zooms to this multiple of the fitting zoom, or back to fit when zoomed (default 2.5). */
  doubleTapZoom?: number;
  /**
   * Smooth zoom, fling, picture transitions (default true). Reduced motion and
   * setKitMotion('off') always jump; 'subtle' drops the overshoot.
   * Gestures that follow the finger are not animations and work the same either way.
   */
  animate?: boolean;
  /**
   * What the wheel does: 'zoom' around the pointer (default), or 'pan' (a trackpad's two-finger
   * scroll moves the picture). A trackpad pinch (ctrl + wheel) always zooms, following the fingers.
   */
  wheel?: 'zoom' | 'pan';
  /**
   * A sideways swipe at fit size (finger, pen or mouse). Return true if it paged, so the picture
   * does not snap back first. Without it a swipe just snaps back.
   */
  onSwipe?: (direction: 1 | -1) => boolean | void;
  /**
   * A vertical drag at fit size let go far or fast enough, or a pinch well below fit size.
   * Return true if you close (the picture then stays where it was let go, for animateOut).
   * Without it a vertical drag at fit size slides sideways only.
   */
  onDismiss?: () => boolean | void;
  /** While a vertical drag at fit size moves the picture: 0 (in place) to 1 (half the view away). */
  onDismissDrag?: (progress: number) => void;
  /**
   * A tap or click that did not move and was not part of a double tap. `inside`: on the picture.
   * A finger's tap comes 300 ms late, once it is clear no second tap follows.
   */
  onTap?: (x: number, y: number, inside: boolean, pointerType: string) => void;
  /** After every change of zoom or position (gestures once per frame, fit, setView, every frame of an animation). */
  onViewChange?: (view: View) => void;
  /**
   * Draws on top of the picture, in content pixels (the context is already scaled, moved and
   * turned): boxes, highlights, a translation drawn in parts.
   */
  afterDraw?: (ctx: CanvasRenderingContext2D, view: View) => void;
  /**
   * Keep a copy of a big picture scaled down off the main thread (createImageBitmap) and draw that
   * while the picture is at or below fit size, so pan, swipe and close animations stay cheap
   * (default true).
   */
  mipmap?: boolean;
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
   * `upgrade`: the same picture in better quality (the full image after its thumbnail): what is on
   * screen stays where it is, at any zoom, and a running transition finishes first.
   */
  setSource: (source: Drawable | null, options?: { size?: Size; keepView?: boolean; transition?: SourceTransition; upgrade?: boolean }) => void;
  /**
   * Draws `display` instead of the source, stretched over the source's size, so zoom and position
   * mean the same for both (a translated copy at 2x, a filtered version). null shows the source again.
   */
  setDisplay: (display: Drawable | null) => void;
  /** The pictures beside this one, which follow a sideways swipe. Call it again after paging. */
  setNeighbours: (neighbours: ZoomNeighbours | null) => void;
  /** The content size in content pixels (not turned), or null without a source. */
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
  /** Turns the picture by quarter turns (1 clockwise, -1 back), animated. A new source starts unturned. */
  rotate: (quarterTurns: number, options?: AnimateOptions) => void;
  /** Quarter turns clockwise, 0–3. */
  turn: () => Turn;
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
  /** View CSS pixels → content pixels, and back (turns included). */
  toContent: (x: number, y: number) => { x: number; y: number };
  toView: (x: number, y: number) => { x: number; y: number };
  /** Re-reads the view size (it is also watched with ResizeObserver or window resize). */
  resize: () => void;
  redraw: () => void;
  /** Removes listeners and observers, stops animations and frees its own bitmaps. The element stays where you put it. */
  destroy: () => void;
}

type Mode = 'pan' | 'swipe' | 'dismiss';

interface Gesture {
  startX: number;
  startY: number;
  startView: View;
  startTime: number;
  moved: boolean;
  pinched: boolean;
  pinch: PinchStart | null;
  mode: Mode;
  /** The zoom is at (or below) fit when the gesture starts. */
  fromFit: boolean;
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
  turn: Turn;
  view: View;
  alpha: number;
}

type MotionKind = 'view' | 'wheel' | 'fling' | 'transition' | 'exit';

// Durations in ms: short, so the viewer answers at once
const ZOOM_MS = 260;
const WHEEL_MS = 120;
const SETTLE_MS = 280;
const SLIDE_MS = 300;
const FADE_MS = 220;
const APPEAR_MS = 300;
const HERO_MS = 340;
const EXIT_MS = 200;
const HERO_EXIT_MS = 280;
const ROTATE_MS = 320;
/** The space between two pictures while one slides in. */
const SLIDE_GAP = 24;
/** A release slower than this (px/ms) does not fling; faster is capped. */
const FLING_MIN = 0.1;
const FLING_MAX = 5;
/** A drag shorter than this (CSS px) is still a tap. */
const SLOP = 6;
/** Pointer samples kept for the release velocity: enough for 80 ms of a 240 Hz pen. */
const SAMPLES = 32;
const DOUBLE_TAP_MS = 300;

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
 * A canvas view of one picture with pan and zoom: wheel and trackpad pinch, drag, pinch, double
 * tap, a sideways swipe and a vertical dismiss drag at fit size. The canvas holds device pixels
 * (devicePixelRatio), while zoom, position and gestures are all in CSS pixels; only drawing knows
 * about the difference. Pointer input is drawn once per frame; edges and zoom limits resist like a
 * rubber band and spring back; a released pan keeps gliding; new pictures slide or fade in; any
 * input stops an animation where it is.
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
  let turn: Turn = 0;
  let viewSize: Size = { width: 0, height: 0 };
  let view: View = { zoom: 1, x: 0, y: 0 };
  let gesture: Gesture | null = null;
  let lastTap = 0;
  let tapTimer: ReturnType<typeof setTimeout> | undefined;
  let lastPointer = 'mouse';
  let destroyed = false;
  const pointers = new Map<number, { x: number; y: number }>();
  // Where the canvas sits on screen, measured when a gesture starts (never on every move)
  let originX = 0;
  let originY = 0;
  let lastWheel = -Infinity;
  // Release velocity: a ring of reused samples, so a move allocates nothing
  const ring: PointerSample[] = Array.from({ length: SAMPLES }, () => ({ x: 0, y: 0, t: -Infinity }));
  let ringAt = 0;

  // One draw per frame for pointer input
  let frame = 0;
  let dismissProgress = 0;
  let reportedProgress = 0;

  // Animation state: one running motion at a time
  let motion: FrameLoop | null = null;
  let motionKind: MotionKind | null = null;
  let wheelTarget: View | null = null;
  let outgoing: Outgoing | null = null;
  let alpha = 1;
  let clip: Rect | null = null;
  let spin = 0;
  let leaving = false;
  let pendingUpgrade: { source: Drawable; size: Size } | null = null;
  let neighbours: ZoomNeighbours | null = null;
  // A big picture scaled down to about its fit size, drawn while it is shown that small
  let mip: { bitmap: ImageBitmap; of: Drawable; scale: number } | null = null;
  let mipTimer: ReturnType<typeof setTimeout> | undefined;

  const level = () => (options.animate === false ? 'off' : motionLevel(element));
  const animated = () => level() !== 'off';
  /** The spring ease: a small overshoot, none at the 'subtle' motion level. */
  const spring = (t: number, overshoot = 1.1) => (t >= 1 ? 1 : level() === 'subtle' ? easeOutCubic(t) : easeOutBack(t, overshoot));
  const layout = (): Size => (size ? turnedSize(size, turn) : { width: 0, height: 0 });
  const currentFit = () => (size ? fitZoom(layout(), viewSize, options.upscale) : 1);
  const fitted = (): View => centered(layout(), viewSize, currentFit());
  const fullRect = (): Rect => ({ x: 0, y: 0, width: viewSize.width, height: viewSize.height });
  const shownSource = (): Drawable | null => (display && drawable(display) ? display : source);

  function turnTransform(c: CanvasRenderingContext2D, at: Size, t: Turn): void {
    if (t === 1) c.translate(at.height, 0);
    else if (t === 2) c.translate(at.width, at.height);
    else if (t === 3) c.translate(0, at.width);
    if (t) c.rotate((t * Math.PI) / 2);
  }

  function paint(shown: Drawable, at: Size, t: Turn, v: View, opacity: number, own: boolean): void {
    if (!ctx) return;
    ctx.save();
    ctx.scale(canvas.width / (viewSize.width || canvas.width || 1), canvas.height / (viewSize.height || canvas.height || 1));
    if (own && clip) {
      ctx.beginPath();
      ctx.rect(clip.x, clip.y, clip.width, clip.height);
      ctx.clip();
    }
    ctx.globalAlpha = clamp01(opacity);
    if (own && spin) {
      const turned = turnedSize(at, t);
      const cxp = v.x + (turned.width * v.zoom) / 2;
      const cyp = v.y + (turned.height * v.zoom) / 2;
      ctx.translate(cxp, cyp);
      ctx.rotate(spin);
      ctx.translate(-cxp, -cyp);
    }
    ctx.translate(v.x, v.y);
    ctx.scale(v.zoom, v.zoom);
    turnTransform(ctx, at, t);
    ctx.imageSmoothingQuality = 'high';
    // The scaled-down copy while one device pixel shows at least one of its pixels
    const density = canvas.width / (viewSize.width || canvas.width || 1);
    const pic = own && shown === source && mip && mip.of === source && v.zoom * density <= mip.scale * 1.05 ? mip.bitmap : shown;
    ctx.drawImage(pic, 0, 0, at.width, at.height);
    if (own) options.afterDraw?.(ctx, v);
    ctx.restore();
  }

  function paintNeighbours(): void {
    const n = neighbours;
    if (!n || !size || motionKind === 'transition' || leaving || !isAtFit(view.zoom, currentFit())) return;
    const offset = view.x - centered(layout(), viewSize, view.zoom).x;
    if (Math.abs(offset) < 0.5) return;
    const side = offset < 0 ? n.next : n.prev;
    if (!side || !drawable(side)) return;
    const at = naturalSize(side);
    const base = centered(at, viewSize, fitZoom(at, viewSize, options.upscale));
    const shift = offset + (offset < 0 ? 1 : -1) * (viewSize.width + SLIDE_GAP);
    paint(side, at, 0, { ...base, x: base.x + shift }, 1, false);
  }

  function draw(): void {
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    if (!ctx) return;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (outgoing && drawable(outgoing.source) && outgoing.alpha > 0) paint(outgoing.source, outgoing.size, outgoing.turn, outgoing.view, outgoing.alpha, false);
    paintNeighbours();
    if (!source || !size || !drawable(source)) return;
    paint(shownSource() as Drawable, size, turn, view, alpha, true);
  }

  function report(): void {
    options.onViewChange?.(view);
    if (dismissProgress !== reportedProgress) {
      reportedProgress = dismissProgress;
      options.onDismissDrag?.(dismissProgress);
    }
  }

  /** Sets the view and draws it now (API calls, animation frames). */
  function apply(next: View): void {
    view = next;
    draw();
    report();
  }

  /** Sets the view and draws it on the next frame: pointer and wheel input, many events per frame. */
  function applyLater(next: View): void {
    view = next;
    if (!frame) {
      frame = requestAnimationFrame(() => {
        frame = 0;
        draw();
        report();
      });
    }
  }

  /** Stops the running animation where it is; a transition drops the old picture. */
  function stop(): void {
    if (!motion && !outgoing && alpha === 1 && !clip && !spin) return;
    const wasTransition = motionKind === 'transition';
    motion?.cancel();
    motion = null;
    motionKind = null;
    wheelTarget = null;
    const hadExtras = !!outgoing || alpha !== 1 || !!clip || !!spin;
    outgoing = null;
    alpha = 1;
    clip = null;
    spin = 0;
    if (wasTransition && pendingUpgrade) upgradeNow();
    else if (hadExtras) draw();
  }

  function finish(): void {
    motion = null;
    motionKind = null;
    wheelTarget = null;
  }

  /** Glides to `target`, or jumps there with animations off. */
  function animateView(target: View, duration: number, ease: (t: number) => number = spring, kind: MotionKind = 'view'): void {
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
      const next = flingStep(view, v, dt, layout(), viewSize);
      v = next.velocity;
      apply(next.view);
      return Math.hypot(v.x, v.y) > 0.01;
    }, finish);
  }

  function fit(opts: AnimateOptions = {}): void {
    if (!size) return;
    const target = fitted();
    if (opts.animate === false) {
      stop();
      apply(target);
    } else animateView(target, ZOOM_MS);
  }

  function scheduleMip(): void {
    clearTimeout(mipTimer);
    if (options.mipmap === false || typeof createImageBitmap !== 'function') return;
    mipTimer = setTimeout(buildMip, 120);
  }

  function dropMip(): void {
    mip?.bitmap.close();
    mip = null;
  }

  function buildMip(): void {
    const of = source;
    if (destroyed || !of || !size || !('naturalWidth' in of) || !drawable(of) || !viewSize.width) return;
    const density = window.devicePixelRatio || 1;
    // Big enough for fit size in either orientation
    const scale = Math.max(fitZoom(size, viewSize), fitZoom(turnedSize(size, 1), viewSize)) * density;
    if (scale > 0.6) {
      dropMip();
      return;
    }
    if (mip && mip.of === of && Math.abs(mip.scale - scale) / scale < 0.25) return;
    const width = Math.max(1, Math.round(size.width * scale));
    const height = Math.max(1, Math.round(size.height * scale));
    createImageBitmap(of, { resizeWidth: width, resizeHeight: height, resizeQuality: 'high' }).then(
      (bitmap) => {
        if (destroyed || source !== of) {
          bitmap.close();
          return;
        }
        dropMip();
        mip = { bitmap, of, scale: width / (size?.width || width) };
        if (!motion && !gesture) draw();
      },
      () => undefined
    );
  }

  function resize(): void {
    const width = element.clientWidth || viewSize.width;
    const height = element.clientHeight || viewSize.height;
    if (!width || !height) return;
    const wasFit = !!size && isAtFit(view.zoom, currentFit()) && view.zoom >= currentFit() * 0.99;
    const density = window.devicePixelRatio || 1;
    const grew = width !== viewSize.width || height !== viewSize.height;
    // Read before writing: the canvas size below must not force a second layout
    measure();
    viewSize = { width, height };
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    // A picture at fit size stays fitted when the view changes (a rotated phone); a zoomed one stays put.
    // Drawn now: setting the canvas size cleared it, and this frame must not show it empty
    if (wasFit && motionKind !== 'exit' && motionKind !== 'transition' && !gesture) fit({ animate: false });
    else draw();
    if (grew && source) scheduleMip();
  }

  function measure(): void {
    const rect = canvas.getBoundingClientRect();
    originX = rect.left;
    originY = rect.top;
  }

  const localRect = (rect: ScreenRect): Rect => {
    measure();
    return { x: rect.left - originX, y: rect.top - originY, width: rect.width, height: rect.height };
  };

  const ignored = (target: EventTarget | null) => {
    const node = target as Element | null;
    return !!node && node !== canvas && !!node.closest?.(ignore);
  };

  const inside = (x: number, y: number) => {
    const l = layout();
    return x >= view.x && y >= view.y && x <= view.x + l.width * view.zoom && y <= view.y + l.height * view.zoom;
  };

  function sample(x: number, y: number, t: number): void {
    const s = ring[ringAt] as PointerSample;
    s.x = x;
    s.y = y;
    s.t = t;
    ringAt = (ringAt + 1) % SAMPLES;
  }

  function resetSamples(x: number, y: number): void {
    for (const s of ring) s.t = -Infinity;
    sample(x, y, performance.now());
  }

  function velocity(): Velocity {
    const ordered: PointerSample[] = [];
    for (let i = 0; i < SAMPLES; i++) {
      const s = ring[(ringAt + i) % SAMPLES] as PointerSample;
      if (s.t > -Infinity) ordered.push(s);
    }
    return estimateVelocity(ordered, performance.now());
  }

  /** Springs back inside the edges and zoom limits (after a drag or pinch past them). */
  function settle(): boolean {
    if (!size) return false;
    const fitNow = currentFit();
    // At or below fit size: back to fit, centred
    let target = view.zoom <= fitNow * 1.01 ? fitted() : view;
    const zoom = Math.min(limits.max, Math.max(Math.min(fitNow, limits.max), target.zoom));
    if (zoom !== target.zoom) {
      const cxp = viewSize.width / 2;
      const cyp = viewSize.height / 2;
      target = zoomAround(target, zoom, cxp, cyp, { min: zoom, max: zoom });
    }
    target = clampToBounds(target, layout(), viewSize);
    if (sameView(view, target)) return false;
    animateView(target, SETTLE_MS, easeOutCubic);
    return true;
  }

  const onWheel = (event: WheelEvent) => {
    if (!size || leaving) return;
    event.preventDefault();
    const now = performance.now();
    // A stream of wheel events: measure once at its start
    if (now - lastWheel > 300) measure();
    lastWheel = now;
    const x = event.clientX - originX;
    const y = event.clientY - originY;
    const pinch = event.ctrlKey;
    if (options.wheel === 'pan' && !pinch) {
      stop();
      const k = event.deltaMode === 1 ? 40 : event.deltaMode === 2 ? viewSize.height : 1;
      applyLater(clampToBounds({ zoom: view.zoom, x: view.x - event.deltaX * k, y: view.y - event.deltaY * k }, layout(), viewSize));
      return;
    }
    const factor = wheelScale(event.deltaY, event.deltaMode, pinch);
    if (factor === 1) return;
    const notch = !pinch && (factor === 0.85 || factor === 1.15);
    if (notch && animated()) {
      // Notches in a row aim further from the last target instead of queueing up
      const base = motionKind === 'wheel' && wheelTarget ? wheelTarget : view;
      const target = clampToBounds(zoomAround(base, base.zoom * factor, x, y, limits), layout(), viewSize);
      animateView(target, WHEEL_MS, easeOutCubic, 'wheel');
      if (motionKind === 'wheel') wheelTarget = target;
      return;
    }
    // A trackpad pinch or a precise wheel: follow every event, drawn once per frame
    stop();
    applyLater(clampToBounds(zoomAround(view, view.zoom * factor, x, y, limits), layout(), viewSize));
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
    if (!pointers.size) measure();
    const point = { x: event.clientX - originX, y: event.clientY - originY };
    pointers.set(event.pointerId, point);
    if (pointers.size === 1) {
      const fromFit = isAtFit(view.zoom, currentFit());
      gesture = {
        startX: point.x,
        startY: point.y,
        startView: view,
        startTime: Date.now(),
        moved: false,
        pinched: false,
        pinch: null,
        mode: fromFit ? 'swipe' : 'pan',
        fromFit,
      };
      resetSamples(point.x, point.y);
      element.classList.add(`${P}-ui-zoom--grabbing`);
    } else if (pointers.size === 2 && gesture) {
      const [a, b] = [...pointers.values()] as [{ x: number; y: number }, { x: number; y: number }];
      // A swipe or dismiss drag in progress turns into a pinch from where the picture is now
      gesture.pinch = { view, distance: Math.hypot(a.x - b.x, a.y - b.y) || 1, midX: (a.x + b.x) / 2, midY: (a.y + b.y) / 2 };
      gesture.moved = true;
      gesture.pinched = true;
      gesture.mode = 'pan';
      dismissProgress = 0;
    }
  };

  const onMove = (event: PointerEvent) => {
    const point = pointers.get(event.pointerId);
    const g = gesture;
    if (!point || !g) return;
    event.preventDefault();
    point.x = event.clientX - originX;
    point.y = event.clientY - originY;
    if (g.pinch && pointers.size >= 2) {
      let a: { x: number; y: number } | null = null;
      let b: { x: number; y: number } | null = null;
      for (const p of pointers.values()) {
        if (!a) a = p;
        else if (!b) b = p;
      }
      if (!a || !b) return;
      const distance = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      // Past fit size and the zoom limit the pinch resists, and springs back on release
      const raw = g.pinch.view.zoom * (distance / g.pinch.distance);
      const fitNow = currentFit();
      const zoom = softZoom(raw, Math.min(fitNow, limits.max), limits.max);
      applyLater(pinchView(g.pinch, distance, (a.x + b.x) / 2, (a.y + b.y) / 2, { min: zoom, max: zoom }));
      return;
    }
    sample(point.x, point.y, performance.now());
    const dx = point.x - g.startX;
    const dy = point.y - g.startY;
    if (!g.moved) {
      if (Math.abs(dx) <= SLOP && Math.abs(dy) <= SLOP) return;
      g.moved = true;
      clearTimeout(tapTimer);
      // At fit size the first move decides: sideways pages, up or down dismisses
      if (g.mode === 'swipe' && options.onDismiss && Math.abs(dy) > Math.abs(dx)) g.mode = 'dismiss';
    }
    const sv = g.startView;
    if (g.mode === 'pan') {
      applyLater(rubberView({ zoom: sv.zoom, x: sv.x + dx, y: sv.y + dy }, layout(), viewSize));
    } else if (g.mode === 'swipe') {
      // Free towards a picture that exists, resisting where there is none (or no one pages)
      const towards = dx < 0 ? neighbours?.hasNext : neighbours?.hasPrev;
      const free = !!options.onSwipe && towards !== false;
      applyLater({ zoom: sv.zoom, x: sv.x + (free ? dx : rubberBand(dx, viewSize.width || 1)), y: sv.y });
    } else {
      dismissProgress = clamp01(Math.abs(dy) / ((viewSize.height || 1) / 2));
      applyLater({ zoom: sv.zoom, x: sv.x, y: sv.y + dy });
    }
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
      gesture = { ...g, pinch: null, startX: rest.x, startY: rest.y, startView: view, mode: 'pan' };
      resetSamples(rest.x, rest.y);
      return;
    }
    if (pointers.size > 0) return;
    gesture = null;
    element.classList.remove(`${P}-ui-zoom--grabbing`);
    // Whatever input is waiting for the next frame is drawn before anything animates from it
    if (frame) {
      draw();
      report();
    }
    const released = event.type === 'pointerup';
    const fitNow = currentFit();
    if (g.pinched) {
      // Pinched well below fit size: close, like PhotoSwipe
      if (released && g.fromFit && view.zoom < fitNow * 0.7 && options.onDismiss?.()) return;
      settle();
      return;
    }
    if (!g.moved) {
      if (released) tap(point.x, point.y, event.pointerType);
      // A tap that caught a picture mid-slide sends it home
      if (!motion && Math.abs(view.zoom - fitNow) <= fitNow * 0.01 && !sameView(view, fitted())) fit();
      return;
    }
    const v = released ? velocity() : { x: 0, y: 0 };
    if (g.mode === 'pan') {
      if (settle()) return;
      // A zoomed picture let go while moving keeps gliding
      if (released && animated() && Math.hypot(v.x, v.y) > FLING_MIN) fling(v);
      return;
    }
    if (g.mode === 'dismiss') {
      const dy = point.y - g.startY;
      const far = Math.abs(dy) > (viewSize.height || 0) * 0.15 || Math.abs(dy) > 120;
      const flick = Math.abs(v.y) > 0.5 && Math.sign(v.y) === Math.sign(dy) && Math.abs(dy) > 20;
      if (released && (far || flick) && options.onDismiss?.()) return;
      dismissProgress = 0;
      report();
      fit();
      return;
    }
    // A swipe: far enough, quick enough, or flicked, and not pulled back at the end
    const dx = point.x - g.startX;
    const quick = Math.abs(dx) > 60 && Date.now() - g.startTime < 600;
    const far = Math.abs(dx) > (viewSize.width || 0) * 0.3;
    const flick = Math.abs(v.x) > 0.35 && Math.abs(dx) > 20;
    const reversed = Math.abs(v.x) > 0.2 && Math.sign(v.x) !== Math.sign(dx);
    const paged = released && (quick || far || flick) && !reversed && options.onSwipe?.(dx < 0 ? 1 : -1);
    if (!paged) fit();
  };

  function tap(x: number, y: number, pointerType: string): void {
    const on = inside(x, y);
    // The mouse's double click comes as dblclick; a finger's double tap is counted here
    if (pointerType === 'mouse') {
      options.onTap?.(x, y, on, pointerType);
      return;
    }
    const now = Date.now();
    clearTimeout(tapTimer);
    if (now - lastTap < DOUBLE_TAP_MS) {
      lastTap = 0;
      // Double tap: zoom in at the finger, or back to fit when already zoomed
      toggleZoom(x, y);
      return;
    }
    lastTap = now;
    if (options.onTap) {
      tapTimer = setTimeout(() => {
        lastTap = 0;
        options.onTap?.(x, y, on, pointerType);
      }, DOUBLE_TAP_MS);
    }
  }

  function toggleZoom(x: number, y: number): void {
    const fitNow = currentFit();
    if (view.zoom > fitNow * 1.05) fit();
    else animateView(clampToBounds(zoomAround(view, fitNow * (options.doubleTapZoom ?? 2.5), x, y, limits), layout(), viewSize), ZOOM_MS);
  }

  const onDoubleClick = (event: MouseEvent) => {
    if (!size || leaving || lastPointer !== 'mouse') return;
    if (ignored(event.target)) return;
    measure();
    toggleZoom(event.clientX - originX, event.clientY - originY);
  };

  /** Ends a transition on its last frame (`land`), then swaps in a better copy that arrived meanwhile. */
  function transitionDone(land: () => void): void {
    finish();
    outgoing = null;
    alpha = 1;
    clip = null;
    spin = 0;
    land();
    if (pendingUpgrade) upgradeNow();
  }

  function transitionTo(prev: Outgoing | null, target: View, transition: SourceTransition): void {
    if (!size) return;
    if (transition.type === 'slide' && prev) {
      const d = transition.direction;
      const width = viewSize.width + SLIDE_GAP;
      // How far a swipe already carried the old picture: the slide carries on from there
      const prevFit = fitZoom(turnedSize(prev.size, prev.turn), viewSize, options.upscale);
      const already = isAtFit(prev.view.zoom, prevFit) ? prev.view.x - centered(turnedSize(prev.size, prev.turn), viewSize, prev.view.zoom).x : 0;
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
          const s = total * spring(t, 0.7);
          if (outgoing) outgoing.view = { ...oldView, x: oldView.x + s };
          apply({ ...target, x: target.x + startShift + s });
        },
        () => transitionDone(() => apply(target))
      );
      return;
    }
    if (transition.type === 'appear') {
      const from = transition.from ? localRect(transition.from) : null;
      const hero = !!from && from.width > 0 && from.height > 0;
      const shrink = level() === 'subtle' ? 0.97 : 0.92;
      const start = hero ? coverView(layout(), from as Rect) : centered(layout(), viewSize, target.zoom * shrink);
      const full = fullRect();
      alpha = hero ? 1 : 0;
      clip = hero ? (from as Rect) : null;
      apply(start);
      motionKind = 'transition';
      motion = tween(
        hero ? HERO_MS : APPEAR_MS,
        (t) => {
          const e = spring(t, hero ? 0.6 : 1.1);
          if (!hero) alpha = easeOutCubic(t);
          if (clip && from) clip = lerpRect(from, full, clamp01(e));
          apply(lerpView(start, target, e));
        },
        () => transitionDone(() => apply(target))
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
        draw();
      },
      () => transitionDone(draw)
    );
  }

  /** Swaps in the better copy of the same picture, keeping what is on screen where it is. */
  function upgradeNow(): void {
    const next = pendingUpgrade;
    pendingUpgrade = null;
    if (!next || !size || !source) return;
    const oldLayout = layout();
    const wasFit = isAtFit(view.zoom, currentFit()) && view.zoom >= currentFit() * 0.99;
    const prev: Outgoing | null = drawable(source) ? { source, size, turn, view: { ...view }, alpha: 1 } : null;
    source = next.source;
    size = next.size;
    dropMip();
    scheduleMip();
    const newLayout = layout();
    const sameShape = Math.abs(oldLayout.width / (oldLayout.height || 1) - newLayout.width / (newLayout.height || 1)) <= 0.02 * (newLayout.width / (newLayout.height || 1));
    if (!sameShape) {
      // Not the same picture after all (a cropped thumbnail): cross-fade to the full one fitted
      if (prev && animated() && !gesture) transitionTo(prev, fitted(), { type: 'fade' });
      else apply(fitted());
      return;
    }
    const k = oldLayout.width / (newLayout.width || 1);
    const scale = (v: View): View => ({ zoom: v.zoom * k, x: v.x, y: v.y });
    view = scale(view);
    if (gesture) {
      gesture.startView = scale(gesture.startView);
      if (gesture.pinch) gesture.pinch = { ...gesture.pinch, view: scale(gesture.pinch.view) };
      draw();
      return;
    }
    // At fit size the full picture may fit differently (a small original is not upscaled)
    if (wasFit) animateView(fitted(), ZOOM_MS, easeOutCubic);
    else draw();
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
      if (opts.upgrade && next && source && size && !opts.keepView) {
        pendingUpgrade = { source: next, size: opts.size ?? naturalSize(next) };
        // A transition or the closing animation finishes with the copy it started with
        if (motionKind === 'transition' || motionKind === 'exit') return;
        if (motion) {
          motion.cancel();
          finish();
        }
        upgradeNow();
        return;
      }
      pendingUpgrade = null;
      // What is on screen now (mid-transition: where it is) becomes the old picture
      const shown = shownSource();
      const prev: Outgoing | null = shown && size && drawable(shown) ? { source: shown, size, turn, view: { ...view }, alpha: 1 } : null;
      stop();
      source = next;
      display = null;
      dropMip();
      size = next ? (opts.size ?? naturalSize(next)) : null;
      if (!opts.keepView) turn = 0;
      dismissProgress = 0;
      if (!viewSize.width) resize();
      if (next) scheduleMip();
      if (!next || !size || opts.keepView) {
        draw();
        return;
      }
      const target = fitted();
      if (opts.transition && animated() && drawable(next) && !leaving) transitionTo(prev, target, opts.transition);
      else apply(target);
    },
    setDisplay(next) {
      display = next;
      draw();
    },
    setNeighbours(next) {
      neighbours = next;
      // Only a picture pulled aside shows its neighbours
      if (!motion && size && isAtFit(view.zoom, currentFit()) && Math.abs(view.x - centered(layout(), viewSize, view.zoom).x) >= 0.5) draw();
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
    rotate(quarterTurns, opts = {}) {
      const delta = Math.round(quarterTurns);
      if (!size || leaving || !delta) return;
      stop();
      const wasFit = isAtFit(view.zoom, currentFit());
      const before = layout();
      const cxp = view.x + (before.width * view.zoom) / 2;
      const cyp = view.y + (before.height * view.zoom) / 2;
      turn = normalizeTurn(turn + delta);
      const after = layout();
      // The old view in the new orientation: the same centre and zoom, drawn turned back by `spin`
      const start: View = { zoom: view.zoom, x: cxp - (after.width * view.zoom) / 2, y: cyp - (after.height * view.zoom) / 2 };
      const target = wasFit ? fitted() : clampToBounds(start, after, viewSize);
      if (opts.animate === false || !animated()) {
        apply(target);
        return;
      }
      const from = -delta * (Math.PI / 2);
      spin = from;
      apply(start);
      motionKind = 'view';
      motion = tween(
        ROTATE_MS,
        (t) => {
          const e = spring(t, 0.8);
          spin = from * (1 - e);
          apply(lerpView(start, target, e));
        },
        () => {
          finish();
          spin = 0;
          apply(target);
        }
      );
    },
    turn: () => turn,
    atFit: () => isAtFit(view.zoom, currentFit()),
    animating: () => !!motion,
    stopAnimation: stop,
    animateOut(to) {
      stop();
      leaving = true;
      pointers.clear();
      gesture = null;
      clearTimeout(tapTimer);
      if (frame) draw();
      if (!animated() || !source || !size || !drawable(source)) return 0;
      const rect = to ? localRect(to) : null;
      const hero = !!rect && rect.width > 0 && rect.height > 0 && turn === 0;
      const from = view;
      const shrink = level() === 'subtle' ? 0.97 : 0.92;
      const target = hero ? coverView(layout(), rect as Rect) : zoomAround(view, view.zoom * shrink, viewSize.width / 2, viewSize.height / 2, { min: 0, max: Infinity });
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
    toContent: (x, y) => {
      const p = toContent(view, x, y);
      return size ? unturnPoint(size, turn, p.x, p.y) : p;
    },
    toView: (x, y) => {
      const p = size ? turnPoint(size, turn, x, y) : { x, y };
      return toView(view, p.x, p.y);
    },
    resize,
    redraw: draw,
    destroy() {
      destroyed = true;
      motion?.cancel();
      motion = null;
      motionKind = null;
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      clearTimeout(tapTimer);
      clearTimeout(mipTimer);
      dropMip();
      pendingUpgrade = null;
      neighbours = null;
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
