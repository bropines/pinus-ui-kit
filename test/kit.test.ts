import { beforeAll, describe, expect, it, vi } from 'vitest';
import * as kit from '../src/index';
import { numberStepper } from '../src/primitives/numberStepper';
import { setKitMotion } from '../src/motion/motion';

// happy-dom has no visualViewport: stand one in, so the keyboard-inset code really runs
if (!window.visualViewport) {
  const vv = Object.assign(new EventTarget(), { height: window.innerHeight, offsetTop: 0 });
  Object.defineProperty(window, 'visualViewport', { value: vv, configurable: true });
}

beforeAll(() => kit.configureKit({ prefix: 'lt', strings: { search: () => 'Поиск' } }));

const root = () => kit.getKitRoot();
// A closed popover stays a moment for its exit animation (data-state="closed"): look in the open one
const OPEN_POP = '.lt-ui-popover:not([data-state="closed"])';
const sheetText = (r: ShadowRoot) =>
  (r as ShadowRoot & { adoptedStyleSheets: CSSStyleSheet[] }).adoptedStyleSheets
    .map((s) => Array.from(s.cssRules).map((rule) => rule.cssText).join('\n'))
    .join('\n') + Array.from(r.querySelectorAll('style')).map((s) => s.textContent).join('\n');

describe('configure and prefix', () => {
  it('rejects a bad prefix', () => {
    expect(() => kit.configureKit({ prefix: 'Bad-Prefix' })).toThrow();
  });

  it('names everything with the prefix', () => {
    const b = kit.button({ label: 'Go' });
    expect(b.className).toBe('lt-ui-btn lt-ui-btn--default lt-ui-btn--size-default');
    expect(kit.kitRootId()).toBe('lt-root');
    const css = kit.kitStyles();
    expect(css).toContain('.lt-ui-btn');
    expect(css).toContain('--lt-primary');
    expect(css).not.toMatch(/__P__|kdl/);
  });

  it('the host lives in <html>, styled through the CSSOM with all: initial and a font', () => {
    const host = root().host as HTMLElement;
    expect(host.parentNode).toBe(document.documentElement);
    expect(host.getAttribute('style')).toContain('all: initial');
    expect(host.style.getPropertyValue('z-index')).toBe('2147483000');
  });
});

describe('styles', () => {
  it('grows the shadow sheet only with the components drawn', () => {
    expect(sheetText(root())).not.toContain('.lt-ui-slider');
    kit.slider();
    expect(sheetText(root())).toContain('.lt-ui-slider');
  });

  it('motion CSS joins the sheet with its component, never the classic export', () => {
    expect(sheetText(root())).not.toContain('.lt-ui-stepper');
    numberStepper({ value: 1 });
    expect(sheetText(root())).toContain('.lt-ui-stepper');
    expect(sheetText(root())).toContain('--lt-ease-spring');
    expect(kit.kitStyles()).not.toContain('--lt-ease-spring');
    setKitMotion('off');
    expect((root().host as HTMLElement).dataset['motion']).toBe('off');
    setKitMotion(null);
  });

  it('uses adoptedStyleSheets when the root supports them', () => {
    const r = root() as ShadowRoot & { adoptedStyleSheets: CSSStyleSheet[] };
    expect(r.adoptedStyleSheets.length).toBeGreaterThan(0);
    expect(r.querySelector('style')).toBeNull();
  });

  it('styles a project root of its own', () => {
    const hostEl = document.createElement('div');
    const own = hostEl.attachShadow({ mode: 'open' });
    kit.mountKitStyles(own);
    kit.badge({ text: 'x' });
    expect(sheetText(own)).toContain('.lt-ui-badge');
  });

  it('falls back to <style> when constructed sheets are missing', async () => {
    const { sheetWriter } = await import('../src/core/sheets');
    const fake = document.createElement('div').attachShadow({ mode: 'open' });
    Object.defineProperty(fake, 'adoptedStyleSheets', { value: undefined, configurable: true });
    const writer = sheetWriter(fake, 'x-styles');
    writer.write('.a{color:red}');
    expect(writer.via).toBe('style');
    expect(fake.querySelector('style#x-styles')?.textContent).toBe('.a{color:red}');
  });

  it('light DOM rules get two classes', () => {
    expect(kit.lightDomCss('.lt-ui-x { a: b; }\n.lt-ui-y, .other { c: d; }')).toBe(
      '.lt-ui-x:is(.lt-scope, .lt-scope *) { a: b; }\n.lt-ui-y:is(.lt-scope, .lt-scope *), .other { c: d; }'
    );
  });

  it('addKitStyles replaces __P__ and is idempotent per id', () => {
    kit.addKitStyles('screen', '.__P__-screen { color: red; }');
    kit.addKitStyles('screen', '.__P__-screen { color: red; }');
    expect(sheetText(root()).match(/\.lt-screen/g)?.length).toBe(1);
  });
});

describe('theme', () => {
  it('data-theme and data-accent on the host; null removes them', () => {
    kit.setKitTheme('light');
    kit.setKitAccent('green');
    const host = root().host as HTMLElement;
    expect(host.dataset['theme']).toBe('light');
    expect(host.dataset['accent']).toBe('green');
    expect(sheetText(root())).toContain('[data-accent="green"]');
    kit.setKitTheme(null);
    kit.setKitAccent(null);
    expect(host.hasAttribute('data-theme')).toBe(false);
    expect(host.hasAttribute('data-accent')).toBe(false);
  });

  it('palettes become inline tokens and clear again', () => {
    const node = document.createElement('div');
    const sepia = kit.PRESETS.find((p) => p.id === 'sepia')!;
    kit.applyPalette(node, sepia);
    expect(node.style.getPropertyValue('--lt-background')).toBe('#efe6d6');
    expect(node.style.getPropertyValue('--lt-primary-foreground')).toBe('#ffffff');
    expect(node.style.colorScheme).toBe('light');
    kit.applyPalette(node, null);
    expect(node.style.getPropertyValue('--lt-background')).toBe('');
  });

  it('colour maths', () => {
    expect(kit.normalizeHex('ABC')).toBe('#aabbcc');
    expect(kit.normalizeHex('#12345')).toBeNull();
    expect(kit.hsvToHex(kit.hexToHsv('#3b82f6'))).toBe('#3b82f6');
    expect(kit.mixHex('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(kit.readableOn('#ffffff')).toBe('#111111');
    expect(kit.parseColor('rgb(10 20 30 / 50%)')).toEqual({ r: 10, g: 20, b: 30, a: 0.5 });
    expect(kit.isDarkPalette({ bg: '#000' })).toBe(true);
  });

  it('site vars and backdrops use the prefix', () => {
    const vars = kit.paletteVars(kit.PRESETS[0]!);
    expect(vars['--lt-t-bg']).toBe('#111113');
    expect(kit.backdropLayers({ kind: 'dots' })).toContain('var(--lt-t-text)');
    expect(kit.safeImageUrl('javascript:alert(1)')).toBeNull();
  });
});

describe('overlays', () => {
  it('a sheet closes on a click on the backdrop, not on pointerdown, and never on resize', () => {
    const onClose = vi.fn();
    const s = kit.sheet({ title: 'S', side: 'bottom', onClose });
    s.open();
    const overlay = root().querySelector<HTMLElement>('.lt-ui-overlay')!;
    overlay.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
    window.dispatchEvent(new Event('resize'));
    expect(s.isOpen()).toBe(true);
    overlay.dispatchEvent(new MouseEvent('click', { bubbles: true, composed: true }));
    expect(s.isOpen()).toBe(false);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('Escape closes the topmost layer only', () => {
    const d = kit.dialog({ title: 'D' });
    d.open();
    const trigger = kit.button({ label: 'p' });
    d.body.append(trigger);
    const p = kit.popover({ trigger, content: 'x' });
    p.open();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(p.isOpen()).toBe(false);
    expect(d.isOpen()).toBe(true);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(d.isOpen()).toBe(false);
  });

  it('kit strings come from configureKit, factories read at draw time', () => {
    const c = kit.combobox({ options: [{ value: 'a', label: 'A' }], ariaLabel: 'L' });
    document.documentElement.append(c);
    c.click();
    expect(root().querySelector<HTMLInputElement>('.lt-ui-combobox__search')!.placeholder).toBe('Поиск');
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    c.remove();
  });

  it('follows the fullscreen element and comes back', () => {
    const stage = document.createElement('div');
    document.documentElement.append(stage);
    Object.defineProperty(document, 'fullscreenElement', { value: stage, configurable: true });
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(root().host.parentNode).toBe(stage);
    Object.defineProperty(document, 'fullscreenElement', { value: null, configurable: true });
    document.dispatchEvent(new Event('fullscreenchange'));
    expect(root().host.parentNode).toBe(document.documentElement);
    stage.remove();
  });

  it('measures the keyboard inset from visualViewport', () => {
    const vv = window.visualViewport as VisualViewport;
    Object.defineProperty(vv, 'height', { value: window.innerHeight - 300, configurable: true });
    Object.defineProperty(vv, 'offsetTop', { value: 0, configurable: true });
    vv.dispatchEvent(new Event('resize'));
    expect((root().host as HTMLElement).style.getPropertyValue('--lt-kb')).toBe('300px');
  });
});

describe('combobox', () => {
  const langs = [
    { value: 'fr', label: 'Français', hint: 'French' },
    { value: 'de', label: 'Deutsch', hint: 'German' },
    { value: 'en', label: 'English' },
    { value: 'ru', label: 'Русский', keywords: 'russian' },
    { value: 'ja', label: '日本語', hint: 'Japanese' },
  ];

  it('filters by label without diacritics, value, hint and keywords; prefix matches first', () => {
    expect(kit.filterOptions(langs, 'francais').map((o) => o.value)).toEqual(['fr']);
    expect(kit.filterOptions(langs, 'russian').map((o) => o.value)).toEqual(['ru']);
    expect(kit.filterOptions(langs, 'ja').map((o) => o.value)).toEqual(['ja']);
    expect(kit.filterOptions(langs, 'e').map((o) => o.value).slice(0, 1)).toEqual(['en']);
  });

  it('picks with the keyboard and reports once', () => {
    const onChange = vi.fn();
    const c = kit.combobox({ options: langs, value: 'en', ariaLabel: 'Language', onChange });
    document.documentElement.append(c);
    expect(c.textContent).toContain('English');
    c.click();
    const search = root().querySelector<HTMLInputElement>(`${OPEN_POP} .lt-ui-combobox__search`)!;
    search.value = 'deu';
    search.dispatchEvent(new Event('input'));
    expect(root().querySelectorAll(`${OPEN_POP} .lt-ui-combobox__option`).length).toBe(1);
    search.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    expect(onChange).toHaveBeenCalledWith('de');
    expect(kit.getComboboxValue(c)).toBe('de');
    expect(c.textContent).toContain('Deutsch');
    c.remove();
  });
});

describe('settings pattern', () => {
  it('tiles: radio group, arrows move and choose, previews are any element', () => {
    const onChange = vi.fn();
    const tiles = kit.optionTiles({
      ariaLabel: 'Corner',
      value: 'br',
      onChange,
      options: [
        { value: 'bl', label: 'Bottom left', preview: () => kit.schematic([{ kind: 'rect', x: 4, y: 4, w: 52, h: 32, tone: 'dim' }]) },
        { value: 'br', label: 'Bottom right', preview: () => kit.cornerSample('8px') },
      ],
    });
    expect(tiles.getAttribute('role')).toBe('radiogroup');
    expect(tiles.querySelector('svg.lt-ui-schem rect.lt-ui-schem__dim')).not.toBeNull();
    const [bl, br] = Array.from(tiles.querySelectorAll<HTMLButtonElement>('[role=radio]'));
    expect(br!.getAttribute('aria-checked')).toBe('true');
    expect(br!.tabIndex).toBe(0);
    br!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(onChange).toHaveBeenCalledWith('bl');
    expect(bl!.getAttribute('aria-checked')).toBe('true');
  });

  it('optionSetting shows the chosen option\'s example and keeps it in step', () => {
    const row = kit.optionSetting({
      label: 'Names',
      value: 'date',
      options: [
        { value: 'date', label: 'Date', example: '2026-12-04 Title.zip', preview: () => kit.glyph('D') },
        { value: 'id', label: 'Id', example: '123456.zip', preview: () => kit.glyph('#') },
      ],
    });
    const example = row.querySelector<HTMLElement>('.lt-ui-set__example')!;
    expect(example.textContent).toBe('2026-12-04 Title.zip');
    row.querySelectorAll<HTMLButtonElement>('[role=radio]')[1]!.click();
    expect(example.textContent).toBe('123456.zip');
  });

  it('previewSlot draws the project content and refreshes it', () => {
    let n = 0;
    const slot = kit.previewSlot({ caption: 'Live', render: () => kit.el('span', { textContent: `draw ${++n}` }) });
    expect(slot.frame.textContent).toBe('draw 1');
    slot.flush();
    expect(slot.frame.textContent).toBe('draw 2');
    expect(slot.element.querySelector('.lt-ui-mock__caption')!.textContent).toBe('Live');
  });

  it('colour picker: chip shows the colour, value hook moves it', () => {
    const cp = kit.colorPicker({ value: '#ABC', ariaLabel: 'Accent', swatches: ['#f00', 'nope'] });
    expect(kit.getColorPickerValue(cp)).toBe('#aabbcc');
    kit.setColorPickerValue(cp, '#123456');
    expect(cp.textContent).toBe('#123456');
  });
});

describe('redraw on locale change', () => {
  it('keeps unsaved values, the chosen tile and focus', () => {
    let locale = 'en';
    const words = { en: { name: 'Name' }, ru: { name: 'Имя' } } as const;
    const host = document.createElement('div');
    document.documentElement.append(host);
    const saved = { name: 'saved', corner: 'bl', on: false };
    const handle = kit.redrawable(host, () => [
      kit.field({ label: words[locale as 'en' | 'ru'].name, control: kit.input({ key: 'name', value: saved.name }) }),
      kit.optionTiles({ key: 'corner', ariaLabel: 'c', value: saved.corner, options: [{ value: 'bl', label: 'L' }, { value: 'br', label: 'R' }] }),
      kit.switchControl({ key: 'on', checked: saved.on }),
    ]);
    const input = host.querySelector<HTMLInputElement>('input')!;
    input.value = 'typed, not saved';
    input.focus();
    host.querySelectorAll<HTMLButtonElement>('[role=radio]')[1]!.click();
    host.querySelector<HTMLButtonElement>('[role=switch]')!.click();
    locale = 'ru';
    kit.localeChanged();
    expect(host.querySelector('label')!.textContent).toBe('Имя');
    const again = host.querySelector<HTMLInputElement>('input')!;
    expect(again).not.toBe(input);
    expect(again.value).toBe('typed, not saved');
    expect(host.querySelector('[role=radio][aria-checked=true]')!.getAttribute('data-value')).toBe('br');
    expect(host.querySelector('[role=switch]')!.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(again);
    handle.dispose();
    host.remove();
  });
});

describe('icons', () => {
  it('uses the project registry first, then the kit set, built without markup', () => {
    kit.configureKit({
      icons: (name, className) => (name === 'star' ? kit.svgEl('svg', { class: className, 'data-own': '1' }) : null),
    });
    expect(kit.kitIcon('star').getAttribute('data-own')).toBe('1');
    expect(kit.kitIcon('star').classList.contains('lt-ui-icon')).toBe(true);
    expect(kit.kitIcon('x').querySelectorAll('path').length).toBe(2);
    expect(kit.kitIcon('unknown-name').tagName.toLowerCase()).toBe('svg');
    kit.configureKit({ icons: null });
  });
});

describe('a project root of its own (configureKit({ root }))', () => {
  it('portals into it, puts theme and keyboard inset on its host, creates no kit host', () => {
    const projectHost = document.createElement('div');
    document.documentElement.append(projectHost);
    const own = projectHost.attachShadow({ mode: 'open' });
    kit.configureKit({ root: () => own });
    kit.portal(kit.el('div', { className: 'mine' }));
    expect(own.querySelector('.mine')).not.toBeNull();
    kit.setKitTheme('light');
    expect(projectHost.dataset['theme']).toBe('light');
    expect(projectHost.style.getPropertyValue('--lt-kb')).not.toBe('');
    kit.configureKit({ root: null });
    projectHost.remove();
  });
});

describe('slider through its wrapper', () => {
  it('finds the input by the prefixed class (kdl), reads and sets the value', () => {
    kit.configureKit({ prefix: 'kdl' });
    try {
      const wrap = kit.slider({ min: 0, max: 10, value: 3 });
      expect(wrap.querySelector('input.kdl-ui-slider__input')).not.toBeNull();
      expect(kit.getSliderValue(wrap)).toBe(3);
      kit.setSliderValue(wrap, 7);
      expect(kit.getSliderValue(wrap)).toBe(7);
    } finally {
      kit.configureKit({ prefix: 'lt' });
    }
  });
});
