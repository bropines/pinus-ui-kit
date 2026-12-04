import { P } from './config';
import { renderCss } from './css';

/** Splits a selector list on top-level commas (not the ones inside :is()/:where()). */
function splitSelectors(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < list.length; i++) {
    const ch = list[i];
    if (ch === '(') depth++;
    else if (ch === ')') depth--;
    else if (ch === ',' && depth === 0) {
      parts.push(list.slice(start, i).trim());
      start = i + 1;
    }
  }
  parts.push(list.slice(start).trim());
  return parts;
}

/**
 * The CSS for the page's light DOM. Each component rule (`.<prefix>-ui-*`) gets
 * `:is(.<prefix>-scope, .<prefix>-scope *)` on its first compound, which lifts it from one class to two:
 * enough to beat the site's element and class+element rules (`button`, `.post-card button`), while
 * two-class overrides written for a call site still win when this sheet comes first in <head>.
 */
export function lightDomCss(cssText: string, prefix: string = P): string {
  const ui = `.${prefix}-ui-`;
  const inScope = renderCss(':is(.__P__-scope, .__P__-scope *)', prefix);
  // Every prelude before a "{": rule selectors get boosted, at-rules and keyframe steps pass through
  return cssText.replace(/([^{};]+)\{/g, (whole, prelude: string) => {
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(prelude);
    const lead = m?.[1] ?? '';
    const list = m?.[2] ?? '';
    const trail = m?.[3] ?? '';
    if (!list || list.startsWith('@') || !list.includes(ui)) return whole;
    const boosted = splitSelectors(list).map((sel) => (sel.startsWith(ui) ? sel.replace(/^\.[\w-]+/, (cls) => cls + inScope) : sel));
    return `${lead}${boosted.join(', ')}${trail}{`;
  });
}
