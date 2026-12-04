import { el } from '../core/dom';
import { cx } from '../core/utils';
import { applyControlOptions, type ControlOptions } from './input';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { inputStyles } from './input.styles';
import { selectStyles } from './select.styles';

export type SelectOption = string | { value: string; label?: string; disabled?: boolean };

export interface SelectOptions extends ControlOptions {
  options: SelectOption[];
}

/** Native <select> styled like shadcn's trigger; keeps native keyboard and mobile pickers. */
export function select(options: SelectOptions): HTMLSelectElement {
  useStyles(inputStyles, selectStyles);
  const node = el(
    'select',
    { className: cx(`${P}-ui-select`, options.className) },
    options.options.map((opt) => {
      const o = typeof opt === 'string' ? { value: opt } : opt;
      return el('option', { value: o.value, textContent: o.label ?? o.value, disabled: !!o.disabled });
    })
  );
  applyControlOptions(node, options);
  return node;
}
