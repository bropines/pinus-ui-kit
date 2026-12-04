// The arithmetic of a pan-and-zoom view, kept apart from the DOM so it can be tested and reused.
// Everything is in CSS pixels: `zoom` scales content pixels to CSS pixels, and (x, y) is where the
// content's top-left corner sits in the view.

export interface Size {
  width: number;
  height: number;
}

export interface View {
  zoom: number;
  x: number;
  y: number;
}

export interface ZoomLimits {
  min: number;
  max: number;
}

export const DEFAULT_ZOOM_LIMITS: ZoomLimits = { min: 0.05, max: 20 };

/** The zoom that fits the content in the view. Never above 1 unless `upscale`, so small pictures stay sharp. */
export function fitZoom(content: Size, view: Size, upscale = false): number {
  if (content.width <= 0 || content.height <= 0 || view.width <= 0 || view.height <= 0) return 1;
  const fit = Math.min(view.width / content.width, view.height / content.height);
  return upscale ? fit : Math.min(fit, 1);
}

/** The content centred in the view at a given zoom. */
export function centered(content: Size, view: Size, zoom: number): View {
  return { zoom, x: (view.width - content.width * zoom) / 2, y: (view.height - content.height * zoom) / 2 };
}

/** The content fitted and centred. */
export function fitted(content: Size, view: Size, upscale = false): View {
  return centered(content, view, fitZoom(content, view, upscale));
}

export const clampZoom = (zoom: number, limits: ZoomLimits = DEFAULT_ZOOM_LIMITS): number =>
  Math.min(limits.max, Math.max(limits.min, zoom));

/** Zooms to `zoom` keeping the content point under (px, py) where it is. */
export function zoomAround(view: View, zoom: number, px: number, py: number, limits: ZoomLimits = DEFAULT_ZOOM_LIMITS): View {
  const next = clampZoom(zoom, limits);
  const k = next / view.zoom;
  return { zoom: next, x: px - (px - view.x) * k, y: py - (py - view.y) * k };
}

/** One wheel notch: 15% of the current zoom in or out, around the pointer. */
export function wheelZoom(view: View, deltaY: number, px: number, py: number, limits: ZoomLimits = DEFAULT_ZOOM_LIMITS): View {
  if (!deltaY) return view;
  return zoomAround(view, view.zoom * (deltaY > 0 ? 0.85 : 1.15), px, py, limits);
}

export interface PinchStart {
  view: View;
  distance: number;
  midX: number;
  midY: number;
}

/** A pinch: zoom around where the fingers started, then follow their midpoint as it moves. */
export function pinchView(start: PinchStart, distance: number, midX: number, midY: number, limits: ZoomLimits = DEFAULT_ZOOM_LIMITS): View {
  const zoom = clampZoom(start.view.zoom * (distance / (start.distance || 1)), limits);
  const zoomed = zoomAround(start.view, zoom, start.midX, start.midY, { min: zoom, max: zoom });
  return { zoom, x: zoomed.x + (midX - start.midX), y: zoomed.y + (midY - start.midY) };
}

/** At (or within 1% of) the fitting zoom: there a sideways drag pages instead of panning. */
export const isAtFit = (zoom: number, fit: number): boolean => zoom <= fit * 1.01;

/** A view point (CSS pixels from the view's top-left) in content pixels. */
export const toContent = (view: View, x: number, y: number): { x: number; y: number } => ({
  x: (x - view.x) / view.zoom,
  y: (y - view.y) / view.zoom,
});

/** A content point in view CSS pixels. */
export const toView = (view: View, x: number, y: number): { x: number; y: number } => ({
  x: view.x + x * view.zoom,
  y: view.y + y * view.zoom,
});

// ---- Motion: easing, interpolation between views, and fling physics -------------------------

/** Ease-out: fast start, gentle stop. */
export const easeOutCubic = (t: number): number => 1 - (1 - t) ** 3;

/**
 * Ease-out with a small overshoot past the end before settling, like a light spring.
 * `overshoot` 0 is a plain ease-out; the default 1.1 goes about 3% past the target.
 */
export function easeOutBack(t: number, overshoot = 1.1): number {
  const u = t - 1;
  return 1 + (overshoot + 1) * u ** 3 + overshoot * u ** 2;
}

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * The view `t` of the way from `a` to `b` (t may run past 1 for an overshoot). Zoom moves
 * geometrically, so zooming in and out feel equally fast, and the point the two views share stays
 * where it is: an animated zoom around the pointer keeps the content under the pointer still.
 * Views with the same zoom just slide.
 */
export function lerpView(a: View, b: View, t: number): View {
  if (t === 0) return { ...a };
  if (t === 1) return { ...b };
  if (Math.abs(b.zoom - a.zoom) <= 1e-9 * Math.max(a.zoom, b.zoom) || a.zoom <= 0 || b.zoom <= 0) {
    return { zoom: lerp(a.zoom, b.zoom, t), x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t) };
  }
  const zoom = a.zoom * (b.zoom / a.zoom) ** t;
  // The content point that sits at the same view point in both views
  const cx = (a.x - b.x) / (b.zoom - a.zoom);
  const cy = (a.y - b.y) / (b.zoom - a.zoom);
  const px = a.x + cx * a.zoom;
  const py = a.y + cy * a.zoom;
  return { zoom, x: px - cx * zoom, y: py - cy * zoom };
}

export interface PointerSample {
  x: number;
  y: number;
  /** Milliseconds (performance.now()). */
  t: number;
}

export interface Velocity {
  /** CSS pixels per millisecond. */
  x: number;
  y: number;
}

/**
 * The pointer's velocity over the last `span` ms before `now`, from its samples (oldest
 * first). A finger that stopped before lifting has no velocity.
 */
export function estimateVelocity(samples: ReadonlyArray<PointerSample>, now: number, span = 80): Velocity {
  const recent = samples.filter((s) => s.t >= now - span && s.t <= now);
  const first = recent[0];
  const last = recent[recent.length - 1];
  if (!first || !last || last.t - first.t < 1) return { x: 0, y: 0 };
  const dt = last.t - first.t;
  return { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };
}

/**
 * Where the content may glide: a picture wider than the view keeps the view covered, a narrower
 * one stays inside it. Same for height.
 */
export function panBounds(content: Size, view: Size, zoom: number): { minX: number; maxX: number; minY: number; maxY: number } {
  const dx = view.width - content.width * zoom;
  const dy = view.height - content.height * zoom;
  return { minX: Math.min(0, dx), maxX: Math.max(0, dx), minY: Math.min(0, dy), maxY: Math.max(0, dy) };
}

/**
 * One step of a fling: the view moves by the velocity and the velocity decays exponentially
 * (`tau` ms is the time constant; the total glide is about velocity × tau). It never carries the
 * picture further out of `panBounds`: an axis that reaches its edge stops there.
 */
export function flingStep(
  view: View,
  velocity: Velocity,
  dt: number,
  content: Size,
  viewSize: Size,
  tau = 325
): { view: View; velocity: Velocity } {
  const b = panBounds(content, viewSize, view.zoom);
  const decay = Math.exp(-dt / tau);
  // Distance covered while decaying over dt: v × tau × (1 − e^(−dt/tau))
  const axis = (pos: number, v: number, min: number, max: number): [number, number] => {
    let next = pos + v * tau * (1 - decay);
    let nv = v * decay;
    if (v > 0 && next > max) {
      next = Math.max(pos, max);
      nv = 0;
    } else if (v < 0 && next < min) {
      next = Math.min(pos, min);
      nv = 0;
    }
    return [next, nv];
  };
  const [x, vx] = axis(view.x, velocity.x, b.minX, b.maxX);
  const [y, vy] = axis(view.y, velocity.y, b.minY, b.maxY);
  return { view: { zoom: view.zoom, x, y }, velocity: { x: vx, y: vy } };
}

// ---- Edges, rubber band, trackpad wheel and quarter turns ----------------------------------

/**
 * How far something dragged `overshoot` px past an edge actually moves: less and less the further
 * it goes, never more than `dimension` (the iOS rubber band; `c` 0.55 like UIScrollView).
 */
export function rubberBand(overshoot: number, dimension: number, c = 0.55): number {
  if (!overshoot || dimension <= 0) return 0;
  const sign = overshoot < 0 ? -1 : 1;
  const x = Math.abs(overshoot);
  return sign * (1 - 1 / ((x * c) / dimension + 1)) * dimension;
}

/** The view moved back inside `panBounds` (where a released drag springs to). */
export function clampToBounds(view: View, content: Size, viewSize: Size): View {
  const b = panBounds(content, viewSize, view.zoom);
  return { zoom: view.zoom, x: Math.min(b.maxX, Math.max(b.minX, view.x)), y: Math.min(b.maxY, Math.max(b.minY, view.y)) };
}

/** A position dragged past `panBounds` follows the finger with resistance (rubberBand) past the edges. */
export function rubberView(view: View, content: Size, viewSize: Size): View {
  const b = panBounds(content, viewSize, view.zoom);
  const axis = (pos: number, min: number, max: number, dim: number) =>
    pos > max ? max + rubberBand(pos - max, dim) : pos < min ? min + rubberBand(pos - min, dim) : pos;
  return { zoom: view.zoom, x: axis(view.x, b.minX, b.maxX, viewSize.width), y: axis(view.y, b.minY, b.maxY, viewSize.height) };
}

/** A zoom pinched past [min, max] keeps moving, but more and more slowly (the zoom rubber band). */
export function softZoom(zoom: number, min: number, max: number): number {
  if (zoom > max && max > 0) return max * (zoom / max) ** 0.35;
  if (zoom < min && min > 0) return min * (zoom / min) ** 0.5;
  return zoom;
}

/**
 * The zoom factor of one wheel event. A mouse notch (|delta| ≥ 50 px, or line and page modes)
 * zooms 15% like wheelZoom; the small deltas of a precise wheel or a two-finger trackpad scroll
 * zoom in proportion; a trackpad pinch (`ctrlKey` on the wheel event) follows the fingers.
 */
export function wheelScale(deltaY: number, deltaMode = 0, pinch = false): number {
  if (!deltaY) return 1;
  const px = deltaMode === 1 ? deltaY * 40 : deltaMode === 2 ? deltaY * 800 : deltaY;
  if (pinch) return Math.exp(-Math.max(-50, Math.min(50, px)) / 100);
  if (Math.abs(px) >= 50) return px > 0 ? 0.85 : 1.15;
  return 1.15 ** (-px / 50);
}

/** Quarter turns clockwise, 0–3. */
export type Turn = 0 | 1 | 2 | 3;

export const normalizeTurn = (turn: number): Turn => ((((Math.round(turn) % 4) + 4) % 4) as Turn);

/** The size a picture takes on screen after `turn` quarter turns: width and height swap on odd turns. */
export const turnedSize = (size: Size, turn: number): Size =>
  normalizeTurn(turn) % 2 ? { width: size.height, height: size.width } : { width: size.width, height: size.height };

/** A content point → its place in the turned picture (both in content pixels, the turned one from its top-left). */
export function turnPoint(size: Size, turn: number, x: number, y: number): { x: number; y: number } {
  switch (normalizeTurn(turn)) {
    case 1: return { x: size.height - y, y: x };
    case 2: return { x: size.width - x, y: size.height - y };
    case 3: return { x: y, y: size.width - x };
    default: return { x, y };
  }
}

/** The inverse of turnPoint: a point of the turned picture → content pixels. */
export function unturnPoint(size: Size, turn: number, x: number, y: number): { x: number; y: number } {
  switch (normalizeTurn(turn)) {
    case 1: return { x: y, y: size.height - x };
    case 2: return { x: size.width - x, y: size.height - y };
    case 3: return { x: size.width - y, y: x };
    default: return { x, y };
  }
}
