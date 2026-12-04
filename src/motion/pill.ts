// A sliding "pill" behind the chosen item of a row (tabs, segmented control). The container gets the
// chosen item's box in px as --<prefix>-pill-x / -y / -w / -h and data-pill; its ::before draws the
// pill. data-pill="still" places it without a transition, "on" lets later moves glide. Each real move
// flips data-pill-move between "a" and "b", so a look can restart a one-shot squash on every move.

import { P } from '../core/config';

/**
 * The item's box relative to the container, summed up the offsetParent chain: a nested item's
 * offsetParent can be an ancestor in between (one that is positioned or animates a translate).
 * Unlike getBoundingClientRect this ignores transforms, so a pressed (scaled) item doesn't shift it.
 */
function offsetIn(item: HTMLElement, container: HTMLElement): [number, number] {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = item;
  while (node && node !== container) {
    x += node.offsetLeft;
    y += node.offsetTop;
    const parent = node.offsetParent as HTMLElement | null;
    if (parent && parent !== container) {
      x += parent.clientLeft;
      y += parent.clientTop;
    }
    node = parent;
  }
  return [x, y];
}

/** A pill update: call it whenever the chosen item changes; disconnect() stops the resize watch. */
export type PillUpdate = (() => void) & { disconnect: () => void };

/** Returns update(): call it whenever the chosen item changes. Sizes are re-read on resize. */
export function pillTracker(container: HTMLElement, active: () => HTMLElement | null | undefined, watch: readonly Element[] = []): PillUpdate {
  let last: HTMLElement | null = null;
  const update = () => {
    const item = active();
    if (!item) {
      delete container.dataset['pill'];
      return;
    }
    // Not laid out yet (detached, hidden): the resize observer calls again once it is
    if (!item.offsetWidth) return;
    const set = (name: string, px: number) => container.style.setProperty(`--${P}-pill-${name}`, `${px}px`);
    // Only a change of item squashes, not a resize
    if (container.dataset['pill'] === 'on' && item !== last) container.dataset['pillMove'] = container.dataset['pillMove'] === 'a' ? 'b' : 'a';
    last = item;
    const [x, y] = offsetIn(item, container);
    set('x', x);
    set('y', y);
    set('w', item.offsetWidth);
    set('h', item.offsetHeight);
    if (container.dataset['pill'] !== 'on') {
      container.dataset['pill'] = 'still';
      // Flush styles at the first position, so only later moves are animated
      void container.offsetWidth;
      container.dataset['pill'] = 'on';
    }
  };
  let observer: ResizeObserver | null = null;
  if (typeof ResizeObserver === 'function') {
    observer = new ResizeObserver(() => update());
    observer.observe(container);
    watch.forEach((node) => observer?.observe(node));
  }
  return Object.assign(update, { disconnect: () => observer?.disconnect() });
}
