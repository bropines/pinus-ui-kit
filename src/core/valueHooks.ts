// How redraw() reads and puts back the value of a control that is not a plain form field (tiles,
// combobox, colour picker, switch, slider). Components register themselves here when drawn.

export interface ValueHook {
  get(): string;
  set(value: string): void;
}

const hooks = new WeakMap<Element, ValueHook>();

export function setValueHook(node: Element, hook: ValueHook): void {
  hooks.set(node, hook);
}

export function getValueHook(node: Element): ValueHook | undefined {
  return hooks.get(node);
}
