import { defineStyles, type StyleDef } from '../core/registry';

/** The searchable select: a trigger like the native select, a popover with a search field and a listbox. */
export const comboboxStyles: StyleDef = defineStyles(
  'combobox',
  135,
  String.raw`
.__P__-ui-combobox { display: inline-flex; align-items: center; justify-content: space-between; gap: 8px; width: 100%; min-width: 0; height: 36px;
  padding: 0 10px 0 12px; border: 1px solid var(--__P__-input); border-radius: var(--__P__-radius); background: transparent; color: var(--__P__-foreground);
  font-size: 14px; text-align: left; cursor: pointer; transition: border-color .15s, box-shadow .15s; }
.__P__-ui-combobox:hover { border-color: color-mix(in srgb, var(--__P__-foreground) 25%, var(--__P__-input)); }
.__P__-ui-combobox:disabled { opacity: .5; cursor: not-allowed; }
.__P__-ui-combobox[aria-expanded="true"] { border-color: var(--__P__-ring); }
.__P__-ui-combobox__value { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.__P__-ui-combobox__value--placeholder { color: var(--__P__-muted-foreground); }
.__P__-ui-combobox__chevron { opacity: .6; }
.__P__-ui-popover.__P__-ui-combobox__popover { display: flex; flex-direction: column; gap: 4px; width: auto; max-width: min(360px, calc(100vw - 16px)); padding: 4px; }
.__P__-ui-input.__P__-ui-combobox__search { height: 32px; }
.__P__-ui-combobox__list { list-style: none; margin: 0; padding: 0; max-height: min(280px, calc(45 * var(--__P__-vh, 1vh))); overflow-y: auto; overscroll-behavior: contain; }
.__P__-ui-combobox__option { display: flex; align-items: center; gap: 8px; padding: 6px 8px; border-radius: calc(var(--__P__-radius) - 2px); font-size: 13px; cursor: pointer; user-select: none; }
.__P__-ui-combobox__option[data-active] { background: var(--__P__-accent); color: var(--__P__-accent-foreground); }
.__P__-ui-combobox__option[aria-disabled="true"] { opacity: .5; cursor: not-allowed; }
.__P__-ui-combobox__label { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.__P__-ui-combobox__hint { flex: none; font-size: 12px; color: var(--__P__-muted-foreground); }
.__P__-ui-combobox__check { width: 14px; height: 14px; flex: none; }
.__P__-ui-combobox__empty { padding: 16px 8px; text-align: center; font-size: 13px; color: var(--__P__-muted-foreground); }
.__P__-ui-combobox__empty[hidden] { display: none; }
`
);
