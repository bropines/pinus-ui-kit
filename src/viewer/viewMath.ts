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
