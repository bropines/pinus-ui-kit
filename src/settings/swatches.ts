// Small samples for option tiles (from BetterFanbox): palette stripes, light/dark halves, colour
// dots, glyphs, corner radii, backdrops, fonts. They only draw; colours go in through the CSSOM.

import { P } from '../core/config';
import { el } from '../core/dom';
import { kitIcon } from '../core/icons';
import { useStyles } from '../core/registry';
import { applyTokens, type PaletteBase } from '../theme/palette';
import { backdropLayers, paletteVars, type Backdrop } from '../theme/backdrop';
import { swatchStyles } from './settings.styles';

/** Three stripes of a palette: page, cards, accent. */
export function paletteSwatch(p: Pick<PaletteBase, 'bg' | 'surface' | 'accent'>): HTMLElement {
  useStyles(swatchStyles);
  const node = el('span', { className: `${P}-ui-sw` });
  node.style.background = `linear-gradient(90deg, ${p.bg} 0 42%, ${p.surface} 42% 76%, ${p.accent} 76%)`;
  return node;
}

/** Light and dark halves: "like the system". */
export function splitSwatch(light: string, dark: string): HTMLElement {
  useStyles(swatchStyles);
  const node = el('span', { className: `${P}-ui-sw` });
  node.style.background = `linear-gradient(135deg, ${light} 0 50%, ${dark} 50%)`;
  return node;
}

/** A colour dot; null draws a dashed empty ring ("none" / "from the theme"). */
export function colorDot(color: string | null | undefined): HTMLElement {
  useStyles(swatchStyles);
  const node = el('span', { className: `${P}-ui-sw-dot` });
  if (color) node.style.background = color;
  else node.classList.add(`${P}-ui-sw-dot--none`);
  return node;
}

/** A glyph instead of a colour, for options like "auto". */
export function glyph(value: string): HTMLElement {
  useStyles(swatchStyles);
  return el('span', { className: `${P}-ui-sw-text`, textContent: value });
}

/** A square with the given corner radius (any CSS length, e.g. "8px"). */
export function cornerSample(radius: string): HTMLElement {
  useStyles(swatchStyles);
  const node = el('span', { className: `${P}-ui-sw-corner` });
  node.style.borderRadius = radius;
  return node;
}

/** "Aa" in a font family. */
export function fontSample(family: string, sample = 'Aa'): HTMLElement {
  useStyles(swatchStyles);
  const node = el('span', { className: `${P}-ui-sw-font`, textContent: sample });
  node.style.fontFamily = family;
  return node;
}

/** A backdrop tile drawn with a palette. */
export function backdropSample(base: PaletteBase, b: Backdrop): HTMLElement {
  useStyles(swatchStyles);
  const node = el('span', { className: `${P}-ui-sw ${P}-ui-sw-backdrop` });
  applyTokens(node, paletteVars(base));
  const layers = backdropLayers(b);
  // Twice: the page tints are faint, a small tile needs them stronger to show the difference
  node.style.background = layers ? (b.kind === 'image' ? `${layers}, ${base.bg}` : `${layers}, ${layers}, ${base.bg}`) : base.bg;
  if (!layers && b.kind === 'image') node.append(kitIcon('image'));
  return node;
}
