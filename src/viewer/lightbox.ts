import { el, isElement, isTag, type Child } from '../core/dom';
import { P, kitString, text, type Label } from '../core/config';
import { cx, deepActiveElement } from '../core/utils';
import { useStyles } from '../core/registry';
import { portal } from '../root';
import { dismissable } from '../behaviors/dismissable';
import { trapFocus } from '../behaviors/focusTrap';
import { lockPageScroll } from '../behaviors/modal';
import { button } from '../primitives/button';
import { tooltip } from '../primitives/tooltip';
import { motionLevel } from '../motion/motion';
import { motionTokenStyles } from '../motion/tokens.styles';
import { lightboxStyles } from './viewer.styles';
import { viewerIcon } from './icons';
import { fitZoom, type Size } from './viewMath';
import { zoomCanvas, type Drawable, type ScreenRect, type SourceTransition, type ZoomCanvasHandle, type ZoomCanvasOptions } from './zoomCanvas';

export interface LightboxItem<T = unknown> {
  /** The picture to show (the original). */
  src: string;
  /** Tried when `src` fails, e.g. the site's own link when an API-derived original does not load. */
  fallback?: string;
  /** Anything of the project's: the link it came from, an id. */
  data?: T;
  /**
   * A small copy (the thumbnail's address), drawn at once while `src` loads, then swapped for the
   * original where it stands. Also fills the thumbnails strip.
   */
  thumb?: string;
  /** The original's size, when known: the thumbnail is then drawn at the final size, with no jump. */
  width?: number;
  height?: number;
  /** What the picture shows, for screen readers. */
  alt?: string;
  /** A caption under the picture. */
  caption?: Label;
}

/** The viewer's built-in toolbar buttons (each also adds its keys). */
export type LightboxControl = 'zoom' | 'rotate' | 'fullscreen' | 'slideshow';

/** Texts of the viewer's own controls and states. */
export interface LightboxLabels {
  zoomIn: Label;
  zoomOut: Label;
  rotate: Label;
  fullscreen: Label;
  slideshow: Label;
  retry: Label;
  /** Shown over a picture that did not load (default: the kit string `imageFailed`). */
  failed: Label;
  thumbnails: Label;
  /** "3 / 12", read out on every change (1-based). */
  position: (index: number, count: number) => string;
}

export interface LightboxOptions<T = unknown> {
  items: ReadonlyArray<LightboxItem<T>>;
  /** Where open() starts (default 0). */
  index?: number;
  /** The dialog's accessible name (default: the kit string `viewer`). */
  label?: Label;
  /** Paging past the last picture wraps to the first (default true). */
  loop?: boolean;
  /** Show the "1 / 12" counter (default false). */
  counter?: boolean;
  /** Tooltip texts of the arrows and the close button (default: the labels, with ←, → and Esc). */
  hints?: { previous?: Label; next?: Label; close?: Label };
  /** Texts of the built-in controls, the error state and the screen-reader position. */
  labels?: Partial<LightboxLabels>;
  /**
   * Built-in toolbar buttons, before your actions: 'zoom' (− and +), 'rotate', 'fullscreen' (hidden
   * where the browser has no Fullscreen API) and 'slideshow'. Default none. The zoom keys (+ − 0 1)
   * work without them; R, F and P need their control.
   */
  controls?: ReadonlyArray<LightboxControl>;
  /** Milliseconds per picture in the slideshow (default 4000). */
  slideshowInterval?: number;
  /**
   * The toolbar slot, before the close button: your buttons (download, copy link, translate…).
   * Built on every open; it gets the handle, so the buttons can read `item()` or redraw.
   */
  actions?: (lightbox: LightboxHandle<T>) => Child[];
  /**
   * Your own layer above the picture: a settings panel, marks drawn over the image. It takes
   * clicks only where its children are. Built on every open.
   */
  layer?: (lightbox: LightboxHandle<T>) => Child;
  /** The caption under the picture (default: the item's `caption` text). Return null for none. */
  caption?: (item: LightboxItem<T>, lightbox: LightboxHandle<T>) => Child;
  /** A strip of thumbnails along the bottom, from the items' `thumb` (default false). */
  thumbnails?: boolean;
  /** Pictures loaded ahead on each side of the current one (default 1; 0 turns it off). */
  preload?: number;
  /**
   * A vertical drag at fit size, or a pinch well below it, closes the viewer as the backdrop
   * fades with the drag (default true).
   */
  closeOnSwipe?: boolean;
  /**
   * A mouse click beside the picture closes the viewer; a tap of the finger shows or hides the
   * toolbar instead (default true).
   */
  closeOnBackdrop?: boolean;
  /**
   * Animations: the viewer and its picture grow in, pictures slide between pages, zoom glides,
   * a released pan keeps gliding (default true). Reduced motion and setKitMotion('off') always
   * jump; 'subtle' drops the overshoot.
   */
  animate?: boolean;
  /**
   * Fades the toolbar, arrows and counter out after 2.5 s without pointer movement while the
   * picture is zoomed in; movement, a tap or a key brings them back. Never while focus is on a
   * control or the pointer rests on one (default: on when `animate` is).
   */
  autoHide?: boolean;
  /** Options for the zoom view (limits, upscale, afterDraw…); swiping, dismissing and taps are the lightbox's. */
  view?: Omit<ZoomCanvasOptions, 'onSwipe' | 'onDismiss' | 'onDismissDrag'>;
  /**
   * Keys you handle yourself: return true and the lightbox neither pages nor lets the site see the
   * key. Typing in your layer's fields and moving its sliders is already left alone.
   */
  ownsKey?: (event: KeyboardEvent) => boolean;
  /** A new picture is about to load (paging, open, setItems). Reset what belonged to the last one here. */
  onChange?: (index: number, item: LightboxItem<T>, lightbox: LightboxHandle<T>) => void;
  /** The picture loaded, decoded and is drawn at fit size; `image.src` is the address that worked. */
  onLoad?: (image: HTMLImageElement, item: LightboxItem<T>, lightbox: LightboxHandle<T>) => void;
  /** Neither address loaded. The viewer shows the error with a retry button either way. */
  onError?: (item: LightboxItem<T>, lightbox: LightboxHandle<T>) => void;
  onOpen?: (lightbox: LightboxHandle<T>) => void;
  onClose?: (lightbox: LightboxHandle<T>) => void;
  className?: string;
}

/**
 * Where the picture comes from on screen: a thumbnail element or its rect, or a function giving
 * the one for an index (so closing after paging still flies back to the right thumbnail).
 */
export type LightboxOrigin<T = unknown> =
  | ScreenRect
  | Element
  | ((index: number, item: LightboxItem<T>) => ScreenRect | Element | null | undefined);

export interface LightboxOpenOptions<T = unknown> {
  /**
   * The thumbnail the viewer opens from: the picture grows out of it on open and flies back into
   * it on close while it is still on screen. Without it the picture just scales up a little.
   * An `<img>` here is also drawn at once while the original loads.
   */
  from?: LightboxOrigin<T>;
}

export interface LightboxHandle<T = unknown> {
  /** Opens at `index` (default: the options' index, then 0). Does nothing when already open. */
  open: (index?: number, options?: LightboxOpenOptions<T>) => void;
  close: () => void;
  isOpen: () => boolean;
  /** The current position and item. */
  index: () => number;
  item: () => LightboxItem<T> | undefined;
  items: () => ReadonlyArray<LightboxItem<T>>;
  /** Shows another picture: by index, or a step of -1 / 1 with prev() / next(). */
  go: (index: number) => void;
  prev: () => void;
  next: () => void;
  /** Replaces the list (a gallery that grew) and shows `index` (default: the current one). */
  setItems: (items: ReadonlyArray<LightboxItem<T>>, index?: number) => void;
  /** The picture as loaded, once `loaded()` is true. Its natural size is the content size. */
  image: () => HTMLImageElement | null;
  loaded: () => boolean;
  /**
   * Draws something in place of the picture, stretched over its size (a translated copy at a
   * multiple of it), so zoom and position survive the switch. null shows the picture again.
   */
  setDisplay: (display: Drawable | null) => void;
  /** Zooms in or out by 1.5× around the centre (never below fit size). */
  zoomIn: () => void;
  zoomOut: () => void;
  /** Turns the picture a quarter turn (1 clockwise, -1 back). */
  rotate: (direction?: 1 | -1) => void;
  /** Fullscreen for the whole page, which the viewer covers. Left on close if the viewer entered it. */
  toggleFullscreen: () => void;
  /** The slideshow: pages every `slideshowInterval` ms once a picture is shown. A press on the picture stops it. */
  play: () => void;
  pause: () => void;
  playing: () => boolean;
  /** Loads the current picture again (after an error). */
  retry: () => void;
  /** The pan-and-zoom view (fit, zoomTo, toContent, redraw…). Rebuilt on every open. */
  view: () => ZoomCanvasHandle | null;
  /** The root element while open (role="dialog"), with the toolbar and the layer slot in it. */
  element: () => HTMLDivElement | null;
  toolbar: () => HTMLDivElement | null;
  layer: () => HTMLDivElement | null;
}

/** Marks a toolbar toggle as on or off: the kit colours `[data-state="on"]`, and sets aria-pressed. */
export function setActionState(target: HTMLElement, on: boolean): void {
  target.dataset['state'] = on ? 'on' : 'off';
  target.setAttribute('aria-pressed', String(on));
}

// A key typed into a field, or moving a slider or a select, belongs to that control
function editingKey(event: KeyboardEvent): boolean {
  const first = event.composedPath()[0];
  if (!isElement(first)) return false;
  if (first.closest('textarea, select, [contenteditable=""], [contenteditable="true"]')) return true;
  return first.tagName === 'INPUT' && (first as HTMLInputElement).type !== 'button' && (first as HTMLInputElement).type !== 'checkbox';
}

const DEFAULT_LABELS: Omit<LightboxLabels, 'failed'> = {
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  rotate: 'Rotate',
  fullscreen: 'Fullscreen',
  slideshow: 'Slideshow',
  retry: 'Try again',
  thumbnails: 'Thumbnails',
  position: (index, count) => `${index} / ${count}`,
};

// Up to this long after open, the first picture still grows out of the thumbnail (later it just scales in)
const HERO_WINDOW_MS = 400;
// A picture that loads faster than this never shows the loading state
const LOADING_DELAY_MS = 150;
const IDLE_MS = 2500;
// The pointer restarts the idle timer at most this often
const WAKE_THROTTLE_MS = 200;
const ZOOM_STEP = 1.5;

const swallow = (event: Event) => {
  event.stopPropagation();
  event.stopImmediatePropagation();
};

/** One picture of the list as it loads: the original, and a small copy to show meanwhile. */
interface Entry {
  index: number;
  img: HTMLImageElement;
  state: 'loading' | 'ready' | 'error';
  usedFallback: boolean;
  thumb: HTMLImageElement | null;
}

const ready = (source: HTMLImageElement | null): source is HTMLImageElement => !!source && source.complete && source.naturalWidth > 0;

/**
 * Lets go of an image: no more callbacks, and without a src the browser drops the download and the
 * decoded pixels. One still on the canvas (sliding out, closing) keeps its src and goes with the
 * garbage collector instead.
 */
function release(img: HTMLImageElement | null, drawn = false): void {
  if (!img) return;
  img.onload = img.onerror = null;
  if (!drawn) img.removeAttribute('src');
}

/**
 * A full-screen image viewer on top of the kit's pan-and-zoom canvas: arrows, swipes and keys
 * between pictures, swipe down to close, neighbours loaded and decoded ahead, the thumbnail shown
 * at once, a toolbar slot for your buttons and a layer slot for your own UI. Mounted in the kit
 * root on open() (so it follows fullscreen and site CSS never reaches it) and removed on close();
 * nothing runs while it is closed.
 */
export function lightbox<T = unknown>(options: LightboxOptions<T>): LightboxHandle<T> {
  let items = options.items;
  let index = 0;
  let root: HTMLDivElement | null = null;
  let backdrop: HTMLDivElement | null = null;
  let toolbar: HTMLDivElement | null = null;
  let layer: HTMLDivElement | null = null;
  let counter: HTMLDivElement | null = null;
  let caption: HTMLDivElement | null = null;
  let status: HTMLDivElement | null = null;
  let errorBox: HTMLDivElement | null = null;
  let strip: HTMLDivElement | null = null;
  let progress: HTMLDivElement | null = null;
  let playButton: HTMLButtonElement | null = null;
  let fullscreenButton: HTMLButtonElement | null = null;
  let navs: HTMLElement[] = [];
  let zoom: ZoomCanvasHandle | null = null;
  let image: HTMLImageElement | null = null;
  let loaded = false;
  let opened = false;
  let cleanup: Array<() => void> = [];
  const entries = new Map<number, Entry>();
  // What is drawn now: the entry, and whether it is still its small copy
  let shownEntry: Entry | null = null;
  let previewing = false;
  // The picture drawn before this one, which may still be sliding out: kept through one prune
  let retiring: Entry | null = null;
  // How the next picture comes in: consumed by the first thing drawn for it
  let direction: 1 | -1 | 0 | null = null;
  // Motion state
  let origin: LightboxOrigin<T> | null = null;
  let openedAt = 0;
  let openedTime = 0;
  let appearing = false;
  let swiped = false;
  let loadingTimer: ReturnType<typeof setTimeout> | undefined;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  let slideTimer: ReturnType<typeof setTimeout> | undefined;
  let lastTarget: EventTarget | null = null;
  let lastWake = -Infinity;
  let idle = false;
  let hiddenByTap = false;
  let tick = false;
  let slideTick = false;
  let isPlaying = false;
  let enteredFullscreen = false;
  // A press while a popover from the toolbar or the layer is open only closes that popover
  let pressOverLayer = false;

  const labels = (): LightboxLabels => ({ ...DEFAULT_LABELS, failed: kitString('imageFailed'), ...options.labels });
  const label = (key: Exclude<keyof LightboxLabels, 'position'>) => text(labels()[key]);
  const controls = new Set(options.controls ?? []);
  const animated = () => options.animate !== false && options.view?.animate !== false && motionLevel(root) !== 'off';
  const autoHide = () => options.autoHide ?? (options.animate !== false && options.view?.animate !== false);
  const preloadCount = () => Math.max(0, Math.floor(options.preload ?? 1));

  const wrap = (i: number) => {
    const n = items.length;
    if (!n) return 0;
    return options.loop === false ? Math.min(n - 1, Math.max(0, i)) : ((i % n) + n) % n;
  };

  /** Whether there is a picture `d` steps away from the current one. */
  const reachable = (d: number) => items.length > 1 && (options.loop !== false || (index + d >= 0 && index + d < items.length));

  /** Steps between two indices, the short way round when the list loops. */
  const distance = (a: number, b: number) => {
    const d = Math.abs(a - b);
    return options.loop === false ? d : Math.min(d, items.length - d);
  };

  // The thumbnail's rect for the current picture, if it is still on screen
  function originTarget(): ScreenRect | Element | null {
    const item = items[index];
    if (!origin || !item) return null;
    return (typeof origin === 'function' ? origin(index, item) : index === openedAt ? origin : null) ?? null;
  }

  function originRect(): ScreenRect | null {
    let target = originTarget();
    if (!target) return null;
    if (typeof (target as Element).getBoundingClientRect === 'function') {
      if (!(target as Element).isConnected) return null;
      target = (target as Element).getBoundingClientRect();
    }
    const rect = target as ScreenRect;
    if (!(rect.width > 0 && rect.height > 0)) return null;
    const onScreen = rect.left + rect.width > 0 && rect.top + rect.height > 0 && rect.left < window.innerWidth && rect.top < window.innerHeight;
    return onScreen ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null;
  }

  // ---- Loading: originals, small copies, neighbours ahead, far ones let go ---------------------

  function entry(i: number): Entry {
    const existing = entries.get(i);
    if (existing) return existing;
    const item = items[i] as LightboxItem<T>;
    const img = new Image();
    const e: Entry = { index: i, img, state: 'loading', usedFallback: false, thumb: null };
    entries.set(i, e);
    img.decoding = 'async';
    img.onload = () => {
      if (entries.get(i) !== e) return;
      // Decoded off the main thread before the first draw, so drawing it never stalls a frame
      const done = () => {
        if (entries.get(i) !== e || e.state !== 'loading') return;
        e.state = 'ready';
        if (opened && i === index) present(e);
        else neighboursChanged();
      };
      if (typeof img.decode === 'function') img.decode().then(done, done);
      else done();
    };
    img.onerror = () => {
      if (entries.get(i) !== e) return;
      if (item.fallback && !e.usedFallback && img.src !== item.fallback) {
        e.usedFallback = true;
        img.src = item.fallback;
        return;
      }
      e.state = 'error';
      if (opened && i === index) failed(e);
    };
    img.src = item.src;
    return e;
  }

  /** The page's own thumbnail of picture `i` (the `from` element, or the <img> in it), when it is loaded. */
  function originImage(i: number): HTMLImageElement | null {
    const item = items[i];
    if (!origin || !item) return null;
    const target = typeof origin === 'function' ? origin(i, item) : i === openedAt ? origin : null;
    if (!isElement(target)) return null;
    const img = isTag(target, 'img') ? target : target.querySelector('img');
    return ready(img) ? img : null;
  }

  /** A small copy to draw while the original loads: the page's thumbnail, or the item's `thumb`. */
  function preview(e: Entry): HTMLImageElement | null {
    const own = originImage(e.index);
    if (own) return own;
    const thumb = items[e.index]?.thumb;
    if (!thumb) return null;
    if (!e.thumb) {
      const img = new Image();
      img.decoding = 'async';
      e.thumb = img;
      img.onload = () => {
        if (entries.get(e.index) !== e) return;
        if (opened && e.index === index && e.state === 'loading' && !shownEntry) showPreview(e, img);
        else neighboursChanged();
      };
      img.onerror = () => undefined;
      img.src = thumb;
    }
    return ready(e.thumb) ? e.thumb : null;
  }

  /** Loads the neighbours ahead and lets go of far pictures, except `keep` (the one sliding out). */
  function preload(keep: Entry | null = retiring): void {
    for (let d = 1; d <= preloadCount(); d++) {
      // The original, and its small copy so a swipe has something to show even before that is in
      for (const side of [1, -1]) if (reachable(side * d)) preview(entry(wrap(index + side * d)));
    }
    // Keep one more on each side, let go of the rest
    for (const [i, e] of entries) {
      if (distance(i, index) > preloadCount() + 1 && e !== keep) {
        release(e.img);
        release(e.thumb);
        entries.delete(i);
      }
    }
  }

  /** Lets go of every picture; the one on screen keeps its src while it may still be drawn. */
  function releaseAll(): void {
    for (const e of entries.values()) {
      const drawn = e === shownEntry || e === retiring;
      release(e.img, drawn && !previewing);
      release(e.thumb, drawn);
    }
    entries.clear();
    shownEntry = null;
    retiring = null;
  }

  /** What to draw beside the current picture while a swipe drags it. */
  function neighbour(d: 1 | -1): Drawable | null {
    if (!reachable(d)) return null;
    const e = entries.get(wrap(index + d));
    if (!e) return null;
    if (e.state === 'ready') return e.img;
    return ready(e.thumb) ? e.thumb : null;
  }

  function neighboursChanged(): void {
    if (!opened || !zoom) return;
    zoom.setNeighbours({ prev: neighbour(-1), next: neighbour(1), hasPrev: reachable(-1), hasNext: reachable(1) });
  }

  function transitionFor(): SourceTransition | undefined {
    const d = direction;
    direction = null;
    if (appearing) {
      appearing = false;
      return { type: 'appear', from: performance.now() - openedTime < HERO_WINDOW_MS ? originRect() : null };
    }
    if (d === 1 || d === -1) return { type: 'slide', direction: d };
    if (d === 0) return { type: 'fade' };
    return undefined;
  }

  function stopLoading(): void {
    clearTimeout(loadingTimer);
    root?.classList.remove(`${P}-ui-lightbox--loading`);
  }

  function showPreview(e: Entry, thumb: HTMLImageElement): void {
    if (!zoom || !root) return;
    const item = items[e.index];
    // At the original's size when known; else as big as fit size would show the original
    let size: Size = { width: thumb.naturalWidth, height: thumb.naturalHeight };
    if (item?.width && item.height) size = { width: item.width, height: item.height };
    else {
      // The view's size from the canvas's own pixel size: no layout read
      const density = window.devicePixelRatio || 1;
      // (sized once the view was measured: until then the canvas has its default 300 × 150)
      const measured = !!zoom.canvas.style.width;
      const k = measured ? Math.max(1, fitZoom(size, { width: zoom.canvas.width / density, height: zoom.canvas.height / density }, true)) : 1;
      size = { width: size.width * k, height: size.height * k };
    }
    shownEntry = e;
    previewing = true;
    root.classList.add(`${P}-ui-lightbox--preview`);
    const transition = transitionFor();
    zoom.setSource(thumb, transition ? { size, transition } : { size });
  }

  function present(e: Entry): void {
    if (!zoom || !root) return;
    const item = items[e.index] as LightboxItem<T>;
    loaded = true;
    stopLoading();
    root.classList.remove(`${P}-ui-lightbox--preview`);
    if (shownEntry === e && previewing) zoom.setSource(e.img, { upgrade: true });
    else {
      const transition = transitionFor();
      zoom.setSource(e.img, transition ? { transition } : {});
    }
    shownEntry = e;
    previewing = false;
    options.onLoad?.(e.img, item, handle);
    preload();
    neighboursChanged();
    scheduleSlide();
  }

  function failed(e: Entry): void {
    if (!zoom || !root || !errorBox) return;
    const item = items[e.index] as LightboxItem<T>;
    stopLoading();
    loaded = false;
    shownEntry = null;
    previewing = false;
    direction = null;
    appearing = false;
    zoom.setSource(null);
    root.classList.remove(`${P}-ui-lightbox--preview`);
    root.classList.add(`${P}-ui-lightbox--error`);
    errorBox.hidden = false;
    const message = errorBox.firstElementChild?.nextElementSibling;
    if (message) message.textContent = label('failed');
    options.onError?.(item, handle);
    preload();
    neighboursChanged();
    if (isPlaying) scheduleSlide();
  }

  // ---- Showing a picture ----------------------------------------------------------------------

  function setCounter(): void {
    if (!counter) return;
    const next = `${index + 1} / ${items.length}`;
    if (counter.textContent && counter.textContent !== next && animated()) {
      // Two identical animations under two names restart it without a reflow
      tick = !tick;
      counter.classList.remove(`${P}-ui-lightbox__counter--tick-a`, `${P}-ui-lightbox__counter--tick-b`);
      counter.classList.add(`${P}-ui-lightbox__counter--tick-${tick ? 'a' : 'b'}`);
    }
    counter.textContent = next;
  }

  function describe(item: LightboxItem<T>): void {
    const position = labels().position(index + 1, items.length);
    const words = item.alt ?? (item.caption ? text(item.caption) : '');
    zoom?.canvas.setAttribute('aria-label', words ? `${words} (${position})` : position);
    if (status) status.textContent = words ? `${position}: ${words}` : position;
    if (caption) {
      const own = options.caption ? options.caption(item, handle) : item.caption ? text(item.caption) : null;
      caption.replaceChildren(...(own == null || own === false ? [] : [own]));
      caption.hidden = !caption.firstChild;
    }
    if (strip) {
      for (const thumb of strip.children) thumb.removeAttribute('aria-current');
      const active = strip.children[index] as HTMLElement | undefined;
      if (active) {
        active.setAttribute('aria-current', 'true');
        // Keep the active thumbnail in the middle: measured next frame, not right after these writes
        const row = strip;
        requestAnimationFrame(() => {
          if (!opened || row !== strip || typeof row.scrollTo !== 'function') return;
          row.scrollTo({ left: active.offsetLeft - (row.clientWidth - active.offsetWidth) / 2, behavior: animated() ? 'smooth' : 'auto' });
        });
      }
    }
  }

  /** `next`: how the new picture comes in (1 from the right, -1 from the left, 0 fades, null just appears). */
  function show(next: 1 | -1 | 0 | null = null): void {
    const item = items[index];
    if (!item || !root || !zoom) return;
    setCounter();
    // One picture has nowhere to page to; a list that grew (setItems) gets its arrows back
    for (const nav of navs) nav.hidden = items.length < 2;
    if (counter) counter.hidden = items.length < 2;
    root.classList.remove(`${P}-ui-lightbox--error`);
    if (errorBox) errorBox.hidden = true;
    clearTimeout(slideTimer);
    options.onChange?.(index, item, handle);
    describe(item);
    direction = next;
    // A late load of the last picture can never land on this one: each picture has its own entry
    const e = entry(index);
    image = e.img;
    loaded = false;
    if (shownEntry && shownEntry !== e) retiring = shownEntry;
    shownEntry = null;
    previewing = false;
    const wasSwiped = swiped;
    swiped = false;
    stopLoading();
    if (e.state === 'ready') {
      present(e);
      return;
    }
    if (e.state === 'error') {
      failed(e);
      return;
    }
    const thumb = preview(e);
    if (thumb) showPreview(e, thumb);
    if (animated()) {
      // The old picture stays until the new one can be drawn; show the loading state only if
      // that takes a while, and bring a swiped-away one back to the middle meanwhile
      loadingTimer = setTimeout(() => {
        if (e.img !== image || loaded || !opened) return;
        root?.classList.add(`${P}-ui-lightbox--loading`);
        if (wasSwiped && !shownEntry) zoom?.fit();
      }, LOADING_DELAY_MS);
    } else root.classList.add(`${P}-ui-lightbox--loading`);
    neighboursChanged();
  }

  function go(next: number, dir?: 1 | -1): void {
    if (!opened || !items.length) return;
    const target = wrap(next);
    if (target === index && image) return;
    const from = index;
    index = target;
    show(dir ?? (target > from ? 1 : -1));
  }

  const step = (dir: 1 | -1): boolean => {
    if (!reachable(dir)) return false;
    go(index + dir, dir);
    return true;
  };

  // ---- Chrome: idle fade, tap toggle, slideshow, fullscreen -----------------------------------

  function setIdle(on: boolean): void {
    if (!root || idle === on) return;
    idle = on;
    root.classList.toggle(`${P}-ui-lightbox--idle`, on);
  }

  // Chrome that fades away while you look at a zoomed picture
  function wake(event?: Event): void {
    if (!root) return;
    if (event && event.type !== 'keydown') {
      // A finger has no hover: its taps show and hide the chrome instead
      if ((event as PointerEvent).pointerType === 'touch') return;
      lastTarget = event.target;
    }
    const now = performance.now();
    if (!idle && now - lastWake < WAKE_THROTTLE_MS) return;
    lastWake = now;
    hiddenByTap = false;
    setIdle(false);
    clearTimeout(idleTimer);
    if (autoHide() && opened) idleTimer = setTimeout(sleep, IDLE_MS);
  }

  function sleep(): void {
    if (!opened || !root || !zoom || zoom.atFit()) return;
    // Focus on a control, a popover from the toolbar or the layer: keep everything in view
    const active = deepActiveElement();
    if (active && active !== root && !zoom.element.contains(active)) return;
    const over = lastTarget as Node | null;
    if (over && (toolbar?.contains(over) || layer?.contains(over) || counter?.contains(over) || strip?.contains(over) || navs.some((n) => n.contains(over)))) return;
    setIdle(true);
  }

  function onTap(inside: boolean, pointerType: string): void {
    if (!opened) return;
    if (pointerType === 'mouse') {
      if (!inside && options.closeOnBackdrop !== false && !pressOverLayer) handle.close();
      return;
    }
    hiddenByTap = !idle;
    setIdle(!idle);
  }

  function onDismissDrag(amount: number): void {
    if (!root || !backdrop) return;
    root.classList.toggle(`${P}-ui-lightbox--dragging`, amount > 0);
    if (amount > 0) backdrop.style.setProperty('opacity', String(1 - amount * 0.85));
    else backdrop.style.removeProperty('opacity');
  }

  function scheduleSlide(): void {
    clearTimeout(slideTimer);
    if (!isPlaying || !opened) return;
    const ms = Math.max(500, options.slideshowInterval ?? 4000);
    if (progress) {
      progress.style.setProperty(`--${P}-lightbox-slide`, `${ms}ms`);
      slideTick = !slideTick;
      progress.classList.remove(`${P}-ui-lightbox__progress--a`, `${P}-ui-lightbox__progress--b`);
      progress.classList.add(`${P}-ui-lightbox__progress--${slideTick ? 'a' : 'b'}`);
    }
    slideTimer = setTimeout(() => {
      if (!step(1)) setPlaying(false);
    }, ms);
  }

  function setPlaying(on: boolean): void {
    const next = on && items.length > 1 && opened;
    if (next === isPlaying) return;
    isPlaying = next;
    root?.classList.toggle(`${P}-ui-lightbox--playing`, next);
    if (playButton) {
      setActionState(playButton, next);
      playButton.querySelector('svg')?.replaceWith(viewerIcon(next ? 'pause' : 'play'));
    }
    if (!next) {
      clearTimeout(slideTimer);
      progress?.classList.remove(`${P}-ui-lightbox__progress--a`, `${P}-ui-lightbox__progress--b`);
    } else if (loaded || root?.classList.contains(`${P}-ui-lightbox--error`)) scheduleSlide();
  }

  const fullscreenElement = () => (document as Document & { webkitFullscreenElement?: Element | null }).fullscreenElement ?? null;
  const fullscreenSupported = () => typeof document.documentElement.requestFullscreen === 'function' && document.fullscreenEnabled !== false;

  function syncFullscreen(): void {
    if (!fullscreenButton) return;
    const on = !!fullscreenElement();
    if (fullscreenButton.dataset['state'] === (on ? 'on' : 'off')) return;
    setActionState(fullscreenButton, on);
    fullscreenButton.querySelector('svg')?.replaceWith(viewerIcon(on ? 'minimize' : 'maximize'));
  }

  function toggleFullscreen(): void {
    if (!opened || !fullscreenSupported()) return;
    if (fullscreenElement()) {
      enteredFullscreen = false;
      document.exitFullscreen?.().catch(() => undefined);
      return;
    }
    // The whole page: the kit host lives in it, and the viewer covers it
    document.documentElement.requestFullscreen().then(
      () => {
        enteredFullscreen = true;
      },
      () => undefined
    );
  }

  function zoomBy(factor: number): void {
    if (!zoom || !zoom.contentSize()) return;
    const fit = zoom.fitZoom();
    const next = zoom.getView().zoom * factor;
    if (factor < 1 && next <= fit * 1.01) zoom.fit();
    else zoom.zoomTo(next);
  }

  function onKey(event: KeyboardEvent): void {
    if (!opened || event.key === 'Escape') return;
    wake(event);
    // Keys inside the project's layer (its sliders and fields), or ones it claims: keep them from
    // the site, which might page on ArrowRight, but leave the control its default action
    if ((layer && event.composedPath().includes(layer)) || editingKey(event) || options.ownsKey?.(event)) {
      swallow(event);
      return;
    }
    const k = event.key;
    let done = true;
    if (k === 'ArrowLeft' || k === 'ArrowRight') step(k === 'ArrowLeft' ? -1 : 1);
    else if (event.ctrlKey || event.metaKey || event.altKey) done = false;
    else if (k === 'Home' || k === 'End') go(k === 'Home' ? 0 : items.length - 1);
    else if (k === '+' || k === '=') zoomBy(ZOOM_STEP);
    else if (k === '-' || k === '_') zoomBy(1 / ZOOM_STEP);
    else if (k === '0') zoom?.fit();
    else if (k === '1') zoom?.zoomTo(1);
    else if ((k === 'r' || k === 'R') && controls.has('rotate')) zoom?.rotate(event.shiftKey ? -1 : 1);
    else if ((k === 'f' || k === 'F') && controls.has('fullscreen')) toggleFullscreen();
    else if ((k === 'p' || k === 'P') && controls.has('slideshow')) setPlaying(!isPlaying);
    else done = false;
    if (!done) return;
    event.preventDefault();
    swallow(event);
  }

  // ---- Building ---------------------------------------------------------------------------------

  function control(icon: string, name: string, hint: string, onClick: () => void, extra = ''): HTMLButtonElement {
    return tooltip(
      button({ icon: viewerIcon(icon), variant: 'secondary', size: 'icon', ariaLabel: name, className: cx(`${P}-ui-lightbox__control`, extra), onClick }),
      { text: hint, side: 'bottom' }
    );
  }

  function builtins(): HTMLButtonElement[] {
    const out: HTMLButtonElement[] = [];
    if (controls.has('zoom')) {
      out.push(control('zoom-out', label('zoomOut'), `${label('zoomOut')} (−)`, () => zoomBy(1 / ZOOM_STEP)));
      out.push(control('zoom-in', label('zoomIn'), `${label('zoomIn')} (+)`, () => zoomBy(ZOOM_STEP)));
    }
    if (controls.has('rotate')) out.push(control('rotate-cw', label('rotate'), `${label('rotate')} (R)`, () => zoom?.rotate(1)));
    if (controls.has('slideshow')) {
      playButton = control('play', label('slideshow'), `${label('slideshow')} (P)`, () => setPlaying(!isPlaying));
      setActionState(playButton, false);
      out.push(playButton);
    }
    if (controls.has('fullscreen') && fullscreenSupported()) {
      fullscreenButton = control('maximize', label('fullscreen'), `${label('fullscreen')} (F)`, toggleFullscreen);
      setActionState(fullscreenButton, false);
      out.push(fullscreenButton);
    }
    return out;
  }

  function buildStrip(): void {
    if (!strip) return;
    strip.replaceChildren(
      ...items.map((item, i) => {
        const thumb = el('button', { type: 'button', className: `${P}-ui-lightbox__thumb` }, [
          item.thumb ? el('img', { src: item.thumb, alt: '', loading: 'lazy', decoding: 'async', draggable: false }) : null,
        ]);
        thumb.setAttribute('aria-label', labels().position(i + 1, items.length));
        thumb.addEventListener('click', () => go(i));
        return thumb;
      })
    );
  }

  function build(): void {
    useStyles(motionTokenStyles, lightboxStyles);
    const swipeToClose = options.closeOnSwipe !== false;
    zoom = zoomCanvas({
      ...options.view,
      animate: options.animate !== false && options.view?.animate !== false,
      onSwipe: (dir) => {
        const paged = step(dir);
        // The old picture stays where the finger left it: the slide carries on from there
        if (paged) swiped = true;
        return paged;
      },
      ...(swipeToClose
        ? {
            onDismiss: () => {
              handle.close();
              return true;
            },
            onDismissDrag,
          }
        : {}),
      onTap: (x, y, inside, pointerType) => {
        options.view?.onTap?.(x, y, inside, pointerType);
        onTap(inside, pointerType);
      },
      onViewChange: (view) => {
        if (idle && !hiddenByTap && zoom?.atFit()) setIdle(false);
        options.view?.onViewChange?.(view);
      },
    });
    zoom.element.classList.add(`${P}-ui-lightbox__stage`);
    zoom.canvas.setAttribute('role', 'img');
    const navButton = (dir: -1 | 1) => {
      const name = kitString(dir < 0 ? 'previous' : 'next');
      const hint = dir < 0 ? options.hints?.previous : options.hints?.next;
      return tooltip(
        button({
          icon: dir < 0 ? 'chevron-left' : 'chevron-right',
          variant: 'secondary',
          size: 'icon',
          ariaLabel: name,
          className: `${P}-ui-lightbox__nav ${P}-ui-lightbox__nav--${dir < 0 ? 'prev' : 'next'}`,
          onClick: () => step(dir),
        }),
        { text: hint ? text(hint) : `${name} (${dir < 0 ? '←' : '→'})`, side: dir < 0 ? 'right' : 'left' }
      );
    };
    const close = tooltip(
      button({ icon: 'x', variant: 'secondary', size: 'icon', ariaLabel: kitString('close'), className: `${P}-ui-lightbox__close`, onClick: () => handle.close() }),
      { text: options.hints?.close ? text(options.hints.close) : `${kitString('close')} (Esc)`, side: 'bottom' }
    );
    backdrop = el('div', { className: `${P}-ui-lightbox__backdrop` });
    toolbar = el('div', { className: `${P}-ui-lightbox__actions` });
    layer = el('div', { className: `${P}-ui-lightbox__layer` });
    counter = options.counter ? el('div', { className: `${P}-ui-lightbox__counter` }) : null;
    counter?.setAttribute('aria-hidden', 'true');
    status = el('div', { className: `${P}-ui-lightbox__status` });
    status.setAttribute('aria-live', 'polite');
    caption = el('div', { className: `${P}-ui-lightbox__caption`, hidden: true });
    progress = controls.has('slideshow') ? el('div', { className: `${P}-ui-lightbox__progress` }) : null;
    errorBox = el('div', { className: `${P}-ui-lightbox__error`, hidden: true }, [
      viewerIcon('image-off'),
      el('div', { textContent: label('failed') }),
      button({ label: label('retry'), variant: 'secondary', size: 'sm', className: `${P}-ui-lightbox__retry`, onClick: () => handle.retry() }),
    ]);
    errorBox.setAttribute('role', 'alert');
    strip = options.thumbnails && items.some((item) => item.thumb) ? el('div', { className: `${P}-ui-lightbox__thumbs` }) : null;
    strip?.setAttribute('aria-label', label('thumbnails'));
    buildStrip();
    navs = [navButton(-1), navButton(1)];
    const bottom = el('div', { className: `${P}-ui-lightbox__bottom` }, [caption, strip]);
    root = el('div', { className: cx(`${P}-ui-lightbox`, !animated() && `${P}-ui-lightbox--static`, options.className), tabIndex: -1 }, [
      backdrop,
      zoom.element,
      errorBox,
      progress,
      counter,
      ...navs,
      bottom,
      toolbar,
      layer,
      status,
    ]);
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', options.label ? text(options.label) : kitString('viewer'));
    // The slots get the handle with the root in place, so they can look things up in it
    toolbar.append(...builtins(), ...(options.actions?.(handle) ?? []).filter((c): c is Node | string => c != null && c !== false), close);
    const own = options.layer?.(handle);
    if (own != null && own !== false) layer.append(own);
  }

  const handle: LightboxHandle<T> = {
    open(at, openOptions = {}) {
      if (opened || !items.length) return;
      opened = true;
      index = wrap(at ?? options.index ?? 0);
      image = null;
      origin = openOptions.from ?? null;
      openedAt = index;
      openedTime = performance.now();
      appearing = true;
      swiped = false;
      idle = false;
      hiddenByTap = false;
      lastWake = -Infinity;
      // A viewer closed a moment ago may still be fading out
      root?.remove();
      build();
      const node = root as HTMLDivElement | null;
      if (!node || !zoom) return;
      // Opening from a thumbnail: the page stays visible while the backdrop fades in under the picture
      const hero = animated() && !!originRect();
      if (hero) node.classList.add(`${P}-ui-lightbox--hero`);
      portal(node);
      lockPageScroll(true);
      // Measure now the view is in the page, then load
      zoom.resize();
      window.addEventListener('keydown', onKey, true);
      const onActivity = (event: Event) => {
        wake(event);
        // A press on the picture stops the slideshow: someone wants a closer look
        if (event.type === 'pointerdown' && isPlaying && zoom?.element.contains(event.target as Node)) setPlaying(false);
      };
      for (const type of ['pointermove', 'pointerdown', 'wheel']) node.addEventListener(type, onActivity, { capture: true, passive: true });
      document.addEventListener('fullscreenchange', syncFullscreen);
      // Registered before the viewer's own layer below, so it runs before an open popover dismisses itself
      const notePress = () => {
        pressOverLayer = !!node.querySelector('[aria-expanded="true"]');
      };
      document.addEventListener('pointerdown', notePress, true);
      cleanup.push(
        () => {
          for (const type of ['pointermove', 'pointerdown', 'wheel']) node.removeEventListener(type, onActivity, { capture: true });
        },
        () => window.removeEventListener('keydown', onKey, true),
        () => document.removeEventListener('fullscreenchange', syncFullscreen),
        () => document.removeEventListener('pointerdown', notePress, true),
        trapFocus(node, { initialFocus: node }),
        // Escape closes the topmost layer first: a popover opened from the toolbar, then the viewer
        dismissable(node, { outside: false, onDismiss: () => handle.close() })
      );
      // Next frame, so the fade-in transition runs
      requestAnimationFrame(() => {
        if (root !== node || !opened) return;
        node.classList.add(`${P}-ui-lightbox--open`);
        node.classList.remove(`${P}-ui-lightbox--hero`);
      });
      show();
      options.onOpen?.(handle);
    },
    close() {
      if (!opened) return;
      setPlaying(false);
      opened = false;
      cleanup.forEach((fn) => fn());
      cleanup = [];
      lockPageScroll(false);
      clearTimeout(loadingTimer);
      clearTimeout(idleTimer);
      clearTimeout(slideTimer);
      if (enteredFullscreen && fullscreenElement()) document.exitFullscreen?.().catch(() => undefined);
      enteredFullscreen = false;
      const node = root;
      const view = zoom;
      const motion = animated();
      // Back into the thumbnail if it is still on screen, else shrink a little and fade
      const rect = motion && view?.contentSize() ? originRect() : null;
      let outMs = 0;
      if (node) {
        node.classList.remove(`${P}-ui-lightbox--open`, `${P}-ui-lightbox--idle`, `${P}-ui-lightbox--dragging`);
        backdrop?.style.removeProperty('opacity');
        if (rect) node.classList.add(`${P}-ui-lightbox--hero`);
        outMs = view?.animateOut(rect) ?? 0;
      }
      if (!motion || !node) {
        view?.destroy();
        node?.remove();
      } else {
        setTimeout(() => {
          view?.destroy();
          node.remove();
        }, Math.max(200, outMs) + 20);
      }
      origin = null;
      lastTarget = null;
      releaseAll();
      image = null;
      loaded = false;
      previewing = false;
      options.onClose?.(handle);
    },
    isOpen: () => opened,
    index: () => index,
    item: () => items[index],
    items: () => items,
    go: (i) => go(i),
    prev: () => void step(-1),
    next: () => void step(1),
    setItems(next, at) {
      items = next;
      if (!opened) return;
      if (!items.length) {
        handle.close();
        return;
      }
      // Indices mean other pictures now
      releaseAll();
      buildStrip();
      index = wrap(at ?? index);
      show(0);
    },
    image: () => image,
    loaded: () => loaded,
    setDisplay: (display) => zoom?.setDisplay(display),
    zoomIn: () => zoomBy(ZOOM_STEP),
    zoomOut: () => zoomBy(1 / ZOOM_STEP),
    rotate: (dir = 1) => zoom?.rotate(dir),
    toggleFullscreen,
    play: () => setPlaying(true),
    pause: () => setPlaying(false),
    playing: () => isPlaying,
    retry() {
      if (!opened) return;
      const e = entries.get(index);
      if (e) {
        release(e.img, e === shownEntry);
        release(e.thumb, e === shownEntry);
        entries.delete(index);
      }
      show(0);
    },
    view: () => zoom,
    element: () => root,
    toolbar: () => toolbar,
    layer: () => layer,
  };
  return handle;
}
