// Exit animations: an element that is about to go away gets data-state="closed" (the motion CSS
// plays its closing keyframes), is made inert, and is removed a moment later. Opening it again
// before then cancels the exit. With motion off it goes at once.

import type { ModalOptions } from '../behaviors/modal';
import { P } from '../core/config';
import { motionLevel } from './motion';

/** How long a closing animation may take (the CSS uses --<prefix>-dur-fast, 140ms). */
export const EXIT_MS = 160;

const pending = new WeakMap<HTMLElement, number>();
const patched = new WeakSet<HTMLElement>();

function settle(node: HTMLElement): void {
  if (node.dataset['state'] === 'closed') delete node.dataset['state'];
  node.inert = false;
}

/** Stops a running exit; the element stays where it is. Returns whether one was running. */
export function cancelLeave(node: HTMLElement): boolean {
  const timer = pending.get(node);
  if (timer === undefined) return false;
  clearTimeout(timer);
  pending.delete(node);
  settle(node);
  return true;
}

/** Plays the closing animation, then calls `done` (which normally removes the node). */
export function leave(node: HTMLElement, done: () => void, ms: number = EXIT_MS): void {
  cancelLeave(node);
  if (!node.isConnected || motionLevel(node) === 'off') {
    done();
    return;
  }
  node.dataset['state'] = 'closed';
  node.inert = true;
  pending.set(
    node,
    window.setTimeout(() => {
      pending.delete(node);
      settle(node);
      done();
    }, ms)
  );
}

/** Makes `node.remove()` play the closing animation first (for code that removes it directly). */
export function exitOnRemove(node: HTMLElement, ms: number = EXIT_MS): void {
  if (patched.has(node)) return;
  patched.add(node);
  node.remove = () => leave(node, () => Element.prototype.remove.call(node), ms);
}

/**
 * Exit animations for a createModal() panel and its overlay. Pass the modal options through
 * `options()` and wrap the handle's open with `open()`, so reopening during the exit cancels it
 * before the focus trap looks for focusable elements.
 */
export function modalExit(panel: HTMLElement): {
  options<T extends ModalOptions>(options: T): T;
  open(open: () => void): () => void;
} {
  let overlay: HTMLElement | null = null;
  exitOnRemove(panel);
  return {
    options: (options) => ({
      ...options,
      onOpen: () => {
        const before = panel.previousElementSibling;
        if (before?.classList.contains(`${P}-ui-overlay`)) {
          overlay = before as HTMLElement;
          exitOnRemove(overlay);
        }
        options.onOpen?.();
      },
    }),
    open: (open) => () => {
      cancelLeave(panel);
      if (overlay) cancelLeave(overlay);
      open();
    },
  };
}
