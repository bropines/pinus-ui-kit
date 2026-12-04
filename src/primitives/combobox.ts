// A select with search, for long lists (Lens has 100+ languages): a trigger button that opens a
// popover with a search field and a listbox. Matching ignores case and diacritics and looks at the
// label, the value, the hint and extra keywords; labels that start with the query come first.

import { kitString, P, text, type Label } from '../core/config';
import { el } from '../core/dom';
import { kitIcon } from '../core/icons';
import { useStyles } from '../core/registry';
import { cx, uid } from '../core/utils';
import { setValueHook } from '../core/valueHooks';
import { inputStyles } from './input.styles';
import { comboboxStyles } from './combobox.styles';
import { popover } from './popover';
import { popoverStyles } from './popover.styles';

export interface ComboboxOption {
  value: string;
  label: Label;
  /** A quieter second text on the right (a native name, a code). */
  hint?: Label | undefined;
  /** Extra words the search matches (aliases, codes). */
  keywords?: string | undefined;
  disabled?: boolean | undefined;
}

export interface ComboboxOptions {
  options: readonly ComboboxOption[];
  value?: string | null | undefined;
  ariaLabel: Label;
  /** Trigger text while nothing is chosen. */
  placeholder?: Label | undefined;
  /** Placeholder of the search field (default: the kit's "Search"). */
  searchPlaceholder?: Label | undefined;
  /** Text when nothing matches (default: the kit's "Nothing found"). */
  emptyText?: Label | undefined;
  onChange?: ((value: string) => void) | undefined;
  disabled?: boolean | undefined;
  /** Key for redraw(): the chosen value survives a locale redraw. */
  key?: string | undefined;
  id?: string | undefined;
  className?: string | undefined;
}

/** Lowercase, without diacritics: "Français" matches "francais". */
export function foldText(value: string): string {
  return value.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/** The options that match a query, label-prefix matches first (stable otherwise). */
export function filterOptions<T extends ComboboxOption>(options: readonly T[], query: string): T[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [...options];
  const scored: Array<{ option: T; rank: number; index: number }> = [];
  options.forEach((option, index) => {
    const label = foldText(text(option.label));
    const hay = `${label} ${foldText(option.value)} ${foldText(text(option.hint))} ${foldText(option.keywords ?? '')}`;
    if (!words.every((w) => hay.includes(w))) return;
    const first = words[0] ?? '';
    scored.push({ option, rank: label.startsWith(first) ? 0 : label.includes(first) ? 1 : 2, index });
  });
  return scored.sort((a, b) => a.rank - b.rank || a.index - b.index).map((s) => s.option);
}

const setters = new WeakMap<HTMLElement, (value: string | null) => void>();

/** The chosen value of a combobox trigger ('' when none). */
export function getComboboxValue(trigger: HTMLElement): string {
  return trigger.dataset['value'] ?? '';
}

/** Chooses a value (no event); null or an unknown value clears it. */
export function setComboboxValue(trigger: HTMLElement, value: string | null): void {
  setters.get(trigger)?.(value);
}

export function combobox(options: ComboboxOptions): HTMLButtonElement {
  useStyles(inputStyles, popoverStyles, comboboxStyles);
  const listId = uid(`${P}-ui-combobox`);
  const valueText = el('span', { className: `${P}-ui-combobox__value` });
  const trigger = el('button', { type: 'button', className: cx(`${P}-ui-combobox`, options.className), disabled: !!options.disabled }, [
    valueText,
    kitIcon('chevrons-up-down', `${P}-ui-combobox__chevron`),
  ]);
  trigger.setAttribute('aria-label', text(options.ariaLabel));
  if (options.id) trigger.id = options.id;
  if (options.key) trigger.dataset['key'] = options.key;

  const search = el('input', { type: 'text', className: `${P}-ui-input ${P}-ui-combobox__search`, autocomplete: 'off', spellcheck: false });
  search.setAttribute('role', 'combobox');
  search.setAttribute('aria-autocomplete', 'list');
  search.setAttribute('aria-expanded', 'true');
  search.setAttribute('aria-controls', listId);
  search.placeholder = text(options.searchPlaceholder ?? kitString('search'));
  search.setAttribute('aria-label', search.placeholder);
  const list = el('ul', { id: listId, className: `${P}-ui-combobox__list` });
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', text(options.ariaLabel));
  const empty = el('div', { className: `${P}-ui-combobox__empty`, textContent: text(options.emptyText ?? kitString('noResults')) });

  let current: string | null = null;
  let shown: ComboboxOption[] = [];
  let active = -1;

  const show = (value: string | null) => {
    const option = value === null ? undefined : options.options.find((o) => o.value === value);
    current = option ? option.value : null;
    trigger.dataset['value'] = current ?? '';
    valueText.textContent = option ? text(option.label) : text(options.placeholder);
    valueText.classList.toggle(`${P}-ui-combobox__value--placeholder`, !option);
  };
  setters.set(trigger, show);
  setValueHook(trigger, { get: () => current ?? '', set: (v) => show(v || null) });

  const setActive = (index: number, scroll = true) => {
    const items = list.children;
    if (active >= 0) items[active]?.removeAttribute('data-active');
    active = index;
    const item = items[index] as HTMLElement | undefined;
    if (!item) {
      search.removeAttribute('aria-activedescendant');
      return;
    }
    item.setAttribute('data-active', '');
    search.setAttribute('aria-activedescendant', item.id);
    if (scroll && typeof item.scrollIntoView === 'function') item.scrollIntoView({ block: 'nearest' });
  };

  const choose = (option: ComboboxOption) => {
    if (option.disabled) return;
    const changed = option.value !== current;
    show(option.value);
    pop.close();
    if (changed) options.onChange?.(option.value);
  };

  const render = () => {
    shown = filterOptions(options.options, search.value);
    list.replaceChildren(
      ...shown.map((option, i) => {
        const item = el('li', { id: `${listId}-${i}`, className: `${P}-ui-combobox__option` }, [
          el('span', { className: `${P}-ui-combobox__label`, textContent: text(option.label) }),
          option.hint ? el('span', { className: `${P}-ui-combobox__hint`, textContent: text(option.hint) }) : null,
          option.value === current ? kitIcon('check', `${P}-ui-combobox__check`) : null,
        ]);
        item.setAttribute('role', 'option');
        // Tests and projects find an option by its value, not by its (translated) text
        item.dataset['value'] = option.value;
        item.setAttribute('aria-selected', String(option.value === current));
        if (option.disabled) item.setAttribute('aria-disabled', 'true');
        // pointerdown, not click: keeps focus in the search field until the choice is made
        item.addEventListener('pointerdown', (e) => e.preventDefault());
        item.addEventListener('click', () => choose(option));
        item.addEventListener('pointermove', () => active !== i && setActive(i, false));
        return item;
      })
    );
    empty.hidden = shown.length > 0;
    const selected = shown.findIndex((o) => o.value === current);
    active = -1;
    setActive(search.value ? shown.findIndex((o) => !o.disabled) : Math.max(0, selected));
  };

  search.addEventListener('input', render);
  search.addEventListener('keydown', (event) => {
    const enabled = (from: number, dir: number) => {
      for (let i = from; i >= 0 && i < shown.length; i += dir) if (!shown[i]?.disabled) return i;
      return -1;
    };
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const dir = event.key === 'ArrowDown' ? 1 : -1;
      const next = enabled(active + dir, dir);
      if (next >= 0) setActive(next);
    } else if (event.key === 'PageDown' || event.key === 'PageUp') {
      event.preventDefault();
      const dir = event.key === 'PageDown' ? 1 : -1;
      const next = enabled(Math.min(shown.length - 1, Math.max(0, active + dir * 8)), dir);
      if (next >= 0) setActive(next);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const option = shown[active];
      if (option) choose(option);
    } else if (event.key === 'Tab') {
      pop.close();
    }
  });

  const pop = popover({
    trigger,
    ariaLabel: text(options.ariaLabel),
    className: `${P}-ui-combobox__popover`,
    side: 'bottom',
    align: 'start',
    content: () => [search, list, empty],
    onOpenChange: (open) => {
      trigger.setAttribute('aria-expanded', String(open));
      if (!open) return;
      pop.element.style.minWidth = `${Math.max(220, trigger.offsetWidth)}px`;
      search.value = '';
      render();
    },
  });
  trigger.setAttribute('aria-haspopup', 'listbox');

  // Typing on the closed trigger opens it and starts the search
  trigger.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      pop.open();
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && event.key !== ' ') {
      event.preventDefault();
      pop.open();
      search.value = event.key;
      render();
    }
  });

  show(options.value ?? null);
  return trigger;
}
