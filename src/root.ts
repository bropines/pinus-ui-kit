// The kit's shadow root: one open root on a zero-size fixed host that every overlay (dialog, sheet,
// popover, tooltip, toast) portals into, so site CSS never reaches them and page re-renders never
// remove them. A project with a shadow root of its own passes it as configureKit({ root }).

import { getKitConfig, P } from './core/config';
import { addExtraStyles, addStyleTarget, usedCss, useStyles } from './core/registry';
import { sheetWriter } from './core/sheets';
import { CORE_STYLES } from './coreStyles';
import { accentStyles } from './theme/palette';

/** Theme of the kit root. Absent attribute = the default (dark); "system" follows the OS. */
export type RootTheme = 'dark' | 'light' | 'system';

/** Id of the kit's shadow host (`<prefix>-root`). Kemono's KIT_ROOT_ID. */
export function kitRootId(): string {
  return `${P}-root`;
}

// Kept so a removed host can be put back (with its open overlays) and a recreated one restyled
let host: HTMLElement | null = null;
let theme: RootTheme | null = null;
let accent: string | null = null;
// Other data-* attributes kept on the host (data-motion, ...), put back on a recreated host
const hostData = new Map<string, string>();
const styledRoots = new WeakSet<ShadowRoot>();
let watching = false;

/** Inline host styles, through the CSSOM. `all: initial` stops inherited font/colour leaking in. */
function hostCss(): string {
  const z = getKitConfig().hostZIndex;
  return [
    'all: initial',
    'display: block',
    'position: fixed',
    'top: 0',
    'left: 0',
    'width: 0',
    'height: 0',
    'overflow: visible',
    `z-index: ${z}`,
    // all: initial resets the font to the browser's serif default; inline !important beats :host rules
    `font: 400 14px/1.5 var(--${P}-font, system-ui, sans-serif)`,
    `color: var(--${P}-foreground, #fafafa)`,
  ]
    .map((rule) => `${rule} !important`)
    .join('; ');
}

function createHost(): HTMLElement {
  const node = document.createElement('div');
  node.id = kitRootId();
  node.style.cssText = hostCss();
  return node;
}

// Elements that cannot show children: the host stays where it is while one of them is fullscreen
const REPLACED = new Set(['VIDEO', 'IMG', 'CANVAS', 'IFRAME', 'EMBED', 'OBJECT', 'AUDIO']);

function fullscreenElement(): Element | null {
  const doc = document as Document & { webkitFullscreenElement?: Element | null };
  const fs = doc.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
  return fs && !REPLACED.has(fs.tagName) ? fs : null;
}

/** Where the host belongs right now: the fullscreen element, the configured container, or <html>. */
function hostParent(): Node | null {
  const config = getKitConfig();
  if (config.followFullscreen) {
    const fs = fullscreenElement();
    if (fs) return fs;
  }
  return config.container?.() ?? document.documentElement;
}

let waitingForRoot = false;

function placeHost(): void {
  if (!host) return;
  const parent = hostParent();
  if (!parent) {
    // At document-start <html> may not exist yet: place the host as soon as it does
    if (!waitingForRoot) {
      waitingForRoot = true;
      const retry = new MutationObserver(() => {
        if (!document.documentElement) return;
        retry.disconnect();
        waitingForRoot = false;
        placeHost();
      });
      retry.observe(document, { childList: true });
    }
    return;
  }
  if (host.parentNode !== parent) parent.appendChild(host);
}

/** Keyboard inset on phones: the part of the layout viewport the on-screen keyboard covers. */
function updateKeyboardInset(): void {
  const vv = window.visualViewport;
  const target = activeHost();
  if (!target || !vv) return;
  // A pinch-zoomed page also shrinks the visual viewport: that is not a keyboard
  const zoomed = typeof vv.scale === 'number' && Math.abs(vv.scale - 1) > 0.01;
  const inset = zoomed ? 0 : Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop));
  target.style.setProperty(`--${P}-kb`, `${inset}px`);
}

/** The host the kit writes to: the project's root host when configured, else its own. */
function activeHost(): HTMLElement | null {
  const own = getKitConfig().root;
  return own ? (own().host as HTMLElement) : host;
}

function watchPage(): void {
  if (watching) return;
  watching = true;
  document.addEventListener('fullscreenchange', placeHost);
  document.addEventListener('webkitfullscreenchange', placeHost);
  // Nothing closes on resize (a hiding address bar fires it): this only measures
  window.visualViewport?.addEventListener('resize', updateKeyboardInset);
  window.visualViewport?.addEventListener('scroll', updateKeyboardInset);
}

/**
 * Styles a shadow root with the kit CSS in use, now and as more components are drawn. Idempotent.
 * The kit root gets this automatically; call it for any other root kit components live in.
 */
export function mountKitStyles(root: ShadowRoot): ShadowRoot {
  useStyles(...CORE_STYLES);
  if (styledRoots.has(root)) return root;
  styledRoots.add(root);
  const writer = sheetWriter(root, `${P}-kit-shadow-styles`);
  addStyleTarget({ update: () => writer.write(usedCss()) });
  return root;
}

/**
 * The kit's shadow root, created on first use. If the page removes the host, the next call puts it
 * back; if something else now owns the id, a fresh host replaces it.
 */
export function getKitRoot(): ShadowRoot {
  const own = getKitConfig().root;
  if (own) {
    // The project owns the host (and moves it for fullscreen); the kit still measures the keyboard
    const root = mountKitStyles(own());
    watchPage();
    updateKeyboardInset();
    return root;
  }
  const current = document.getElementById(kitRootId());
  if (current && current !== host && current.shadowRoot) host = current;
  else if (current && current !== host) current.remove();
  if (!host) host = createHost();
  placeHost();
  watchPage();
  const root = host.shadowRoot ?? host.attachShadow({ mode: 'open' });
  mountKitStyles(root);
  applyHostState();
  updateKeyboardInset();
  return root;
}

/** The element carrying data-theme / data-accent: the kit host, or the project's root host. */
export function getKitHost(): HTMLElement {
  return getKitRoot().host as HTMLElement;
}

function applyHostState(): void {
  const node = activeHost();
  if (!node) return;
  if (theme) node.dataset['theme'] = theme;
  else delete node.dataset['theme'];
  if (accent) node.dataset['accent'] = accent;
  else delete node.dataset['accent'];
  hostData.forEach((value, key) => (node.dataset[key] = value));
}

/**
 * Sets a data-* attribute on the kit host (or the project's root host) and keeps it for a host that
 * is recreated; null removes it. `key` is a dataset key (camelCase): "motion" for data-motion.
 */
export function setKitHostData(key: string, value: string | null): void {
  const node = getKitHost();
  if (value === null) {
    hostData.delete(key);
    delete node.dataset[key];
  } else {
    hostData.set(key, value);
  }
  applyHostState();
}

/**
 * Adds a screen's own CSS to every kit root (the kit only ships its primitives' CSS). Idempotent
 * per id, re-applied if a root is recreated; `__P__` in it becomes the prefix. Returns the kit root.
 */
export function addKitStyles(id: string, cssText: string): ShadowRoot {
  addExtraStyles(id, cssText);
  return getKitRoot();
}

/** Appends an element into the kit shadow root and returns it. */
export function portal<T extends Element>(element: T): T {
  getKitRoot().appendChild(element);
  return element;
}

/** Switches the theme of everything in the kit root; null removes the attribute (the default). */
export function setKitTheme(next: RootTheme | null): void {
  theme = next;
  getKitRoot();
  applyHostState();
}

/** Sets data-accent on the kit host (a name from ACCENTS, see `accentStyles`); null removes it. */
export function setKitAccent(next: string | null): void {
  accent = next;
  if (next) useStyles(accentStyles());
  getKitRoot();
  applyHostState();
}
