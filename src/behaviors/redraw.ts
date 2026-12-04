// Redrawing a screen (after a locale change, say) without losing what the user typed but has not
// saved yet. Before the rebuild every keyed control's value is read; after it, the controls with the
// same keys get those values back, and the focused control gets focus back.
//
// A control is keyed by `data-key` (components take a `key` option), else by `name`, else by `id`.

import { getValueHook } from '../core/valueHooks';
import type { Child } from '../core/dom';

export interface RedrawHandle {
  /** Rebuilds the content, keeping keyed values, focus and scroll. */
  redraw(): void;
  /** Stops listening for locale changes. */
  dispose(): void;
  readonly container: HTMLElement;
}

export interface RedrawOptions {
  /** Put the typed values back after a redraw (default true). */
  keepValues?: boolean | undefined;
  /** Redraw on localeChanged() (default true). */
  onLocale?: boolean | undefined;
}

const live = new Set<RedrawHandle>();
const listeners = new Set<() => void>();

function keyOf(node: Element): string | null {
  return node.getAttribute('data-key') || node.getAttribute('name') || node.id || null;
}

const FIELDS = 'input, textarea, select, [data-key], [role="switch"][id]';

interface Saved {
  value: string;
  checked?: boolean;
}

function read(node: Element): Saved | null {
  const hook = getValueHook(node);
  if (hook) return { value: hook.get() };
  if (node instanceof HTMLInputElement) {
    if (node.type === 'file' || node.type === 'password') return null;
    return node.type === 'checkbox' || node.type === 'radio' ? { value: node.value, checked: node.checked } : { value: node.value };
  }
  if (node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement) return { value: node.value };
  if (node.getAttribute('role') === 'switch') return { value: String(node.getAttribute('aria-checked') === 'true') };
  return null;
}

function write(node: Element, saved: Saved): void {
  const hook = getValueHook(node);
  if (hook) return hook.set(saved.value);
  if (node instanceof HTMLInputElement && saved.checked !== undefined) node.checked = saved.checked;
  else if (node instanceof HTMLInputElement || node instanceof HTMLTextAreaElement || node instanceof HTMLSelectElement) node.value = saved.value;
}

/** Reads every keyed control under a root: key → value (radios by key + value). */
export function captureValues(root: ParentNode): Map<string, Saved> {
  const out = new Map<string, Saved>();
  root.querySelectorAll(FIELDS).forEach((node) => {
    const key = keyOf(node);
    if (!key) return;
    const saved = read(node);
    if (!saved) return;
    const id = node instanceof HTMLInputElement && node.type === 'radio' ? `${key}\u0000${node.value}` : key;
    out.set(id, saved);
  });
  return out;
}

/** Puts captured values back into the controls with the same keys. */
export function restoreValues(root: ParentNode, values: Map<string, Saved>): void {
  root.querySelectorAll(FIELDS).forEach((node) => {
    const key = keyOf(node);
    if (!key) return;
    const id = node instanceof HTMLInputElement && node.type === 'radio' ? `${key}\u0000${node.value}` : key;
    const saved = values.get(id);
    if (saved) write(node, saved);
  });
}

/**
 * Fills `container` with `build()` and returns a handle that can rebuild it. Every live handle
 * rebuilds on localeChanged(); call dispose() when the screen goes away.
 */
export function redrawable(container: HTMLElement, build: () => Child | Child[], options: RedrawOptions = {}): RedrawHandle {
  const fill = () => {
    const out = build();
    container.replaceChildren(...(Array.isArray(out) ? out : [out]).filter((c): c is string | Node => !!c));
  };
  const handle: RedrawHandle = {
    container,
    redraw() {
      const values = options.keepValues === false ? null : captureValues(container);
      const active = container.ownerDocument.activeElement;
      const root = container.getRootNode() as Document | ShadowRoot;
      const focused = root.activeElement ?? active;
      const focusKey = focused && container.contains(focused) ? keyOf(focused) : null;
      const scroll = container.scrollTop;
      fill();
      if (values) restoreValues(container, values);
      container.scrollTop = scroll;
      if (focusKey) {
        const again = Array.from(container.querySelectorAll<HTMLElement>(FIELDS)).find((n) => keyOf(n) === focusKey);
        again?.focus({ preventScroll: true });
      }
    },
    dispose() {
      live.delete(handle);
    },
  };
  fill();
  if (options.onLocale !== false) live.add(handle);
  return handle;
}

/** Tell the kit the locale changed: every live redrawable rebuilds and listeners run. */
export function localeChanged(): void {
  live.forEach((handle) => handle.redraw());
  listeners.forEach((fn) => fn());
}

/** Runs `fn` on every localeChanged(). Returns an unsubscribe function. */
export function onLocaleChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
