// The kit-wide motion switch. CSS reads data-motion on the kit host (`:host([data-motion=off])`) or
// on a light-DOM scope (`.<prefix>-scope[data-motion=off]`); JS-driven motion asks motionLevel().
// The OS "reduce motion" setting always wins and counts as "off".

import { setKitHostData } from '../root';
import { prefersReducedMotion } from '../core/utils';

export type KitMotion = 'full' | 'subtle' | 'off';

const LEVELS: readonly string[] = ['full', 'subtle', 'off'];
let level: KitMotion | null = null;

/**
 * Sets how much the kit moves: 'full' (default), 'subtle' (shorter moves, no overshoot) or 'off'.
 * Puts data-motion on the kit host; null removes it. For light-DOM widgets set data-motion on
 * the kitScope() wrapper.
 */
export function setKitMotion(next: KitMotion | null): void {
  level = next;
  setKitHostData('motion', next);
}

/** The level set with setKitMotion ('full' when none was set). Ignores the OS setting. */
export function getKitMotion(): KitMotion {
  return level ?? 'full';
}

/**
 * How much a given element should move right now: 'off' when the OS asks for reduced motion, else
 * the nearest data-motion (looking out through shadow roots), else the kit-wide level.
 */
export function motionLevel(node?: Element | null): KitMotion {
  if (prefersReducedMotion()) return 'off';
  let current: Element | null = node ?? null;
  while (current) {
    const value = current.closest('[data-motion]')?.getAttribute('data-motion');
    if (value && LEVELS.includes(value)) return value as KitMotion;
    const root = current.getRootNode();
    current = root.nodeType === 11 && 'host' in root ? (root as ShadowRoot).host : null;
  }
  return getKitMotion();
}
