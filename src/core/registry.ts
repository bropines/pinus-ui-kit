// Which kit CSS is in use. Each component asks for its own styles when it is drawn (useStyles), so
// a bundle that never draws a slider carries no slider rules into the page, and the sheets of every
// mounted root (the kit shadow root, a project's own root, the light DOM) grow to match.

import { P } from './config';
import { renderCss } from './css';

export interface StyleDef {
  readonly id: string;
  /** Position in the sheet: lower comes first (tokens and reset before components). */
  readonly order: number;
  /** CSS with the `__P__` prefix placeholder. */
  readonly css: string;
}

/** Declares a block of kit CSS. Pure: nothing is added until something uses it. */
export function defineStyles(id: string, order: number, cssText: string): StyleDef {
  return { id, order, css: cssText };
}

/** Something that shows the kit CSS (a shadow root, the document) and rebuilds when it grows. */
export interface StyleTarget {
  update(): void;
}

const used = new Map<string, StyleDef>();
const extras = new Map<string, StyleDef>();
const targets = new Set<StyleTarget>();
let extraOrder = 10000;

function refresh(): void {
  targets.forEach((target) => target.update());
}

/** Marks styles as in use; mounted roots get them on the spot. */
export function useStyles(...defs: StyleDef[]): void {
  let changed = false;
  for (const def of defs) {
    if (used.has(def.id)) continue;
    used.set(def.id, def);
    changed = true;
  }
  if (changed) refresh();
}

/** A screen's own CSS, after every kit rule. Idempotent per id; the same id replaces its text. */
export function addExtraStyles(id: string, cssText: string): void {
  const current = extras.get(id);
  if (current?.css === cssText) return;
  extras.set(id, { id, order: current?.order ?? extraOrder++, css: cssText });
  refresh();
}

/** The CSS of every style in use, in sheet order, with the current prefix. */
export function usedCss(): string {
  const kit = [...used.values()].sort((a, b) => a.order - b.order).map((def) => def.css);
  const own = [...extras.values()].sort((a, b) => a.order - b.order).map((def) => def.css);
  return renderCss([...kit, ...own].join('\n'), P);
}

/** The CSS of the given definitions, in sheet order, with a prefix. */
export function joinStyles(defs: readonly StyleDef[], prefix: string = P): string {
  return renderCss([...defs].sort((a, b) => a.order - b.order).map((def) => def.css).join('\n'), prefix);
}

export function addStyleTarget(target: StyleTarget): () => void {
  targets.add(target);
  target.update();
  return () => targets.delete(target);
}
