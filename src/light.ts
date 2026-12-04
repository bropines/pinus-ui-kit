// Kit widgets inside the page's own markup (buttons on post cards, panels in the page flow). They
// live in the light DOM under `.<prefix>-scope`, which carries the tokens and the reset; the kit
// sheet there is the light-DOM rewrite (two classes strong, see lightDomCss).

import { P } from './core/config';
import { el, type Child } from './core/dom';
import { lightDomCss } from './core/lightCss';
import { addStyleTarget, usedCss, useStyles } from './core/registry';
import { sheetWriter, type SheetMode } from './core/sheets';
import { CORE_STYLES } from './coreStyles';
import { getKitRoot } from './root';
import { cx } from './core/utils';
import type { RootTheme } from './root';

export interface EnsureKitOptions {
  /**
   * 'style-first' (default): a `<style id="<prefix>-kit-styles">` first in <head>, so call-site overrides in
   * later sheets win ties; on a CSP page that blocks it, an adopted sheet takes over.
   * 'adopted': a constructed sheet only (after every page sheet in the cascade).
   */
  mode?: SheetMode;
  /** Sees the `<style>` element when it is created (e.g. to mark it as the project's own). */
  onStyleElement?: (style: HTMLStyleElement) => void;
}

let lightMounted = false;

/**
 * Puts the kit CSS into the page for light-DOM widgets (once) and creates the kit root.
 * The sheet grows as components are drawn, like the shadow root's.
 */
export function ensureKit(options: EnsureKitOptions = {}): ShadowRoot {
  if (!lightMounted) {
    lightMounted = true;
    useStyles(...CORE_STYLES);
    const writer = sheetWriter(document, `${P}-kit-styles`, options.mode ?? 'style-first', options.onStyleElement);
    addStyleTarget({ update: () => writer.write(lightDomCss(usedCss())) });
  }
  return getKitRoot();
}

export interface ScopeOptions {
  theme?: RootTheme;
  /** Tag of the wrapper (default div; use span inside inline content). */
  tag?: 'div' | 'span';
  className?: string;
}

/** Light-DOM wrapper that carries the kit tokens and reset (`.<prefix>-scope`). */
export function kitScope(children: Child[] = [], options: ScopeOptions = {}): HTMLElement {
  const node = el(options.tag ?? 'div', { className: cx(`${P}-scope`, options.className) }, children);
  if (options.theme) node.dataset['theme'] = options.theme;
  return node;
}
