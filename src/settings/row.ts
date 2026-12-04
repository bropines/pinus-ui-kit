// One setting: label, control, hint, and an example for the option that is chosen right now
// (BetterFanbox's optionHints). optionSetting() builds the whole row for a choice, with tiles, a
// native select or a searchable combobox, and keeps the example in step without a redraw.

import { P, text, type Label } from '../core/config';
import { el, type Child } from '../core/dom';
import { useStyles } from '../core/registry';
import { cx } from '../core/utils';
import { combobox } from '../primitives/combobox';
import { select } from '../primitives/select';
import { rowStyles } from './settings.styles';
import { optionTiles, type TileOption } from './tiles';

export interface SettingRowOptions {
  label: Label;
  control: Child;
  hint?: Label | undefined;
  /** Text under the control (an example of the current value). Update it with setSettingExample(). */
  example?: Label | null | undefined;
  /** Unit after the control ("px", "s"). */
  unit?: Label | undefined;
  /** Control below the label, full width (tiles, text areas). */
  stacked?: boolean | undefined;
  /** A small tag after the label ("advanced"). */
  badge?: Label | undefined;
  className?: string | undefined;
}

/** A settings row (`.<prefix>-ui-set`). */
export function settingRow(options: SettingRowOptions): HTMLDivElement {
  useStyles(rowStyles);
  const example = el('div', { className: `${P}-ui-set__example` });
  example.setAttribute('aria-live', 'polite');
  const row = el('div', { className: cx(`${P}-ui-set`, options.stacked && `${P}-ui-set--stack`, options.className) }, [
    el('div', { className: `${P}-ui-set__label` }, [
      text(options.label),
      options.badge ? el('span', { className: `${P}-ui-set__badge`, textContent: text(options.badge) }) : null,
    ]),
    el('div', { className: `${P}-ui-set__control` }, [
      options.control,
      options.unit ? el('span', { className: `${P}-ui-set__unit`, textContent: text(options.unit) }) : null,
    ]),
    options.hint ? el('div', { className: `${P}-ui-set__hint`, textContent: text(options.hint) }) : null,
    example,
  ]);
  setSettingExample(row, options.example ?? null);
  return row;
}

/** Shows (or hides, for null/empty) the example under a row's control. */
export function setSettingExample(row: HTMLElement, example: Label | null): void {
  const node = row.querySelector<HTMLElement>(`:scope > .${P}-ui-set__example`);
  if (!node) return;
  const value = text(example);
  node.textContent = value;
  node.hidden = !value;
}

export interface ChoiceOption<V extends string = string> extends TileOption<V> {
  /** The example shown under the control while this option is chosen. */
  example?: Label | undefined;
  /** Extra words the combobox search matches. */
  keywords?: string | undefined;
}

export interface OptionSettingOptions<V extends string = string> {
  label: Label;
  hint?: Label | undefined;
  options: ReadonlyArray<ChoiceOption<V>>;
  value: V;
  onChange?: ((value: V) => void) | undefined;
  /** 'tiles' (default when options have previews), 'select', or 'combobox' (with search, for long lists). */
  mode?: 'tiles' | 'select' | 'combobox' | undefined;
  badge?: Label | undefined;
  key?: string | undefined;
  className?: string | undefined;
}

/** A choice as a full row: control, hint, and the chosen option's example kept in step. */
export function optionSetting<V extends string>(options: OptionSettingOptions<V>): HTMLDivElement {
  const mode = options.mode ?? (options.options.some((o) => o.preview) ? 'tiles' : 'select');
  const exampleOf = (value: string) => options.options.find((o) => o.value === value)?.example ?? null;
  let row: HTMLDivElement | null = null;
  const changed = (value: V) => {
    if (row) setSettingExample(row, exampleOf(value));
    options.onChange?.(value);
  };
  let control: HTMLElement;
  if (mode === 'tiles') {
    control = optionTiles({ options: options.options, value: options.value, ariaLabel: options.label, onChange: changed, key: options.key });
  } else if (mode === 'combobox') {
    control = combobox({
      options: options.options.map((o) => ({ value: o.value, label: o.label, hint: o.hint, keywords: o.keywords, disabled: o.disabled })),
      value: options.value,
      ariaLabel: options.label,
      onChange: (v) => changed(v as V),
      key: options.key,
    });
  } else {
    const node = select({
      value: options.value,
      ariaLabel: text(options.label),
      options: options.options.map((o) => ({ value: o.value, label: text(o.label), disabled: !!o.disabled })),
      onChange: (v) => changed(v as V),
    });
    if (options.key) node.dataset['key'] = options.key;
    control = node;
  }
  row = settingRow({
    label: options.label,
    hint: options.hint,
    control,
    stacked: mode === 'tiles',
    badge: options.badge,
    example: exampleOf(options.value),
    className: options.className,
  });
  return row;
}
