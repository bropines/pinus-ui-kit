// The live mock-up as a slot: the kit draws the frame and the caption and decides when to redraw;
// the project draws what goes inside (a panel mock-up, a themed page, a canvas from its own renderer).

import { kitString, P, text, type Label } from '../core/config';
import { el, type Child } from '../core/dom';
import { useStyles } from '../core/registry';
import { cx } from '../core/utils';
import { previewStyles } from './settings.styles';

export interface PreviewSlotOptions {
  /**
   * Draws the content. Return nodes and they replace the frame's children; return nothing and the
   * frame is yours to fill (async renderers: draw into it when ready).
   */
  render: (frame: HTMLElement) => Child | Child[] | void;
  /** Caption above the frame; false for none (default: the kit's "Preview" string). */
  caption?: Label | false | undefined;
  /** A striped stage behind the content, for floating mock-ups (default false). */
  stage?: boolean | undefined;
  /** Wait this many ms after the last refresh() before drawing (default 0: next frame). */
  debounce?: number | undefined;
  className?: string | undefined;
}

export interface PreviewSlot {
  /** Caption + frame. */
  element: HTMLDivElement;
  /** The bordered frame the content goes in. */
  frame: HTMLDivElement;
  /** Redraws soon (coalesced). Call it from every input that changes what the preview shows. */
  refresh: () => void;
  /** Redraws now. */
  flush: () => void;
}

/** A captioned, bordered frame whose content the project renders and refreshes. */
export function previewSlot(options: PreviewSlotOptions): PreviewSlot {
  useStyles(previewStyles);
  const frame = el('div', { className: cx(`${P}-ui-mock`, options.stage && `${P}-ui-mock--stage`) });
  frame.setAttribute('aria-hidden', 'true');
  const caption = options.caption === false ? null : el('div', { className: `${P}-ui-mock__caption`, textContent: options.caption ? text(options.caption) : kitString('preview') });
  const element = el('div', { className: cx(`${P}-ui-preview`, options.className) }, [caption, frame]);

  let timer: ReturnType<typeof setTimeout> | null = null;
  let frameId = 0;
  const flush = () => {
    if (timer) clearTimeout(timer);
    if (frameId) cancelAnimationFrame(frameId);
    timer = null;
    frameId = 0;
    const out = options.render(frame);
    if (out === undefined) return;
    const list = (Array.isArray(out) ? out : [out]).filter((c): c is string | Node => !!c);
    frame.replaceChildren(...list);
  };
  const refresh = () => {
    if (options.debounce) {
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, options.debounce);
    } else if (!frameId) {
      frameId = requestAnimationFrame(flush);
    }
  };
  flush();
  return { element, frame, refresh, flush };
}

/** A captioned frame around ready content (no refresh). */
export function previewBlock(content: Child, caption?: Label): HTMLDivElement {
  return previewSlot({ render: () => content, caption }).element;
}
