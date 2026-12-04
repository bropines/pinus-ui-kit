// Options as tiles, each with a sample of what it does (a colour, a size, a corner, a schematic):
// a radio group with arrow-key navigation. The sample is any element factory, HTML or SVG.

import { P, text, type Label } from '../core/config';
import { el } from '../core/dom';
import { useStyles } from '../core/registry';
import { cx } from '../core/utils';
import { setValueHook } from '../core/valueHooks';
import { tilesStyles } from './settings.styles';

export interface TileOption<V extends string = string> {
  value: V;
  label: Label;
  /** The sample drawn above the label; any element (createElementNS SVG included). Called once per draw. */
  preview?: ((value: V) => Element | null | undefined) | undefined;
  /** A second, quieter line under the label. */
  hint?: Label | undefined;
  disabled?: boolean | undefined;
}

export interface OptionTilesOptions<V extends string = string> {
  options: ReadonlyArray<TileOption<V>>;
  value: V;
  ariaLabel: Label;
  onChange?: ((value: V) => void) | undefined;
  /** Minimum tile width in px (default 104). */
  minWidth?: number | undefined;
  /** Sample height in px (default 38). */
  sampleHeight?: number | undefined;
  /** Key for redraw(): the chosen value survives a locale redraw. */
  key?: string | undefined;
  className?: string | undefined;
}

const tileValue = (tile: Element) => tile.getAttribute('data-value') ?? '';

function tilesOf(group: HTMLElement): HTMLButtonElement[] {
  return Array.from(group.querySelectorAll<HTMLButtonElement>(`:scope > .${P}-ui-tile`));
}

/** Marks the tile with this value as chosen (no event). */
export function setTilesValue(group: HTMLElement, value: string): void {
  for (const tile of tilesOf(group)) {
    const on = tileValue(tile) === value;
    tile.setAttribute('aria-checked', String(on));
    tile.tabIndex = on ? 0 : -1;
  }
  group.dataset['value'] = value;
}

export function getTilesValue(group: HTMLElement): string {
  return group.dataset['value'] ?? '';
}

/** The tiles: `role="radiogroup"`, one `role="radio"` button per option. */
export function optionTiles<V extends string>(options: OptionTilesOptions<V>): HTMLDivElement {
  useStyles(tilesStyles);
  const group = el('div', { className: cx(`${P}-ui-tiles`, options.className) });
  group.setAttribute('role', 'radiogroup');
  group.setAttribute('aria-label', text(options.ariaLabel));
  if (options.key) group.dataset['key'] = options.key;
  if (options.minWidth) group.style.setProperty(`--${P}-tile-min`, `${options.minWidth}px`);
  if (options.sampleHeight) group.style.setProperty(`--${P}-tile-sample`, `${options.sampleHeight}px`);

  const choose = (tile: HTMLButtonElement, focus: boolean) => {
    const value = tileValue(tile) as V;
    if (value === getTilesValue(group)) return;
    setTilesValue(group, value);
    if (focus) tile.focus();
    options.onChange?.(value);
  };

  for (const o of options.options) {
    const label = text(o.label);
    const sample = o.preview?.(o.value);
    const tile = el('button', { type: 'button', className: `${P}-ui-tile`, title: label, disabled: !!o.disabled }, [
      sample ? el('span', { className: `${P}-ui-tile__sample` }, [sample]) : null,
      el('span', { className: `${P}-ui-tile__label`, textContent: label }),
      o.hint ? el('span', { className: `${P}-ui-tile__hint`, textContent: text(o.hint) }) : null,
    ]);
    tile.setAttribute('role', 'radio');
    tile.setAttribute('data-value', o.value);
    tile.addEventListener('click', () => choose(tile, false));
    group.append(tile);
  }

  group.addEventListener('keydown', (event) => {
    const tiles = tilesOf(group).filter((t) => !t.disabled);
    const current = tiles.indexOf(event.target as HTMLButtonElement);
    if (current < 0) return;
    const step: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    let next = -1;
    if (event.key in step) next = (current + (step[event.key] ?? 0) + tiles.length) % tiles.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tiles.length - 1;
    const target = tiles[next];
    if (!target) return;
    event.preventDefault();
    choose(target, true);
  });

  setTilesValue(group, options.value);
  setValueHook(group, { get: () => getTilesValue(group), set: (v) => setTilesValue(group, v) });
  // A group whose value matches no tile still needs one tab stop
  const tiles = tilesOf(group);
  if (!tiles.some((t) => t.tabIndex === 0) && tiles[0]) tiles[0].tabIndex = 0;
  return group;
}
