// A sliding "pill" behind the chosen item of a row (tabs, segmented control). The container gets the
// chosen item's box in px as --<prefix>-pill-x / -y / -w / -h and data-pill; its ::before draws the
// pill. data-pill="still" places it without a transition, "on" lets later moves glide.

import { P } from '../core/config';

/** Returns update(): call it whenever the chosen item changes. Sizes are re-read on resize. */
export function pillTracker(container: HTMLElement, active: () => HTMLElement | null | undefined, watch: readonly Element[] = []): () => void {
  const update = () => {
    const item = active();
    if (!item) {
      delete container.dataset['pill'];
      return;
    }
    // Not laid out yet (detached, hidden): the resize observer calls again once it is
    if (!item.offsetWidth) return;
    const set = (name: string, px: number) => container.style.setProperty(`--${P}-pill-${name}`, `${px}px`);
    set('x', item.offsetLeft);
    set('y', item.offsetTop);
    set('w', item.offsetWidth);
    set('h', item.offsetHeight);
    if (container.dataset['pill'] !== 'on') {
      container.dataset['pill'] = 'still';
      // Flush styles at the first position, so only later moves are animated
      void container.offsetWidth;
      container.dataset['pill'] = 'on';
    }
  };
  if (typeof ResizeObserver === 'function') {
    const observer = new ResizeObserver(() => update());
    observer.observe(container);
    watch.forEach((node) => observer.observe(node));
  }
  return update;
}
