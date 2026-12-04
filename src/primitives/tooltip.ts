import { el } from '../core/dom';
import { computePosition, type PositionOptions } from '../behaviors/position';
import { portal } from '../root';
import { cx, uid } from '../core/utils';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { tooltipStyles } from './tooltip.styles';
import { motionTokenStyles } from '../motion/tokens.styles';
import { tooltipMotionStyles } from '../motion/tooltip.styles';
import { cancelLeave, leave } from '../motion/exit';
import { motionLevel } from '../motion/motion';

export interface TooltipOptions extends PositionOptions {
  text: string;
  /** Hover delay in ms (default 400); focus shows it immediately. */
  delay?: number;
  className?: string;
}

const tips = new WeakMap<HTMLElement, HTMLElement>();
// Places an open tooltip again next to its target (after its text changed size)
const placers = new WeakMap<HTMLElement, () => void>();

/** Changes a tooltip's text; an open one moves to fit and morphs from its old box to the new one. */
function retext(tip: HTMLElement, text: string): void {
  if (tip.textContent === text) return;
  const level = tip.isConnected ? motionLevel(tip) : 'off';
  const before = level === 'off' ? null : tip.getBoundingClientRect();
  tip.textContent = text;
  if (!tip.isConnected) return;
  placers.get(tip)?.();
  if (!before) return;
  const after = tip.getBoundingClientRect();
  if (typeof tip.animate === 'function' && (before.width !== after.width || before.height !== after.height)) {
    const box = (r: DOMRect) => ({ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` });
    tip.animate([box(before), box(after)], {
      duration: 240,
      easing: level === 'full' ? 'cubic-bezier(0.34, 1.56, 0.64, 1)' : 'cubic-bezier(0.22, 1, 0.36, 1)',
    });
  }
  // Restart the text cross-fade
  tip.removeAttribute('data-morph');
  void tip.offsetWidth;
  tip.setAttribute('data-morph', '');
}

/**
 * Attaches a tooltip to a target (page or kit root) and returns the target.
 * Shown on hover / keyboard focus, hidden on leave, blur, Escape or click.
 * Change the text later with setTooltip().
 */
export function tooltip<T extends HTMLElement>(target: T, options: TooltipOptions): T {
  useStyles(tooltipStyles, motionTokenStyles, tooltipMotionStyles);
  const existing = tips.get(target);
  if (existing) {
    retext(existing, options.text);
    return target;
  }
  const tip = el('div', {
    id: uid(`${P}-ui-tooltip`),
    className: cx(`${P}-ui-tooltip`, options.className),
    textContent: options.text,
  });
  tip.setAttribute('role', 'tooltip');
  tips.set(target, tip);
  let timer = 0;
  let anchorObserver: MutationObserver | undefined;

  const place = () => {
    const { x, y, side } = computePosition(target, tip, { side: 'top', offset: 6, ...options });
    Object.assign(tip.style, { left: `${x}px`, top: `${y}px` });
    tip.dataset['side'] = side;
  };
  placers.set(tip, place);

  const hide = () => {
    clearTimeout(timer);
    if (!anchorObserver) return;
    anchorObserver.disconnect();
    anchorObserver = undefined;
    leave(tip, () => tip.remove());
    tip.removeAttribute('data-morph');
    const otherIds = target.getAttribute('aria-describedby')?.split(/\s+/).filter((id) => id && id !== tip.id);
    if (otherIds?.length) target.setAttribute('aria-describedby', otherIds.join(' '));
    else target.removeAttribute('aria-describedby');
    document.removeEventListener('keydown', onKey, true);
  };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') hide();
  };
  const show = () => {
    if (anchorObserver || !target.isConnected || !tip.textContent || !target.getClientRects().length) return;
    // Shown again while fading out: start over so the enter animation plays
    if (cancelLeave(tip)) tip.remove();
    portal(tip);
    place();
    target.setAttribute('aria-describedby', [target.getAttribute('aria-describedby'), tip.id].filter(Boolean).join(' '));
    // A page swap can remove a hovered or focused target without dispatching leave or blur.
    anchorObserver = new MutationObserver(() => {
      if (!target.isConnected || !tip.isConnected) hide();
    });
    anchorObserver.observe(document, { childList: true, subtree: true });
    const root = target.getRootNode();
    if (root !== document) anchorObserver.observe(root, { childList: true, subtree: true });
    document.addEventListener('keydown', onKey, true);
  };
  const showLater = () => {
    clearTimeout(timer);
    timer = window.setTimeout(show, options.delay ?? 400);
  };

  target.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && showLater());
  target.addEventListener('pointerleave', hide);
  target.addEventListener('focusin', () => target.matches(':focus-visible') && show());
  target.addEventListener('focusout', hide);
  target.addEventListener('pointerdown', hide);
  return target;
}

/**
 * Sets the text of a target's tooltip, attaching one if it has none yet (for instance a node that
 * came back from an htmx history snapshot without its listeners). An open tooltip moves to fit its
 * new text and morphs into it.
 */
export function setTooltip<T extends HTMLElement>(target: T, text: string, options: Omit<TooltipOptions, 'text'> = {}): T {
  const tip = tips.get(target);
  if (tip) retext(tip, text);
  else tooltip(target, { ...options, text });
  return target;
}
