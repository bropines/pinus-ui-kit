// A colour picker in the kit's own theme (the browser's is a white system window): a
// saturation/brightness square, a hue strip, a hex field, the eyedropper where the browser has one,
// and ready colours. Changes are live while picking; onChange runs once when the picker closes.

import { kitString, P, text, type Label } from '../core/config';
import { el } from '../core/dom';
import { useStyles } from '../core/registry';
import { cx } from '../core/utils';
import { setValueHook } from '../core/valueHooks';
import { button } from '../primitives/button';
import { input } from '../primitives/input';
import { popover } from '../primitives/popover';
import { hexToHsv, hsvToHex, normalizeHex, type Hsv } from '../theme/color';
import { colorPickerStyles } from './settings.styles';

export interface ColorPickerOptions {
  value: string;
  ariaLabel: Label;
  /** Ready colours shown under the strips. */
  swatches?: readonly string[] | undefined;
  /** Every change while picking. */
  onInput?: ((hex: string) => void) | undefined;
  /** Once, when the picker closes with a different colour than it opened with. */
  onChange?: ((hex: string) => void) | undefined;
  /** Key for redraw(): the colour survives a locale redraw. */
  key?: string | undefined;
  className?: string | undefined;
}

const clamp = (n: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, n));

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };

/** Calls `fn` with the pointer position inside `area` (0..1) on press and while dragging. */
function dragArea(area: HTMLElement, fn: (x: number, y: number) => void): void {
  area.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    event.preventDefault();
    try {
      area.setPointerCapture(event.pointerId);
    } catch {
      /* synthetic events have no capturable pointer */
    }
    const at = (e: PointerEvent) => {
      const r = area.getBoundingClientRect();
      fn(clamp((e.clientX - r.left) / (r.width || 1)), clamp((e.clientY - r.top) / (r.height || 1)));
    };
    at(event);
    area.querySelector<HTMLElement>('[role=slider]')?.focus({ preventScroll: true });
    const up = () => {
      area.removeEventListener('pointermove', at);
      area.removeEventListener('pointerup', up);
      area.removeEventListener('pointercancel', up);
    };
    area.addEventListener('pointermove', at);
    area.addEventListener('pointerup', up);
    area.addEventListener('pointercancel', up);
  });
}

/** Reads the colour of a picker trigger. */
export function getColorPickerValue(trigger: HTMLElement): string {
  return trigger.dataset['value'] ?? '';
}

// Setters keyed by trigger, so redraw() and the project can move a picker without events
const setters = new WeakMap<HTMLElement, (hex: string) => void>();

/** Sets a picker's colour (no events). */
export function setColorPickerValue(trigger: HTMLElement, hex: string): void {
  const n = normalizeHex(hex);
  if (n) setters.get(trigger)?.(n);
}

/** A button showing the colour; it opens the picker. */
export function colorPicker(options: ColorPickerOptions): HTMLButtonElement {
  useStyles(colorPickerStyles);
  let hex = normalizeHex(options.value) ?? '#000000';
  let hsv = hexToHsv(hex);
  let opened = hex;

  const chip = el('span', { className: `${P}-ui-cp-chip` });
  const code = el('span', { className: `${P}-ui-cp-code` });
  const trigger = el('button', { type: 'button', className: cx(`${P}-ui-cp-trigger`, options.className) }, [chip, code]);
  trigger.setAttribute('aria-label', text(options.ariaLabel));
  if (options.key) trigger.dataset['key'] = options.key;

  const thumb = (label: string) => {
    const node = el('span', { className: `${P}-ui-cp-thumb`, tabIndex: 0 });
    node.setAttribute('role', 'slider');
    node.setAttribute('aria-label', label);
    return node;
  };
  const svThumb = thumb(kitString('colorShade'));
  const sv = el('div', { className: `${P}-ui-cp-sv` }, [svThumb]);
  const hueThumb = thumb(kitString('colorHue'));
  hueThumb.setAttribute('aria-valuemin', '0');
  hueThumb.setAttribute('aria-valuemax', '360');
  const hue = el('div', { className: `${P}-ui-cp-hue` }, [hueThumb]);
  const preview = el('span', { className: `${P}-ui-cp-preview` });
  const field = input({ ariaLabel: 'HEX', className: `${P}-ui-cp-hex` });
  field.spellcheck = false;
  field.maxLength = 7;

  const Dropper = (window as unknown as { EyeDropper?: EyeDropperCtor }).EyeDropper;
  const dropper = Dropper ? button({ icon: 'pipette', variant: 'ghost', size: 'icon', ariaLabel: kitString('colorPick'), title: kitString('colorPick') }) : null;

  const swatches = el('div', { className: `${P}-ui-cp-swatches` });
  for (const c of [...new Set((options.swatches ?? []).map((s) => normalizeHex(s)).filter((s): s is string => !!s))]) {
    const b = el('button', { type: 'button', className: `${P}-ui-cp-swatch`, title: c });
    b.style.background = c;
    b.setAttribute('aria-label', c);
    b.addEventListener('click', () => setHex(c));
    swatches.append(b);
  }

  function paint(fromField = false): void {
    chip.style.background = hex;
    preview.style.background = hex;
    code.textContent = hex;
    trigger.dataset['value'] = hex;
    sv.style.setProperty(`--${P}-cp-hue`, `hsl(${hsv.h} 100% 50%)`);
    svThumb.style.left = `${hsv.s * 100}%`;
    svThumb.style.top = `${(1 - hsv.v) * 100}%`;
    svThumb.style.background = hex;
    svThumb.setAttribute('aria-valuetext', hex);
    hueThumb.style.left = `${(hsv.h / 360) * 100}%`;
    hueThumb.style.background = `hsl(${hsv.h} 100% 50%)`;
    hueThumb.setAttribute('aria-valuenow', String(Math.round(hsv.h)));
    if (!fromField) field.value = hex;
  }

  function commitHsv(next: Hsv): void {
    hsv = next;
    hex = hsvToHex(hsv);
    paint();
    options.onInput?.(hex);
  }

  function setHex(next: string, fromField = false): void {
    hex = next;
    hsv = hexToHsv(next);
    paint(fromField);
    options.onInput?.(hex);
  }

  setters.set(trigger, (next) => {
    hex = next;
    hsv = hexToHsv(next);
    opened = next;
    paint();
  });

  setValueHook(trigger, { get: () => hex, set: (v) => setColorPickerValue(trigger, v) });

  dragArea(sv, (x, y) => commitHsv({ ...hsv, s: x, v: 1 - y }));
  dragArea(hue, (x) => commitHsv({ ...hsv, h: x * 360 }));
  svThumb.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 0.1 : 0.02;
    const d: Record<string, readonly [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
    const delta = d[e.key];
    if (!delta) return;
    e.preventDefault();
    commitHsv({ ...hsv, s: clamp(hsv.s + delta[0]), v: clamp(hsv.v + delta[1]) });
  });
  hueThumb.addEventListener('keydown', (e) => {
    const step = e.shiftKey ? 15 : 3;
    const d: Record<string, number> = { ArrowLeft: -step, ArrowDown: -step, ArrowRight: step, ArrowUp: step };
    const delta = d[e.key];
    if (delta === undefined) return;
    e.preventDefault();
    commitHsv({ ...hsv, h: (hsv.h + delta + 360) % 360 });
  });
  field.addEventListener('input', () => {
    const n = normalizeHex(field.value);
    if (n) setHex(n, true);
  });
  field.addEventListener('blur', () => (field.value = hex));
  field.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      pop.close();
    }
  });
  dropper?.addEventListener('click', () => {
    if (!Dropper) return;
    new Dropper()
      .open()
      .then((r) => {
        const n = normalizeHex(r.sRGBHex);
        if (n) setHex(n);
      })
      .catch(() => {});
  });

  const pop = popover({
    trigger,
    ariaLabel: text(options.ariaLabel),
    className: `${P}-ui-cp`,
    side: 'bottom',
    align: 'start',
    content: () => [sv, hue, el('div', { className: `${P}-ui-cp-row` }, [preview, field, dropper]), swatches.childElementCount ? swatches : null],
    onOpenChange: (open) => {
      if (open) {
        opened = hex;
        return;
      }
      if (hex !== opened) options.onChange?.(hex);
    },
  });

  paint();
  return trigger;
}
