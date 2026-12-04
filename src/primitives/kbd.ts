import { el } from '../core/dom';
import { cx } from '../core/utils';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { kbdStyles } from './kbd.styles';

export interface KbdOptions {
  className?: string;
}

/** One key ("Esc") or a combo (["Ctrl", "K"]) rendered as <kbd> elements. */
export function kbd(keys: string | string[], options: KbdOptions = {}): HTMLElement {
  useStyles(kbdStyles);
  const list = Array.isArray(keys) ? keys : [keys];
  if (list.length === 1) return el('kbd', { className: cx(`${P}-ui-kbd`, options.className), textContent: list[0] });
  return el(
    'kbd',
    { className: cx(`${P}-ui-kbd-group`, options.className) },
    list.map((key) => el('kbd', { className: `${P}-ui-kbd`, textContent: key }))
  );
}
