import type { Child } from './dom';

export type { Child } from './dom';
/** Content given as nodes or a factory that builds them on first use. */
export type Content = Child | Child[] | (() => Child | Child[]);

/** Joins class names, skipping empty ones. */
export function cx(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

let counter = 0;
/** Unique id for ARIA wiring. */
export function uid(prefix = 'ui'): string {
  return `${prefix}-${++counter}`;
}

/** Resolves Content into a flat child list. */
export function resolveContent(content: Content): Child[] {
  const value = typeof content === 'function' ? content() : content;
  return Array.isArray(value) ? value : [value];
}

/** Resolves Content into nodes and strings only (no empty entries). */
export function contentNodes(content: Content): Array<string | Node> {
  return resolveContent(content).filter((c): c is string | Node => !!c);
}

/** Focused element, looking through shadow roots. */
export function deepActiveElement(): HTMLElement | null {
  let active: Element | null = document.activeElement;
  while (active?.shadowRoot?.activeElement) active = active.shadowRoot.activeElement;
  return active as HTMLElement | null;
}

/** Whether the user asked for less motion. */
export function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
