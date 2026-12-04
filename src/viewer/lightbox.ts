import { el, type Child } from '../core/dom';
import { P, kitString, text, type Label } from '../core/config';
import { cx, prefersReducedMotion } from '../core/utils';
import { useStyles } from '../core/registry';
import { portal } from '../root';
import { dismissable } from '../behaviors/dismissable';
import { trapFocus } from '../behaviors/focusTrap';
import { lockPageScroll } from '../behaviors/modal';
import { button } from '../primitives/button';
import { tooltip } from '../primitives/tooltip';
import { toast } from '../primitives/toast';
import { lightboxStyles } from './viewer.styles';
import { zoomCanvas, type Drawable, type ZoomCanvasHandle, type ZoomCanvasOptions } from './zoomCanvas';

export interface LightboxItem<T = unknown> {
  /** The picture to show (the original). */
  src: string;
  /** Tried when `src` fails, e.g. the site's own link when an API-derived original does not load. */
  fallback?: string;
  /** Anything of the project's: the link it came from, an id. */
  data?: T;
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
  /** Tooltip texts of the arrows (default: the labels, with ← and →). */
  hints?: { previous?: Label; next?: Label };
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
  /** Options for the zoom view (limits, upscale, afterDraw…); onSwipe is the lightbox's. */
  view?: Omit<ZoomCanvasOptions, 'onSwipe'>;
  /**
   * Keys you handle yourself: return true and the lightbox neither pages nor lets the site see the
   * key. Typing in your layer's fields and moving its sliders is already left alone.
   */
  ownsKey?: (event: KeyboardEvent) => boolean;
  /** A new picture is about to load (paging, open, setItems). Reset what belonged to the last one here. */
  onChange?: (index: number, item: LightboxItem<T>, lightbox: LightboxHandle<T>) => void;
  /** The picture loaded and is drawn at fit size; `image.src` is the address that worked. */
  onLoad?: (image: HTMLImageElement, item: LightboxItem<T>, lightbox: LightboxHandle<T>) => void;
  /** Neither address loaded. Without it the kit shows a toast. */
  onError?: (item: LightboxItem<T>, lightbox: LightboxHandle<T>) => void;
  onOpen?: (lightbox: LightboxHandle<T>) => void;
  onClose?: (lightbox: LightboxHandle<T>) => void;
  className?: string;
}

export interface LightboxHandle<T = unknown> {
  /** Opens at `index` (default: the options' index, then 0). Does nothing when already open. */
  open: (index?: number) => void;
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
  if (!(first instanceof Element)) return false;
  if (first.closest('textarea, select, [contenteditable=""], [contenteditable="true"]')) return true;
  return first.tagName === 'INPUT' && (first as HTMLInputElement).type !== 'button' && (first as HTMLInputElement).type !== 'checkbox';
}

const swallow = (event: Event) => {
  event.stopPropagation();
  event.stopImmediatePropagation();
};

/**
 * A full-screen image viewer on top of the kit's pan-and-zoom canvas: arrows and swipes between
 * pictures, keyboard (← → Esc), a toolbar slot for your buttons and a layer slot for your own UI.
 * Mounted in the kit root on open() (so it follows fullscreen and site CSS never reaches it) and
 * removed on close().
 */
export function lightbox<T = unknown>(options: LightboxOptions<T>): LightboxHandle<T> {
  let items = options.items;
  let index = 0;
  let root: HTMLDivElement | null = null;
  let toolbar: HTMLDivElement | null = null;
  let layer: HTMLDivElement | null = null;
  let counter: HTMLDivElement | null = null;
  let navs: HTMLElement[] = [];
  let zoom: ZoomCanvasHandle | null = null;
  let image: HTMLImageElement | null = null;
  let loaded = false;
  let opened = false;
  let cleanup: Array<() => void> = [];

  const wrap = (i: number) => {
    const n = items.length;
    if (!n) return 0;
    return options.loop === false ? Math.min(n - 1, Math.max(0, i)) : ((i % n) + n) % n;
  };

  function show(): void {
    const item = items[index];
    if (!item || !root || !zoom) return;
    if (counter) counter.textContent = `${index + 1} / ${items.length}`;
    // One picture has nowhere to page to; a list that grew (setItems) gets its arrows back
    for (const nav of navs) nav.hidden = items.length < 2;
    if (counter) counter.hidden = items.length < 2;
    options.onChange?.(index, item, handle);
    // A fresh image per picture: a late load of the last one can never land on this one
    const img = new Image();
    image = img;
    loaded = false;
    root.classList.add(`${P}-ui-lightbox--loading`);
    img.decoding = 'async';
    img.onload = () => {
      if (img !== image || !opened) return;
      loaded = true;
      root?.classList.remove(`${P}-ui-lightbox--loading`);
      zoom?.setSource(img);
      options.onLoad?.(img, item, handle);
    };
    img.onerror = () => {
      if (img !== image || !opened) return;
      if (item.fallback && img.src !== item.fallback && !img.dataset['fallback']) {
        img.dataset['fallback'] = '1';
        img.src = item.fallback;
        return;
      }
      root?.classList.remove(`${P}-ui-lightbox--loading`);
      if (options.onError) options.onError(item, handle);
      else toast({ title: kitString('imageFailed'), variant: 'destructive' });
    };
    img.src = item.src;
  }

  function go(next: number): void {
    if (!opened || !items.length) return;
    const target = wrap(next);
    if (target === index && image) return;
    index = target;
    show();
  }

  const step = (direction: 1 | -1): boolean => {
    if (items.length < 2) return false;
    if (options.loop === false && (index + direction < 0 || index + direction >= items.length)) return false;
    go(index + direction);
    return true;
  };

  function onKey(event: KeyboardEvent): void {
    if (!opened || event.key === 'Escape') return;
    // Keys inside the project's layer (its sliders and fields), or ones it claims: keep them from
    // the site, which might page on ArrowRight, but leave the control its default action
    if ((layer && event.composedPath().includes(layer)) || editingKey(event) || options.ownsKey?.(event)) {
      swallow(event);
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    swallow(event);
    step(event.key === 'ArrowLeft' ? -1 : 1);
  }

  function build(): void {
    useStyles(lightboxStyles);
    zoom = zoomCanvas({ ...options.view, onSwipe: (direction) => step(direction) });
    zoom.element.classList.add(`${P}-ui-lightbox__stage`);
    const navButton = (direction: -1 | 1) => {
      const name = kitString(direction < 0 ? 'previous' : 'next');
      const hint = direction < 0 ? options.hints?.previous : options.hints?.next;
      return tooltip(
        button({
          icon: direction < 0 ? 'chevron-left' : 'chevron-right',
          variant: 'secondary',
          size: 'icon',
          ariaLabel: name,
          className: `${P}-ui-lightbox__nav ${P}-ui-lightbox__nav--${direction < 0 ? 'prev' : 'next'}`,
          onClick: () => step(direction),
        }),
        { text: hint ? text(hint) : `${name} (${direction < 0 ? '←' : '→'})`, side: direction < 0 ? 'right' : 'left' }
      );
    };
    const close = tooltip(
      button({ icon: 'x', variant: 'secondary', size: 'icon', ariaLabel: kitString('close'), className: `${P}-ui-lightbox__close`, onClick: () => handle.close() }),
      { text: kitString('close'), side: 'bottom' }
    );
    toolbar = el('div', { className: `${P}-ui-lightbox__actions` });
    layer = el('div', { className: `${P}-ui-lightbox__layer` });
    counter = options.counter ? el('div', { className: `${P}-ui-lightbox__counter` }) : null;
    counter?.setAttribute('aria-live', 'polite');
    navs = [navButton(-1), navButton(1)];
    root = el('div', { className: cx(`${P}-ui-lightbox`, options.className), tabIndex: -1 }, [
      zoom.element,
      counter,
      ...navs,
      toolbar,
      layer,
    ]);
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-modal', 'true');
    root.setAttribute('aria-label', options.label ? text(options.label) : kitString('viewer'));
    // The slots get the handle with the root in place, so they can look things up in it
    toolbar.append(...(options.actions?.(handle) ?? []).filter((c): c is Node | string => c != null && c !== false), close);
    const own = options.layer?.(handle);
    if (own != null && own !== false) layer.append(own);
  }

  const handle: LightboxHandle<T> = {
    open(at) {
      if (opened || !items.length) return;
      opened = true;
      index = wrap(at ?? options.index ?? 0);
      image = null;
      // A viewer closed a moment ago may still be fading out
      root?.remove();
      build();
      const node = root as HTMLDivElement | null;
      if (!node || !zoom) return;
      portal(node);
      lockPageScroll(true);
      // Measure now the view is in the page, then load
      zoom.resize();
      window.addEventListener('keydown', onKey, true);
      cleanup.push(
        () => window.removeEventListener('keydown', onKey, true),
        trapFocus(node, { initialFocus: node }),
        // Escape closes the topmost layer first: a popover opened from the toolbar, then the viewer
        dismissable(node, { outside: false, onDismiss: () => handle.close() })
      );
      // Next frame, so the fade-in transition runs
      requestAnimationFrame(() => node.classList.add(`${P}-ui-lightbox--open`));
      show();
      options.onOpen?.(handle);
    },
    close() {
      if (!opened) return;
      opened = false;
      cleanup.forEach((fn) => fn());
      cleanup = [];
      lockPageScroll(false);
      zoom?.destroy();
      const node = root;
      if (node) {
        node.classList.remove(`${P}-ui-lightbox--open`);
        if (prefersReducedMotion()) node.remove();
        else setTimeout(() => !opened && node.remove(), 200);
      }
      if (image) image.onload = image.onerror = null;
      image = null;
      loaded = false;
      options.onClose?.(handle);
    },
    isOpen: () => opened,
    index: () => index,
    item: () => items[index],
    items: () => items,
    go,
    prev: () => void step(-1),
    next: () => void step(1),
    setItems(next, at) {
      items = next;
      if (!opened) return;
      if (!items.length) {
        handle.close();
        return;
      }
      index = wrap(at ?? index);
      show();
    },
    image: () => image,
    loaded: () => loaded,
    setDisplay: (display) => zoom?.setDisplay(display),
    view: () => zoom,
    element: () => root,
    toolbar: () => toolbar,
    layer: () => layer,
  };
  return handle;
}
