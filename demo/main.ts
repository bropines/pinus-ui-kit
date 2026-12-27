// The kit's demo and playground: every component, the settings pattern (tiles with samples, the
// chosen option's example, a live mock-up, the colour picker), themes, presets and accents, a
// locale switch that keeps typed values, and the code for each block.
import {
  ACCENTS,
  PRESETS,
  addKitStyles,
  alert,
  applyAccent,
  applyPalette,
  badge,
  button,
  card,
  checkbox,
  chip,
  colorDot,
  colorPicker,
  combobox,
  configureKit,
  cornerSample,
  dialog,
  el,
  emptyState,
  ensureKit,
  field,
  fontSample,
  getKitHost,
  glyph,
  input,
  isDarkPalette,
  kbd,
  kitIcon,
  kitScope,
  lightbox,
  copyButton,
  holdButton,
  numberStepper,
  odometer,
  setOdometer,
  segmented,
  applyMaterial,
  applySkin,
  setKitSkin,
  materialScheme,
  hctColor,
  hctOf,
  sideNav,
  sideTabs,
  svgEl,
  type SideNavNode,
  type SideNavLook,
  type SwitchLook,
  setButtonSuccess,
  setKitMotion,
  playerSettings,
  videoPlayer,
  setActionState,
  localeChanged,
  optionSetting,
  optionTiles,
  paletteSwatch,
  popover,
  previewSlot,
  pageMock,
  peekButton,
  type PageMockPage,
  type PageMockVariant,
  progress,
  redrawable,
  schematic,
  scrollArea,
  select,
  separator,
  setButtonLoading,
  setFieldError,
  setKitTheme,
  setProgress,
  settingRow,
  sheet,
  skeleton,
  slider,
  splitSwatch,
  swapIn,
  switchControl,
  tabs,
  textarea,
  toast,
  tooltip,
  type Child,
  type PaletteBase,
  type Shape,
} from '../src/index';
import { createPage } from './create';

// ---- strings: a tiny two-language table, so the locale switch has something to redraw ----------

type Lang = 'en' | 'ru';
const STRINGS = {
  en: { title: 'pinus-ui-kit', lead: 'Every component, the settings pattern and themes. This page runs under a strict CSP (no inline styles): if it looks right, CSP mode works.', name: 'Your name', nameHint: 'Type something, then switch the language: the text stays.', corner: 'Button corner', radius: 'Corners', theme: 'Theme', accent: 'Accent', font: 'Font', language: 'Translate to', save: 'Save', close: 'Close', search: 'Search', noResults: 'Nothing found' },
  ru: { title: 'pinus-ui-kit', lead: 'Все компоненты, шаблон настроек и темы. Страница работает под строгим CSP (без inline-стилей): если всё выглядит правильно, режим CSP работает.', name: 'Ваше имя', nameHint: 'Напишите что-нибудь и переключите язык: текст останется.', corner: 'Угол кнопки', radius: 'Скругление', theme: 'Тема', accent: 'Акцент', font: 'Шрифт', language: 'Переводить на', save: 'Сохранить', close: 'Закрыть', search: 'Поиск', noResults: 'Ничего не найдено' },
} as const;
let lang: Lang = 'en';
const t = (key: keyof (typeof STRINGS)['en']) => () => STRINGS[lang][key];

// The demo's own icons (Lucide shapes, ISC), the way a project plugs in its registry
type IconShape = readonly ['path' | 'rect' | 'circle', Record<string, string | number>];
const ip = (d: string): IconShape => ['path', { d }];
const box = (x: number, y: number, w: number, h: number, rx = 2): IconShape => ['rect', { x, y, width: w, height: h, rx }];
const DEMO_ICONS: Record<string, readonly IconShape[]> = {
  house: [ip('M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8'), ip('M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z')],
  bell: [ip('M10.268 21a2 2 0 0 0 3.464 0'), ip('M3.262 15.326A1 1 0 0 0 4 17h16a1 1 0 0 0 .74-1.673C19.41 13.956 18 12.499 18 8A6 6 0 0 0 6 8c0 4.499-1.411 5.956-2.738 7.326')],
  layers: [ip('M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z'), ip('m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65'), ip('m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65')],
  sliders: [ip('M21 4h-7'), ip('M10 4H3'), ip('M21 12h-9'), ip('M8 12H3'), ip('M21 20h-5'), ip('M12 20H3'), ip('M14 2v4'), ip('M8 10v4'), ip('M16 18v4')],
  droplet: [ip('M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z')],
  file: [ip('M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z'), ip('M14 2v4a2 2 0 0 0 2 2h4')],
  'external-link': [ip('M15 3h6v6'), ip('M10 14 21 3'), ip('M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6')],
  type: [ip('M4 7V4h16v3'), ip('M9 20h6'), ip('M12 4v16')],
  square: [box(3, 3, 18, 18)],
  toggle: [box(2, 6, 20, 12, 6), ['circle', { cx: 8, cy: 12, r: 2 }]],
  sparkles: [ip('M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z'), ip('M20 3v4'), ip('M22 5h-4')],
  list: [ip('M3 12h.01'), ip('M3 18h.01'), ip('M3 6h.01'), ip('M8 12h13'), ip('M8 18h13'), ip('M8 6h13')],
  grid: [box(3, 3, 7, 7, 1), box(14, 3, 7, 7, 1), box(14, 14, 7, 7, 1), box(3, 14, 7, 7, 1)],
  columns: [box(3, 3, 18, 18), ip('M12 3v18')],
  film: [box(3, 3, 18, 18), ip('M7 3v18'), ip('M3 7.5h4'), ip('M3 12h18'), ip('M3 16.5h4'), ip('M17 3v18'), ip('M17 7.5h4'), ip('M17 16.5h4')],
  play: [ip('M6 3l14 9-14 9V3z')],
  download: [ip('M12 15V3'), ip('M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'), ip('m7 10 5 5 5-5')],
};
function demoIcon(name: string, className: string): SVGElement | null {
  const shapes = DEMO_ICONS[name];
  if (!shapes) return null;
  const node = svgEl('svg', { class: className, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
  for (const [tag, attrs] of shapes) node.appendChild(svgEl(tag, attrs));
  return node;
}

configureKit({
  prefix: 'uik',
  strings: { close: t('close'), search: t('search'), noResults: t('noResults') },
  icons: demoIcon,
});

// ---- state ---------------------------------------------------------------------------------------

type Corner = 'tl' | 'tr' | 'bl' | 'br';
type Mode = 'system' | 'light' | 'dark';
const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
/** Whether the demo is dark now: the picked mode, or the OS for 'system'. */
const isDark = (mode: Mode = state.mode) => (mode === 'system' ? systemDark.matches : mode === 'dark');
const state = {
  theme: 'system' as string,
  accent: null as string | null,
  radius: 8,
  corner: 'br' as Corner,
  font: 'system',
  target: 'ru',
  skin: 'kit' as 'kit' | 'material',
  seed: '#6750a4',
  m3variant: 'tonal' as 'tonal' | 'vibrant' | 'neutral',
  mode: 'system' as Mode,
};

const FONTS: Record<string, string> = {
  system: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  inter: "Inter, ui-sans-serif, system-ui, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "ui-monospace, SFMono-Regular, Consolas, monospace",
};

// ---- page layout CSS: through the kit's sheets (CSSOM), never a <style> or style="" ---------------

addKitStyles(
  'demo',
  String.raw`
:root { background: #ffffff; color-scheme: light dark; }
@media (prefers-color-scheme: dark) { :root { background: #09090b; } }
body { margin: 0; }
.demo { min-height: 100vh; background: var(--uik-background); color: var(--uik-foreground); font-family: var(--uik-font); }
.demo-wrap { max-width: 1120px; margin: 0 auto; padding: 24px 20px 64px; display: flex; flex-direction: column; gap: 20px; }
.demo-head { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 16px; }
.demo-head h1 { font-size: 26px; font-weight: 700; letter-spacing: -0.02em; }
.demo-head p { color: var(--uik-muted-foreground); max-width: 640px; margin-top: 6px; font-size: 14px; }
.demo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; align-items: start; }
.demo-section-title { font-size: 12px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; color: var(--uik-muted-foreground); margin-top: 12px; }
.demo-code { margin: 0; padding: 10px 12px; border-radius: var(--uik-radius); background: var(--uik-muted); color: var(--uik-foreground); font: 12px/1.55 ui-monospace, SFMono-Regular, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
.demo-code[hidden] { display: none; }
.demo-split { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: 16px; align-items: start; }
@media (max-width: 860px) { .demo-split { grid-template-columns: 1fr; } }
.demo-themes { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 12px; }
.demo-theme { padding: 12px; border-radius: calc(var(--uik-radius) + 4px); border: 1px solid var(--uik-border); background: var(--uik-background); color: var(--uik-foreground); display: flex; flex-direction: column; gap: 10px; }
.demo-theme__name { font-size: 12px; font-weight: 600; color: var(--uik-muted-foreground); }
.demo-mock-stage { position: relative; height: 210px; }
.demo-mock-panel { position: absolute; width: min(250px, 78%); display: flex; flex-direction: column; gap: 8px; padding: 10px 12px; background: var(--uik-card); color: var(--uik-card-foreground);
  border: 1px solid var(--uik-border); border-radius: calc(var(--uik-radius) + 4px); box-shadow: 0 10px 30px -10px rgba(0,0,0,.45); font-size: 12px; }
.demo-mock-panel b { font-size: 13px; }
.demo-mock-row { display: flex; gap: 6px; pointer-events: none; }
.demo-mock-dock { position: absolute; width: 44px; height: 44px; border-radius: 999px; display: grid; place-items: center; background: var(--uik-primary); color: var(--uik-primary-foreground); box-shadow: 0 8px 24px -6px rgba(0,0,0,.45); }
.demo-mock-dock .uik-ui-icon { width: 20px; height: 20px; }
.demo-tl { top: 0; left: 0; } .demo-tr { top: 0; right: 0; } .demo-bl { bottom: 0; left: 0; } .demo-br { bottom: 0; right: 0; }
.demo-panel-tl { top: 56px; left: 0; } .demo-panel-tr { top: 56px; right: 0; } .demo-panel-bl { bottom: 56px; left: 0; } .demo-panel-br { bottom: 56px; right: 0; }
.demo-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.demo-muted { color: var(--uik-muted-foreground); font-size: 13px; }
.demo-wide { grid-column: 1 / -1; }
.demo-thumbs { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; }
.demo-thumbs button { all: unset; cursor: zoom-in; border-radius: var(--uik-radius); overflow: hidden; aspect-ratio: 1; background: var(--uik-muted); }
.demo-thumbs button:focus-visible { outline: 2px solid var(--uik-ring); outline-offset: 2px; }
.demo-thumbs img { width: 100%; height: 100%; object-fit: cover; display: block; }
.demo-lb-panel { position: absolute; left: 16px; bottom: 16px; width: 240px; padding: 12px; display: flex; flex-direction: column; gap: 8px; border: 1px solid var(--uik-border); border-radius: var(--uik-radius); background: var(--uik-background); box-shadow: var(--uik-shadow); }
.demo-list { display: flex; flex-direction: column; gap: 6px; padding: 4px 0; }
.demo-list > div { padding: 6px 8px; border-radius: 6px; background: var(--uik-muted); font-size: 13px; }
.demo-pm-list { align-items: flex-start; gap: 14px; }
.demo-pm { display: flex; align-items: flex-start; gap: 2px; }
.demo-skel { display: flex; gap: 10px; align-items: center; min-height: 44px; }
.demo-skel .uik-ui-skeleton { display: block; }
.demo-seed { width: 28px; height: 28px; padding: 0; border: 2px solid var(--uik-border); border-radius: 50%; background: var(--seed); cursor: pointer; }
.demo-seed:hover { scale: 1.1; }
.demo-tones { display: flex; flex-direction: column; gap: 8px; }
.demo-tone-row { display: grid; grid-template-columns: 110px minmax(0, 1fr); align-items: center; gap: 8px; }
.demo-tone-strip { display: grid; grid-template-columns: repeat(13, minmax(0, 1fr)); border-radius: 10px; overflow: hidden; }
.demo-tone { display: grid; place-items: center; height: 32px; font-size: 10px; font-variant-numeric: tabular-nums; }
.demo-roles { display: flex; flex-wrap: wrap; gap: 8px; }
.demo-role { padding: 10px 14px; border-radius: 12px; font-size: 12px; font-weight: 500; }
.demo-grid--single { grid-template-columns: minmax(0, 1fr); }
.demo-tabs { height: 100vh; height: 100dvh; }
.demo-tabs > .uik-ui-sidetabs__body > .uik-ui-sidetabs__panels { padding: 24px 28px 64px; }
.demo-tabs .uik-ui-sidetabs__panel { max-width: 1120px; }
.demo-tabs .uik-ui-sidetabs__panel:has(.demo-create) { max-width: none; }
.demo-brand { display: flex; flex-direction: column; gap: 2px; padding: 2px 10px 6px; }
.demo-mark { display: grid; place-items: center; width: 32px; height: 32px; border-radius: 8px; background: var(--uik-primary); color: var(--uik-primary-foreground); font-size: 15px; font-weight: 800; }
.demo-brand b { font-size: 16px; font-weight: 700; letter-spacing: -0.02em; }
.demo-brand .demo-muted { font-size: 11px; }
.demo-lead { margin: -6px 0 16px; color: var(--uik-muted-foreground); font-size: 14px; max-width: 680px; }
.demo-looks { display: grid; grid-template-columns: max-content minmax(0, 1fr); align-items: center; gap: 12px 16px; justify-items: start; }
.demo-navs { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 12px; }
.demo-nav-box { display: flex; flex-direction: column; gap: 8px; padding: 10px; border: 1px solid var(--uik-border); border-radius: calc(var(--uik-radius) + 4px); background: var(--uik-card); }
.demo-nav-rail { align-self: flex-start; }
/* Side tabs run to the dialog edges: no second frame, no empty strip under them */
.demo-settings-dialog [role="dialog"] { overflow: hidden; }
.demo-settings-dialog .uik-ui-dialog__body { overflow: hidden; margin: 0 -24px -24px; padding: 0; border-top: 1px solid var(--uik-border); }
.demo-dialog-tabs { height: min(460px, 62vh); }
.demo-dialog-tabs > .uik-ui-sidetabs { height: 100%; }
@media (max-width: 640px) { .demo-tabs > .uik-ui-sidetabs__body > .uik-ui-sidetabs__panels { padding: 12px 12px 48px; } }
`
);

// ---- helpers -------------------------------------------------------------------------------------

/** A card with a title, the live content, and a "Code" toggle showing how it was made. */
function block(title: string, content: Child[], code: string): HTMLElement {
  const pre = el('pre', { className: 'demo-code', textContent: code.trim(), hidden: true });
  const toggle = button({ label: 'Code', variant: 'ghost', size: 'sm', icon: 'chevron-down' });
  toggle.addEventListener('click', () => {
    pre.hidden = !pre.hidden;
    toggle.setAttribute('aria-expanded', String(!pre.hidden));
  });
  return card({ title, headerAction: toggle, content: [el('div', { className: 'uik-ui-stack' }, content), pre] });
}

const row = (...children: Child[]) => el('div', { className: 'demo-row' }, children);

function currentPalette(): PaletteBase | null {
  return PRESETS.find((p) => `preset:${p.id}` === state.theme) ?? null;
}

// ---- themes ---------------------------------------------------------------------------------------

let scope: HTMLElement;
const themed: HTMLElement[] = [];
const refreshers: Array<() => void> = [];

function paint(node: HTMLElement, theme: string): void {
  const preset = PRESETS.find((p) => `preset:${p.id}` === theme) ?? null;
  applyPalette(node, preset);
  if (preset) node.dataset['theme'] = isDarkPalette(preset) ? 'dark' : 'light';
  else node.dataset['theme'] = theme;
  applyAccent(node, state.accent);
  node.style.setProperty('--uik-radius', `${state.radius}px`);
  node.style.setProperty('--uik-font', FONTS[state.font] ?? FONTS['system'] ?? 'system-ui');
}

function paintMaterial(node: HTMLElement): void {
  applyMaterial(node, state.seed, { dark: isDark(), variant: state.m3variant });
  applyAccent(node, null);
  node.style.removeProperty('--uik-radius');
  node.style.removeProperty('--uik-font');
  node.dataset['theme'] = isDark() ? 'dark' : 'light';
}

/** One light/dark switch for the demo: the Material mode, and the kit theme unless a preset is picked. */
function setMode(mode: Mode): void {
  state.mode = mode;
  if (!state.theme.startsWith('preset:')) state.theme = mode;
}

function applyTheme(): void {
  if (state.skin === 'material') {
    paintMaterial(scope);
    applySkin(scope, 'material');
    const host = getKitHost();
    setKitTheme(isDark() ? 'dark' : 'light');
    paintMaterial(host);
    setKitSkin('material');
    refreshers.forEach((fn) => fn());
    return;
  }
  applySkin(scope, null);
  setKitSkin(null);
  paint(scope, state.theme);
  // Overlays (dialogs, popovers, toasts) live in the kit shadow root: paint its host too
  const host = getKitHost();
  const preset = currentPalette();
  setKitTheme(preset ? (isDarkPalette(preset) ? 'dark' : 'light') : (state.theme as 'dark' | 'light' | 'system'));
  applyPalette(host, preset);
  applyAccent(host, state.accent);
  host.style.setProperty('--uik-radius', `${state.radius}px`);
  host.style.setProperty('--uik-font', FONTS[state.font] ?? 'system-ui');
  for (const node of themed) {
    node.style.setProperty('--uik-radius', `${state.radius}px`);
    applyAccent(node, state.accent);
  }
  refreshers.forEach((fn) => fn());
}

// ---- schematics for the corner tiles (the Lens pattern: pictures as data) -----------------------

function cornerShapes(corner: Corner): Shape[] {
  const right = corner === 'tr' || corner === 'br';
  const bottom = corner === 'bl' || corner === 'br';
  const x = right ? 47 : 7;
  const y = bottom ? 27 : 7;
  return [
    { kind: 'rect', x: 4, y: 4, w: 52, h: 32, r: 3, tone: 'dim' },
    { kind: 'line', x1: 12, y1: 14, x2: 40, y2: 14, tone: 'dim' },
    { kind: 'line', x1: 12, y1: 20, x2: 34, y2: 20, tone: 'dim' },
    { kind: 'ellipse', cx: x + 3, cy: y + 3, rx: 4, ry: 4, tone: 'accent' },
  ];
}

// ---- the live mock-up (the project's own renderer, in the kit's preview slot) --------------------

function panelMock(theme: string): HTMLElement {
  const stage = el('div', { className: 'demo-mock-stage' });
  const corner = state.corner;
  const panel = el('div', { className: `demo-mock-panel demo-panel-${corner}` }, [
    row(el('b', { textContent: 'My userscript' })),
    el('div', { className: 'demo-muted', textContent: 'Downloading 12 files…' }),
    progress({ value: 62, ariaLabel: 'progress' }),
    el('div', { className: 'demo-mock-row' }, [button({ icon: 'download', size: 'sm', label: 'Download' }), button({ variant: 'outline', size: 'sm', label: 'List' })]),
  ]);
  for (const b of panel.querySelectorAll('button')) b.tabIndex = -1;
  const dock = el('span', { className: `demo-mock-dock demo-${corner}` }, [kitIcon('download')]);
  stage.append(panel, dock);
  const wrap = kitScope([stage]);
  paint(wrap, theme);
  return wrap;
}

// ---- locale-aware settings form: redrawn on a language switch, typed values kept ------------------

function settingsForm(): Child[] {
  return [
    field({ label: STRINGS[lang].name, description: STRINGS[lang].nameHint, control: input({ key: 'name', placeholder: 'Ada' }) }),
    optionSetting<Corner>({
      key: 'corner',
      label: t('corner'),
      value: state.corner,
      onChange: (v) => {
        state.corner = v;
        applyTheme();
      },
      options: [
        { value: 'tl', label: 'Top left', preview: () => schematic(cornerShapes('tl')), example: 'Opens down and to the right.' },
        { value: 'tr', label: 'Top right', preview: () => schematic(cornerShapes('tr')), example: 'Opens down and to the left.' },
        { value: 'bl', label: 'Bottom left', preview: () => schematic(cornerShapes('bl')), example: 'Opens up and to the right.' },
        { value: 'br', label: 'Bottom right', preview: () => schematic(cornerShapes('br')), example: 'Opens up and to the left (the default).' },
      ],
    }),
    optionSetting({
      key: 'radius',
      label: t('radius'),
      value: String(state.radius),
      onChange: (v) => {
        state.radius = Number(v);
        applyTheme();
      },
      options: [0, 4, 8, 12, 16].map((r) => ({ value: String(r), label: `${r}px`, preview: () => cornerSample(`${Math.round(r * 0.75)}px`), example: r ? `--uik-radius: ${r}px` : 'Square corners' })),
    }),
    optionSetting({
      key: 'theme',
      label: t('theme'),
      value: state.theme,
      onChange: (v) => {
        state.theme = v;
        if (v === 'dark' || v === 'light' || v === 'system') state.mode = v;
        applyTheme();
      },
      options: [
        { value: 'dark', label: 'Dark', preview: () => paletteSwatch({ bg: '#09090b', surface: '#27272a', accent: '#fafafa' }) },
        { value: 'light', label: 'Light', preview: () => paletteSwatch({ bg: '#ffffff', surface: '#f4f4f5', accent: '#18181b' }) },
        { value: 'system', label: 'System', preview: () => splitSwatch('#ffffff', '#09090b'), example: 'data-theme="system" follows the OS.' },
        ...PRESETS.map((p) => ({ value: `preset:${p.id}`, label: p.label, preview: () => paletteSwatch(p), example: `Preset "${p.id}": applyPalette(host, preset)` })),
      ],
    }),
    settingRow({
      label: t('accent'),
      stacked: true,
      control: el('div', { className: 'uik-ui-stack' }, [
        optionTiles({
          key: 'accent',
          ariaLabel: t('accent'),
          value: state.accent ?? 'theme',
          minWidth: 64,
          sampleHeight: 28,
          onChange: (v) => {
            state.accent = v === 'theme' ? null : (ACCENTS[v] ?? null);
            applyTheme();
          },
          options: [{ value: 'theme', label: 'Theme', preview: () => colorDot(null) }, ...Object.entries(ACCENTS).map(([name, hex]) => ({ value: name, label: name, preview: () => colorDot(hex) }))],
        }),
        row(
          colorPicker({
            key: 'accent-custom',
            value: state.accent ?? '#3b82f6',
            ariaLabel: 'Custom accent',
            swatches: Object.values(ACCENTS),
            onInput: (hex) => {
              state.accent = hex;
              applyTheme();
            },
          }),
          el('span', { className: 'demo-muted', textContent: 'Live while picking; onChange fires once on close.' })
        ),
      ]),
    }),
    optionSetting({
      key: 'font',
      label: t('font'),
      value: state.font,
      onChange: (v) => {
        state.font = v;
        applyTheme();
      },
      options: Object.entries(FONTS).map(([id, family]) => ({ value: id, label: id, preview: () => fontSample(family) })),
    }),
    optionSetting({
      key: 'target',
      label: t('language'),
      mode: 'combobox',
      value: state.target,
      onChange: (v) => (state.target = v),
      options: LANGUAGES.map((code) => ({ value: code, label: languageName(code, lang), hint: languageName(code, code), keywords: code, example: `Translate pages to ${languageName(code, 'en')} (${code}).` })),
    }),
  ];
}

const LANGUAGES = 'af am ar az be bg bn bs ca ceb co cs cy da de el en eo es et eu fa fi fr fy ga gd gl gu ha haw he hi hmn hr ht hu hy id ig is it ja jv ka kk km kn ko ku ky la lb lo lt lv mg mi mk ml mn mr ms mt my ne nl no ny or pa pl ps pt ro ru rw sd si sk sl sm sn so sq sr st su sv sw ta te tg th tk tl tr tt ug uk ur uz vi xh yi yo zh zh-TW zu'.split(' ');

function languageName(code: string, inLang: string): string {
  try {
    return new Intl.DisplayNames([inLang], { type: 'language' }).of(code) ?? code;
  } catch {
    return code;
  }
}

// ---- the page --------------------------------------------------------------------------------------

// ---- the image viewer: generated pictures (the page's CSP allows data: images only) ----------------
function picture(width: number, height: number, hue: number, label: string): string {
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  if (!g) return '';
  const grad = g.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, `hsl(${hue} 70% 45%)`);
  grad.addColorStop(1, `hsl(${(hue + 60) % 360} 70% 25%)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, width, height);
  // A fine grid, so zooming in shows real detail
  g.strokeStyle = 'rgba(255,255,255,0.18)';
  g.lineWidth = 1;
  for (let x = 0; x < width; x += 40) g.strokeRect(x + 0.5, -1, 0, height + 2);
  for (let y = 0; y < height; y += 40) g.strokeRect(-1, y + 0.5, width + 2, 0);
  g.fillStyle = '#fff';
  g.font = `700 ${Math.round(Math.min(width, height) / 8)}px system-ui, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(label, width / 2, height / 2);
  g.font = `400 ${Math.round(Math.min(width, height) / 30)}px system-ui, sans-serif`;
  g.fillText(`${width} × ${height}`, width / 2, height / 2 + Math.min(width, height) / 8);
  return c.toDataURL('image/png');
}

function viewerBlock(): HTMLElement {
  const pics = [
    { src: picture(2400, 1600, 210, 'Wide'), thumb: picture(240, 160, 210, 'Wide'), width: 2400, height: 1600, alt: 'A wide test picture', caption: 'Wide: 2400 × 1600, with its thumbnail drawn first', data: 'Wide' },
    { src: picture(900, 2400, 280, 'Tall'), thumb: picture(90, 240, 280, 'Tall'), alt: 'A tall test picture', caption: 'Tall', data: 'Tall' },
    { src: picture(320, 200, 20, 'Small'), alt: 'A small picture', data: 'Small' },
    // A broken original with a working fallback, as when an API-derived link fails
    { src: 'missing.png', fallback: picture(1600, 1600, 140, 'Fallback'), caption: 'The original fails, the fallback loads', data: 'Fallback' },
    // Both fail: the error panel and its retry button
    { src: 'missing-too.png', caption: 'Both fail: the error and its retry button', data: 'Broken' },
  ] as Array<{ src: string; thumb?: string; fallback?: string; width?: number; height?: number; alt?: string; caption?: string; data: string }>;
  // The project's own render that replaces the picture in place (Kemono draws a translation here)
  const inverted = (img: HTMLImageElement, strength: number) => {
    const c = document.createElement('canvas');
    c.width = img.naturalWidth;
    c.height = img.naturalHeight;
    const g = c.getContext('2d');
    if (g) {
      g.filter = `invert(${strength}%)`;
      g.drawImage(img, 0, 0);
    }
    return c;
  };
  let alt = false;
  let strength = 100;
  const lb = lightbox<string>({
    items: pics,
    counter: true,
    controls: ['zoom', 'rotate', 'slideshow', 'fullscreen'],
    thumbnails: true,
    actions: (box) => {
      const toggle = tooltip(button({ icon: 'image', variant: 'secondary', size: 'icon', ariaLabel: 'Alternate render', onClick: () => {
        alt = !alt;
        setActionState(toggle, alt);
        const img = box.image();
        box.setDisplay(alt && img && box.loaded() ? inverted(img, strength) : null);
      } }), { text: 'Alternate render (setDisplay)', side: 'bottom' });
      setActionState(toggle, alt);
      return [toggle];
    },
    layer: (box) => {
      const range = slider({ value: strength, showValue: (v) => `${v}%`, onInput: (v) => {
        strength = v;
        const img = box.image();
        if (alt && img && box.loaded()) box.setDisplay(inverted(img, strength));
      } });
      return el('div', { className: 'demo-lb-panel' }, [
        el('b', { textContent: 'Your layer' }),
        el('span', { className: 'demo-muted', textContent: 'Arrow keys move this slider, not the pictures.' }),
        range,
      ]);
    },
    onLoad: (img, _item, box) => {
      if (alt) box.setDisplay(inverted(img, strength));
    },
  });
  const thumbs = el('div', { className: 'demo-thumbs' }, pics.map((p, i) =>
    el('button', { type: 'button', ariaLabel: `Open ${p.data}`, onClick: () => lb.open(i, { from: (idx) => thumbs.children[idx] ?? null }) }, [el('img', { src: p.thumb ?? p.fallback ?? (p.src.startsWith('data:') ? p.src : picture(160, 160, 0, '×')), alt: '' })])
  ));
  return block('Image viewer', [
    thumbs,
    el('p', { className: 'demo-muted', textContent: 'Wheel or trackpad pinch, drag, pinch, double tap; swipe (the next picture follows) or ← →; drag down or click beside the picture to close; + − 0 1, R, P, F. The 4th falls back to a second address, the 5th shows the error with a retry.' }),
  ], `const box = lightbox({
  items: [{ src: original, fallback: siteLink, thumb: small, width, height, caption, data: link }],
  counter: true,
  controls: ['zoom', 'rotate', 'slideshow', 'fullscreen'],
  thumbnails: true,
  actions: (box) => [myButton],          // before the close button
  layer: (box) => myPanel,               // above the picture, keys stay in it
  onChange: (i, item) => resetFor(item),
  onLoad: (img, item, box) => box.setDisplay(translated ?? null),
});
box.open(index, { from: (i) => thumbnails[i] })   // grows out of the thumbnail, flies back on close
// the engine alone: zoomCanvas({ onSwipe, onDismiss, afterDraw }).setSource(img)`);
}

// ---- theme previews: a mini page per theme, and hold the eye to see the real page in it ----------------
function themePreviewBlock(): HTMLElement {
  const themes: Array<{ id: string; variant?: PageMockVariant; page?: PageMockPage; caption: string }> = [
    { id: 'nord', caption: 'Nord' },
    { id: 'sepia', page: 'post', variant: 'reader', caption: 'Sepia, reader column' },
    { id: 'rose', variant: 'dense', caption: 'Rose, dense grid' },
    { id: 'forest', page: 'profile', variant: 'compact-profile', caption: 'Forest, slim profile' },
    { id: 'dusk', variant: 'rail', caption: 'Dusk, icon rail' },
    { id: 'coffee', variant: 'dim', caption: 'Coffee, seen posts dimmed' },
  ];
  const list = () =>
    el('div', { className: 'demo-row demo-pm-list' }, themes.map((t) => {
      const p = PRESETS.find((x) => x.id === t.id);
      const mock = pageMock({
        page: t.page ?? 'grid',
        variant: t.variant ?? null,
        colors: p ? { bg: p.bg, surface: p.surface, text: p.text, accent: p.accent } : {},
        radius: `${state.radius * 2}px`,
        gap: '12px',
        caption: t.caption,
      });
      const eye = peekButton({
        ariaLabel: `Preview ${t.caption} on this page`,
        title: 'Hold to see the page with this theme',
        hint: `Previewing ${t.caption}`,
        onStart: () => {
          paint(scope, `preset:${t.id}`);
          const host = getKitHost();
          if (p) applyPalette(host, p);
        },
        onEnd: () => applyTheme(),
      });
      return el('div', { className: 'demo-pm' }, [mock, eye]);
    }));
  const open = button({ label: 'Open in a dialog', variant: 'outline', size: 'sm' });
  open.addEventListener('click', () => {
    const d = dialog({ title: 'Themes', description: 'Hold an eye: the dialog fades and the page shows the theme.', content: () => [list()] });
    d.open();
  });
  return block('Theme previews', [
    list(),
    row(open, el('span', { className: 'demo-muted', textContent: 'Hold an eye (mouse, finger, Space or Enter).' })),
  ], `pageMock({ page: 'grid', variant: 'dense', colors: { bg, surface, text, accent }, radius: '12px', gap: '16px', caption })
peekButton({
  ariaLabel: 'Preview Dense grid on this page',
  hint: 'Previewing Dense grid',            // a pill at the bottom while held
  onStart: () => applyTheme(theme),          // put it on the real page
  onEnd: () => removeTheme(theme),           // always follows onStart
})   // the kit's dialogs, sheets and popovers fade while it is held; stopPeek() ends it`);
}

// ---- the video player: clips recorded in the browser from an animated canvas (no files to ship) --------
function recordClip(seconds: number, hue: number, label: string): Promise<string> {
  const c = document.createElement('canvas');
  c.width = 640;
  c.height = 360;
  const g = c.getContext('2d');
  const stream = (c as HTMLCanvasElement & { captureStream?: (fps: number) => MediaStream }).captureStream?.(30);
  if (!g || !stream || typeof MediaRecorder === 'undefined') return Promise.reject(new Error('no MediaRecorder'));
  const type = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm', 'video/mp4'].find((t) => MediaRecorder.isTypeSupported(t)) ?? '';
  const rec = new MediaRecorder(stream, type ? { mimeType: type, videoBitsPerSecond: 600_000 } : undefined);
  const chunks: Blob[] = [];
  rec.ondataavailable = (e) => chunks.push(e.data);
  const start = performance.now();
  let frame = 0;
  const draw = () => {
    const t = (performance.now() - start) / 1000;
    g.fillStyle = `hsl(${(hue + t * 20) % 360} 60% 22%)`;
    g.fillRect(0, 0, 640, 360);
    g.fillStyle = `hsl(${(hue + 40) % 360} 80% 60%)`;
    g.beginPath();
    g.arc(320 + Math.cos(t * 2) * 200, 180 + Math.sin(t * 3) * 100, 36, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#fff';
    g.font = '700 44px system-ui, sans-serif';
    g.textAlign = 'center';
    g.fillText(label, 320, 70);
    g.font = '500 28px ui-monospace, monospace';
    g.fillText(`${t.toFixed(1)} s`, 320, 330);
    if (t < seconds) frame = requestAnimationFrame(draw);
    else rec.stop();
  };
  return new Promise((resolve) => {
    rec.onstop = () => {
      cancelAnimationFrame(frame);
      resolve(URL.createObjectURL(new Blob(chunks, { type: type || 'video/webm' })));
    };
    rec.start(250);
    draw();
  });
}

function playerBlock(): HTMLElement {
  // A store over localStorage: the player and its settings rows read and write the same keys
  const store = {
    get: (k: string) => {
      const v = localStorage.getItem(`uik-demo.${k}`);
      return v == null ? undefined : JSON.parse(v);
    },
    set: (k: string, v: unknown) => localStorage.setItem(`uik-demo.${k}`, JSON.stringify(v)),
  };
  const status = el('p', { className: 'demo-muted', textContent: 'Recording two sample clips in the browser…' });
  const slot = el('div', {});
  const settings = el('div', { className: 'uik-ui-stack' }, playerSettings({ store }));
  // Sample captions in two languages for the first clip (the CC button opens the language menu)
  const vtt = (first: string, second: string) =>
    URL.createObjectURL(new Blob([`WEBVTT\n\n00:00.000 --> 00:04.000\n${first}\n\n00:04.000 --> 00:08.000\n${second}\n`], { type: 'text/vtt' }));
  const captionsUrl = vtt('Captions: the first half', 'Captions: the second half');
  const captionsRu = vtt('Субтитры: первая половина', 'Субтитры: вторая половина');
  void Promise.all([recordClip(8, 200, 'Clip one'), recordClip(6, 320, 'Clip two')])
    .then(([a, b]) => {
      const player = videoPlayer({
        playlist: [
          { src: a, title: 'Clip one (8 s)', qualities: [{ src: a, height: 360, label: '360p (same file)' }, { src: a, height: 720, label: '720p (same file)' }], tracks: [{ src: captionsUrl, srclang: 'en', label: 'English', default: true }, { src: captionsRu, srclang: 'ru', label: 'Русский' }] },
          { src: b, title: 'Clip two (6 s)' },
        ],
        store,
      });
      slot.replaceChildren(player.element);
      status.textContent = 'Tap or click the middle to play; double tap the sides to seek; keys: k, ← →, ↑ ↓, m, f, l, < >, 0–9. Settings below are the same store.';
    })
    .catch(() => {
      status.textContent = 'This browser cannot record a sample clip (MediaRecorder); the player needs a video URL.';
    });
  const node = block('Video player', [slot, status, separator(), settings], `const player = videoPlayer({
  playlist: [{ src, title }, …],      // or source: url
  store,                               // { get(key), set(key, value) }: GM storage, localStorage…
  labels: { play: () => t('play') },   // every label can be a factory
  actions: (p) => [downloadButton],    // your buttons in the bar
});
container.append(player.element);
settingsPanel.append(...playerSettings({ store }));
// gestures alone, on any player (Plyr too):
playerGestures(host, { media: () => video, togglePlay, toggleFullscreen })`);
  node.classList.add('demo-wide');
  return node;
}

type Page = () => HTMLElement | HTMLElement[];

function components(): Record<string, Page> {
  const loadingBtn = button({ label: 'Save', icon: 'check' });
  loadingBtn.addEventListener('click', () => {
    setButtonLoading(loadingBtn, true);
    setTimeout(() => {
      setButtonLoading(loadingBtn, false);
      setButtonSuccess(loadingBtn);
    }, 1200);
  });
  const bar = progress({ value: 30, ariaLabel: 'Progress' });
  const ringBar = progress({ shape: 'circle', value: 30, ariaLabel: 'Progress ring' });
  let pct = 30;
  setInterval(() => {
    pct = (pct + 7) % 110;
    setProgress(bar, pct > 100 ? null : pct);
    setProgress(ringBar, pct > 100 ? null : pct);
  }, 700);
  const email = input({ type: 'email', placeholder: 'name@example.com' });
  const emailField = field({ label: 'Email', description: 'Blur with no @ to see the error.', control: email, required: true });
  email.addEventListener('blur', () => setFieldError(emailField, email.value && !email.value.includes('@') ? 'Needs an @' : null));
  const tipBtn = tooltip(button({ label: 'Hover me', variant: 'outline' }), { text: 'A tooltip, in the shadow root' });
  const popTrigger = button({ label: 'Popover', variant: 'outline', iconRight: 'chevron-down' });
  popover({ trigger: popTrigger, content: () => [el('div', { className: 'uik-ui-stack' }, [el('b', { textContent: 'Popover' }), el('p', { className: 'demo-muted', textContent: 'Escape or a click outside closes it.' }), input({ placeholder: 'Focus lands here' })])] });
  const slot = el('div', { className: 'demo-skel' }, [skeleton({ width: '44px', height: '44px', pill: true }), skeleton({ width: '60%', height: '14px' })]);
  const reload = button({ label: 'Load content', variant: 'secondary', size: 'sm' });
  reload.addEventListener('click', () => {
    const placeholder = el('div', { className: 'demo-skel' }, [skeleton({ width: '44px', height: '44px', pill: true }), skeleton({ width: '60%', height: '14px' })]);
    slot.replaceChildren(placeholder);
    setTimeout(() => swapIn(placeholder, el('div', { className: 'demo-list' }, [el('div', { textContent: 'Arrived late, eased in.' }), el('div', { textContent: 'No layout jump.' })])), 900);
  });
  const dlg = dialog({
    title: 'Dialog',
    description: 'Focus is trapped; Escape or the overlay closes it.',
    content: () => [field({ label: 'Title', control: input({ value: 'Untitled' }) })],
    footer: [button({ label: 'Cancel', variant: 'outline', onClick: () => dlg.close() }), button({ label: 'Save', onClick: () => dlg.close() })],
  });
  const bottom = sheet({ title: 'Bottom sheet', side: 'bottom', description: 'Closes on a click on the backdrop (not pointerdown), never on resize. Rides above the on-screen keyboard.', content: () => [input({ placeholder: 'Tap here on a phone' })] });
  const right = sheet({ title: 'Side sheet', side: 'right', content: () => [el('p', { className: 'demo-muted', textContent: 'Slides in from the edge.' })] });

  return {
    buttons: () => block('Buttons', [
      row(button({ label: 'Default' }), button({ label: 'Secondary', variant: 'secondary' }), button({ label: 'Outline', variant: 'outline' }), button({ label: 'Ghost', variant: 'ghost' })),
      row(button({ label: 'Destructive', variant: 'destructive' }), button({ label: 'Link', variant: 'link' }), button({ label: 'Docs', href: 'https://github.com/bropines/pinus-ui-kit', target: '_blank', variant: 'outline', iconRight: 'chevron-down' })),
      row(button({ label: 'Small', size: 'sm' }), button({ label: 'Large', size: 'lg' }), button({ icon: 'search', size: 'icon', ariaLabel: 'Search' }), loadingBtn),
    ], `button({ label: 'Save', icon: 'check' })
button({ label: 'Docs', href: url, target: '_blank', variant: 'outline' })
button({ icon: 'search', size: 'icon', ariaLabel: 'Search' })
setButtonLoading(btn, true)`),
    motion: () => {
      const odo = odometer(1234);
      return block('Motion', [
        row(el('span', { className: 'demo-muted', textContent: 'Motion' }), segmented({ ariaLabel: 'Motion', options: ['full', 'subtle', 'off'], value: 'full', onChange: (v) => setKitMotion(v as 'full' | 'subtle' | 'off') })),
        row(segmented({ ariaLabel: 'Range', options: ['Day', 'Week', 'Month'], value: 'Week' })),
        row(copyButton({ text: () => location.href, label: 'Copy link' }), holdButton({ label: 'Hold to delete', variant: 'destructive', onConfirm: () => toast({ title: 'Deleted', variant: 'success' }) })),
        row(numberStepper({ value: 1, min: 0, max: 10, ariaLabel: 'Copies' }), odo, button({ label: 'Roll', variant: 'outline', size: 'sm', onClick: () => setOdometer(odo, Math.floor(Math.random() * 99999)) })),
      ], `setButtonSuccess(save)                         // after setButtonLoading(save, false)
segmented({ ariaLabel: 'Range', options: ['Day', 'Week', 'Month'], onChange })
copyButton({ text: () => location.href, label: 'Copy link' })   // write: GM_setClipboard
holdButton({ label: 'Hold to delete', variant: 'destructive', onConfirm })
numberStepper({ value: 1, min: 0, max: 10, ariaLabel: 'Copies' })
setOdometer(odometer(1234), 5678)
setKitMotion('subtle')                         // 'full' | 'subtle' | 'off'`);
    },
    inputs: () => block('Inputs', [
      emailField,
      field({ label: 'Notes', control: textarea({ placeholder: 'Several lines…', rows: 2 }) }),
      field({ label: 'Native select', control: select({ value: 'b', options: [{ value: 'a', label: 'Alpha' }, { value: 'b', label: 'Beta' }, { value: 'c', label: 'Gamma' }] }) }),
      field({ label: 'Combobox (search, 100+ items)', group: true, control: combobox({ ariaLabel: 'Language', value: 'ja', options: LANGUAGES.map((c) => ({ value: c, label: languageName(c, 'en'), hint: languageName(c, c), keywords: c })) }) }),
    ], `field({ label: 'Email', control: input({ type: 'email' }), required: true })
setFieldError(fieldNode, 'Needs an @')
combobox({ ariaLabel: 'Language', value: 'ja', options: langs.map(c => ({ value: c, label, hint: native, keywords: c })) })`),
    toggles: () => block('Toggles and ranges', [
      field({ label: 'Checkbox', control: checkbox({ checked: true }), orientation: 'horizontal' }),
      field({ label: 'Switch', description: 'role="switch", setSwitch / isSwitchOn', control: switchControl({ checked: true }), orientation: 'horizontal' }),
      field({ label: 'Slider', control: slider({ value: 40, showValue: (v) => `${v}%` }) }),
      bar,
      row(ringBar, progress({ shape: 'circle', value: null, ariaLabel: 'Loading' }), progress({ shape: 'circle', value: 66, size: 24, ariaLabel: 'Small ring' })),
    ], `switchControl({ checked: true, onChange: (on) => save(on) })
slider({ value: 40, showValue: (v) => \`\${v}%\` })
setProgress(bar, 62)   // null: indeterminate
progress({ shape: 'circle', value: 30, size: 40 })   // a ring; setProgress works the same`),
    overlays: () => block('Overlays', [
      row(button({ label: 'Dialog', onClick: () => dlg.open() }), button({ label: 'Bottom sheet', variant: 'secondary', onClick: () => bottom.open() }), button({ label: 'Side sheet', variant: 'secondary', onClick: () => right.open() })),
      row(popTrigger, tipBtn),
      row(
        button({ label: 'Toast', variant: 'outline', onClick: () => toast({ title: 'Saved', description: 'Settings stored.', variant: 'success' }) }),
        button({
          label: 'Loading → done',
          variant: 'outline',
          onClick: () => {
            const tst = toast({ title: 'Working…', variant: 'loading' });
            setTimeout(() => tst.update({ title: 'Done', variant: 'success', duration: 3000 }), 1500);
          },
        }),
        button({ label: 'Error', variant: 'outline', onClick: () => toast({ title: 'Failed', description: 'Network error', variant: 'destructive', action: { label: 'Retry', onClick: () => {} } }) })
      ),
    ], `const d = dialog({ title, content: () => nodes, footer: [button({ label: 'Save', onClick: () => d.close() })] }); d.open();
sheet({ title, side: 'bottom' }).open()
popover({ trigger, content: () => nodes })
tooltip(target, { text: 'Hint' })
const t = toast({ title: 'Working…', variant: 'loading' }); t.update({ title: 'Done', variant: 'success' })`),
    display: () => block('Display', [
      row(badge({ text: 'Default' }), badge({ text: 'Secondary', variant: 'secondary' }), badge({ text: 'Outline', variant: 'outline' }), badge({ text: 'OK', variant: 'success', icon: 'check' }), badge({ text: 'Warn', variant: 'warning' }), badge({ text: 'Error', variant: 'destructive' })),
      row(
        chip({ label: 'Default', onClick: () => toast({ title: 'Clicked Default' }) }),
        chip({ label: 'Secondary', variant: 'secondary', onClick: () => toast({ title: 'Clicked Secondary' }) }),
        chip({ label: 'Outline', variant: 'outline', active: true, onClick: () => toast({ title: 'Clicked Outline' }) }),
        chip({ prefix: 'female:', label: 'glasses', variant: 'secondary', icon: 'sparkles', onClick: () => toast({ title: 'Filter: female:glasses' }), onRemove: (e) => (e.currentTarget as HTMLElement).closest('.uik-ui-chip')?.remove() }),
        chip({ label: 'Verified', variant: 'success', icon: 'check' }),
        chip({ label: 'Deprecated', variant: 'warning' }),
        chip({ label: 'Blocked', variant: 'destructive', onRemove: (e) => (e.currentTarget as HTMLElement).closest('.uik-ui-chip')?.remove() }),
      ),
      alert({ title: 'Heads up', description: 'Inline shadcn-style callout with auto-picked icon.' }),
      alert({ title: 'Saved', description: 'All changes synced to storage.', variant: 'success', dismissible: true }),
      alert({ title: 'Rate limit', description: 'Approaching API quota.', variant: 'warning', action: button({ label: 'Retry', size: 'sm', variant: 'outline' }) }),
      alert({ title: 'Failed', description: 'Could not reach the server.', variant: 'destructive', dismissible: true }),
      row(el('span', { className: 'demo-muted', textContent: 'Search' }), kbd(['Ctrl', 'K']), kbd('Esc')),
      separator(),
      tabs({ items: [
        { value: 'a', label: 'Account', content: el('p', { className: 'demo-muted', textContent: 'Tab panels render lazily on first open.' }) },
        { value: 'b', label: 'Files', content: () => scrollArea({ maxHeight: '96px', ariaLabel: 'Files', children: [el('div', { className: 'demo-list' }, Array.from({ length: 12 }, (_, i) => el('div', { textContent: `file-${i + 1}.png` })))] }) },
        { value: 'c', label: 'Off', content: '', disabled: true },
      ] }),
    ], `badge({ text: 'OK', variant: 'success', icon: 'check' })
chip({ prefix: 'female:', label: 'glasses', variant: 'secondary', onClick, onRemove })
alert({ title: 'Rate limit', description: 'Approaching API quota.', variant: 'warning', dismissible: true })
kbd(['Ctrl', 'K'])
tabs({ items: [{ value: 'a', label: 'Account', content: () => nodes }] })
scrollArea({ maxHeight: '96px', children })`),
    loading: () => block('Loading and empty', [
      slot,
      reload,
      emptyState({ title: 'No downloads yet', description: 'Files you save show up here.', icon: 'info', action: button({ label: 'Browse', size: 'sm', variant: 'outline' }) }),
    ], `const ph = skeleton({ width: '60%', height: '14px' })
swapIn(placeholder, realBlock)   // eases the height, no jump
collapseAway(placeholder)
emptyState({ title, description, icon: 'info', action })`),
  };
}

function settingsSection(): { settings: HTMLElement; themes: HTMLElement } {
  const form = el('div');
  redrawable(form, settingsForm);
  const langTiles = optionTiles<Lang>({
    ariaLabel: 'Language',
    value: lang,
    minWidth: 72,
    onChange: (v) => {
      lang = v;
      localeChanged();
    },
    options: [
      { value: 'en', label: 'English', preview: () => glyph('EN') },
      { value: 'ru', label: 'Русский', preview: () => glyph('RU') },
    ],
  });
  const live = previewSlot({ caption: 'Live mock-up (a slot: the project draws it)', stage: true, render: () => panelMock(state.theme) });
  refreshers.push(live.refresh);
  const themesRow = el('div', { className: 'demo-themes' });
  const drawThemes = () => {
    themed.length = 0;
    themesRow.replaceChildren(
      ...['dark', 'light', 'preset:nord', 'preset:sepia'].map((theme) => {
        const node = el('div', { className: 'demo-theme' }, [
          el('div', { className: 'demo-theme__name', textContent: theme.startsWith('preset:') ? `preset ${theme.slice(7)}` : `${theme} (data-theme)` }),
          row(button({ label: 'Primary', size: 'sm' }), button({ label: 'Outline', size: 'sm', variant: 'outline' }), switchControl({ checked: true, ariaLabel: 'on' })),
          input({ placeholder: 'Input', ariaLabel: 'Input' }),
          progress({ value: 45, ariaLabel: 'p' }),
        ]);
        const wrap = kitScope([node]);
        paint(wrap, theme);
        themed.push(wrap);
        return wrap;
      })
    );
  };
  drawThemes();
  refreshers.push(drawThemes);
  return {
    settings: el('div', { className: 'demo-split' }, [
      block('Settings: tiles, examples, picker, combobox', [settingRow({ label: 'Page language (redraws, keeps typed values)', control: langTiles, stacked: true }), form], `optionSetting({
  label: () => t('corner'), value, onChange,
  options: [{ value: 'br', label: 'Bottom right',
    preview: () => schematic(shapes),          // any element: SVG via createElementNS, swatches…
    example: 'Opens up and to the left.' }],   // shown under the control for the chosen option
})
colorPicker({ value, ariaLabel, swatches: Object.values(ACCENTS), onInput, onChange })
redrawable(container, build)   // localeChanged() redraws, typed values survive`),
      card({ content: [live.element] }),
    ]),
    themes: block('Same components in four themes', [themesRow], `kitScope(nodes, { theme: 'light' })
applyPalette(scopeOrHost, PRESETS.find(p => p.id === 'nord'))
applyAccent(node, '#22c55e')
setKitTheme('light'); setKitAccent('green')   // data-theme / data-accent on the host`),
  };
}

// ---- switchers and navigation: the looks, the side nav and side tabs ----------------------------------

const LOOKS: SwitchLook[] = ['pill', 'accent', 'soft', 'outline', 'underline'];

function switchersPage(): HTMLElement[] {
  const looks = el('div', { className: 'demo-looks' }, LOOKS.flatMap((variant) => [
    el('span', { className: 'demo-muted', textContent: variant }),
    segmented({ ariaLabel: `Range, ${variant}`, variant, options: ['Day', 'Week', 'Month', 'Year'], value: 'Week' }),
  ]));
  const icons = row(
    segmented({ ariaLabel: 'View', variant: 'accent', options: [{ value: 'list', icon: 'list', ariaLabel: 'List' }, { value: 'grid', icon: 'grid', ariaLabel: 'Grid' }, { value: 'cols', icon: 'columns', ariaLabel: 'Columns' }], value: 'grid' }),
    segmented({ ariaLabel: 'Mode', variant: 'soft', size: 'sm', options: [{ value: 'off', label: 'Off' }, { value: 'ask', label: 'On request' }, { value: 'auto', label: 'Automatic', icon: 'sparkles' }], value: 'ask' }),
  );
  const full = segmented({ ariaLabel: 'On this site', variant: 'outline', fullWidth: true, options: ['Off', 'On request', 'Automatic'], value: 'On request' });
  const vertical = row(
    segmented({ ariaLabel: 'Sort', orientation: 'vertical', options: [{ value: 'new', label: 'Newest', icon: 'bell' }, { value: 'top', label: 'Top rated', icon: 'layers' }, { value: 'old', label: 'Oldest', icon: 'film' }], value: 'top' }),
    segmented({ ariaLabel: 'Align', orientation: 'vertical', variant: 'accent', options: ['Left', 'Center', 'Right'], value: 'Center' }),
    segmented({ ariaLabel: 'Pane', orientation: 'vertical', variant: 'soft', options: ['Inbox', 'Drafts', 'Sent', 'Archive'], value: 'Inbox' }),
  );
  const panel = (label: string) => el('p', { className: 'demo-muted', textContent: `${label}: the panel fades in when its tab opens.` });
  const tabRows = el('div', { className: 'uik-ui-stack' }, (['pill', 'underline', 'soft', 'accent'] as SwitchLook[]).map((variant) => tabs({
    variant,
    ariaLabel: `Tabs, ${variant}`,
    items: [
      { value: 'a', label: 'Overview', icon: 'house', content: panel('Overview') },
      { value: 'b', label: 'Files', icon: 'file', content: panel('Files') },
      { value: 'c', label: 'Alerts', icon: 'bell', content: panel('Alerts') },
    ],
  })));
  return [
    block('Segmented: five looks', [looks], `segmented({ ariaLabel: 'Range', options: ['Day', 'Week', 'Month'], variant: 'underline', onChange })
// variant: 'pill' (default) | 'accent' | 'soft' | 'outline' | 'underline'
// the pill springs to the choice and squashes on the way; motion 'off' turns it off`),
    block('Icons, sizes, full width', [icons, full], `segmented({ ariaLabel: 'View', variant: 'accent',
  options: [{ value: 'list', icon: 'list', ariaLabel: 'List' }, …] })
segmented({ options, fullWidth: true, variant: 'outline' })   // shares the width: three modes of one setting`),
    block('Vertical', [vertical], `segmented({ ariaLabel: 'Sort', orientation: 'vertical', options })   // ↑ ↓ move and choose`),
    block('Tabs: the same looks', [tabRows], `tabs({ variant: 'underline', items: [{ value: 'a', label: 'Overview', icon: 'house', content: () => nodes }] })`),
  ];
}

function navTree(): SideNavNode[] {
  return [
    { type: 'group', label: 'Workspace', items: [
      { value: 'home', label: 'Home', icon: 'house' },
      { value: 'inbox', label: 'Inbox', icon: 'bell', badge: 4 },
      { value: 'library', label: 'Library', icon: 'layers', open: true, children: [
        { value: 'images', label: 'Images' },
        { value: 'videos', label: 'Videos', badge: 'new' },
        { label: 'Archive', children: [{ value: '2025', label: '2025' }, { value: '2024', label: '2024' }] },
      ] },
    ] },
    { type: 'group', label: 'Settings', items: [
      { value: 'general', label: 'General', icon: 'sliders' },
      { value: 'look', label: 'Appearance', icon: 'droplet' },
      { value: 'off', label: 'Billing', icon: 'file', disabled: true },
    ] },
    { type: 'separator' },
    { label: 'Open the docs', icon: 'external-link', action: () => toast({ title: 'An action item', description: 'It runs and leaves the current item alone.' }) },
  ];
}

function navigationPage(): HTMLElement[] {
  const variants: SideNavLook[] = ['pill', 'soft', 'accent', 'line'];
  const navs = el('div', { className: 'demo-navs' }, variants.map((variant) =>
    el('div', { className: 'demo-nav-box' }, [
      el('div', { className: 'demo-theme__name', textContent: variant }),
      sideNav({ ariaLabel: `Navigation, ${variant}`, variant, value: 'images', items: navTree() }).element,
    ])
  ));
  const rail = sideNav({ ariaLabel: 'Rail', variant: 'soft', collapsed: true, value: 'inbox', items: navTree() });
  const railToggle = switchControl({ checked: true, ariaLabel: 'Icons only', onChange: (on) => rail.setCollapsed(on) });
  let count = 4;
  const bump = button({ label: 'New message', size: 'sm', variant: 'outline', onClick: () => rail.setBadge('inbox', ++count) });
  const settingsDialog = button({
    label: 'Open settings in a dialog',
    onClick: () => {
      const d = dialog({
        title: 'Settings',
        description: 'Side tabs inside a dialog: make the window narrow and the nav folds behind a menu.',
        size: 'xl',
        className: 'demo-settings-dialog',
        content: () => [el('div', { className: 'demo-dialog-tabs' }, [sideTabs({ ariaLabel: 'Settings', titles: true, variant: 'pill', items: settingsTree() }).element])],
      });
      d.open();
    },
  });
  return [
    block('Side nav: four looks', [navs], `sideNav({ ariaLabel: 'Navigation', variant: 'line', value: 'images', onChange,
  items: [
    { type: 'group', label: 'Workspace', items: [
      { value: 'home', label: 'Home', icon: 'house' },
      { value: 'inbox', label: 'Inbox', icon: 'bell', badge: 4 },
      { value: 'library', label: 'Library', icon: 'layers', children: [ …a tree… ] },
    ] },
    { type: 'separator' },
    { label: 'Open the docs', icon: 'external-link', action: () => open(url) },   // a button, not a place
  ] })
// ↑ ↓ walk, → opens and enters, ← closes and climbs, Home / End`),
    block('Icon rail and badges', [row(el('div', { className: 'demo-nav-box demo-nav-rail' }, [rail.element]), el('div', { className: 'uik-ui-stack' }, [field({ label: 'Icons only', control: railToggle, orientation: 'horizontal' }), bump]))], `const nav = sideNav({ items, collapsed: true })   // labels become tooltips; a branch picks its first place
nav.setCollapsed(false)
nav.setBadge('inbox', 5)`),
    block('Side tabs', [el('p', { className: 'demo-muted', textContent: 'This whole page is side tabs. Here they are again in a dialog, the way a settings window uses them.' }), settingsDialog], `sideTabs({ ariaLabel: 'Settings', titles: true, collapsible: true,
  items: [{ value: 'general', label: 'General', icon: 'sliders', content: () => nodes }, …] })
// panels draw on first open; under 600px of width the nav folds behind a menu button`),
  ];
}

function settingsTree(): SideNavNode[] {
  const fake = (text: string): Child[] => [el('div', { className: 'uik-ui-stack' }, [
    field({ label: 'Enabled', control: switchControl({ checked: true }), orientation: 'horizontal' }),
    field({ label: 'On this site', control: segmented({ ariaLabel: 'On this site', fullWidth: true, options: ['Off', 'On request', 'Automatic'], value: 'On request' }) }),
    el('p', { className: 'demo-muted', textContent: text }),
  ])];
  return [
    { value: 'general', label: 'General', icon: 'sliders', content: () => fake('The general settings.') },
    { value: 'translate', label: 'Translation', icon: 'type', content: () => fake('Languages and engines.') },
    { label: 'Appearance', icon: 'droplet', open: true, children: [
      { value: 'theme', label: 'Theme', content: () => fake('Colours and corners.') },
      { value: 'buttons', label: 'Buttons', content: () => fake('Where the buttons sit.') },
    ] },
    { value: 'sites', label: 'Sites', icon: 'layers', badge: 12, content: () => fake('Per-site choices.') },
    { type: 'separator' },
    { value: 'about', label: 'About', icon: 'info', content: () => fake('Version and links.') },
  ];
}

// ---- Material You: the M3 Expressive skin over every page, a scheme from one seed ---------------------

const M3_SEEDS = ['#6750a4', '#0061a4', '#006e1c', '#984061', '#8b5000', '#006a6a', '#b3261e', '#5b5f71'];

function materialPage(): HTMLElement[] {
  const controls = el('div', { className: 'uik-ui-stack' });
  redrawable(controls, () => [
    field({ label: 'Skin', control: segmented({ ariaLabel: 'Skin', key: 'm3-skin', value: state.skin, options: [{ value: 'kit', label: 'Kit' }, { value: 'material', label: 'Material 3 Expressive', icon: 'sparkles' }], onChange: (v) => { state.skin = v as 'kit' | 'material'; saveM3(); applyTheme(); } }) }),
    field({ label: 'Seed colour', description: 'Every role comes from this one colour (Material skin only).', control: row(
      colorPicker({ key: 'm3-seed', value: state.seed, ariaLabel: 'Seed colour', swatches: M3_SEEDS, onInput: (hex) => { state.seed = hex; applyTheme(); }, onChange: () => saveM3() }),
      ...M3_SEEDS.slice(0, 6).map((hex) => {
        const b = el('button', { type: 'button', className: 'demo-seed', title: hex, ariaLabel: `Seed ${hex}` });
        b.style.setProperty('--seed', hex);
        b.addEventListener('click', () => { state.seed = hex; saveM3(); applyTheme(); });
        return b;
      })
    ) }),
    field({ label: 'Scheme', control: segmented({ ariaLabel: 'Scheme', key: 'm3-variant', value: state.m3variant, options: [{ value: 'tonal', label: 'Tonal spot' }, { value: 'vibrant', label: 'Vibrant' }, { value: 'neutral', label: 'Neutral' }], onChange: (v) => { state.m3variant = v as 'tonal' | 'vibrant' | 'neutral'; saveM3(); applyTheme(); } }) }),
    field({ label: 'Mode', description: 'For both skins; System follows the OS.', control: segmented({ ariaLabel: 'Mode', key: 'm3-mode', value: state.mode, options: [{ value: 'system', label: 'System' }, { value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }], onChange: (v) => { setMode(v as Mode); saveM3(); applyTheme(); } }) }),
  ]);

  const strips = el('div', { className: 'demo-tones' });
  const roles = el('div', { className: 'demo-roles' });
  const drawPalettes = () => {
    const src = hctOf(state.seed);
    const hue = src?.hue ?? 300;
    const TONES = [0, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100];
    const rows: Array<[string, number, number]> = [['Primary', hue, 40], ['Secondary', hue, 16], ['Tertiary', (hue + 60) % 360, 26], ['Neutral', hue, 5], ['Neutral variant', hue, 9]];
    strips.replaceChildren(...rows.map(([name, h, c]) => el('div', { className: 'demo-tone-row' }, [
      el('span', { className: 'demo-muted', textContent: name }),
      el('div', { className: 'demo-tone-strip' }, TONES.map((tone) => {
        const cell = el('span', { className: 'demo-tone', textContent: String(tone), title: hctColor(h, c, tone) });
        cell.style.setProperty('background', hctColor(h, c, tone));
        cell.style.setProperty('color', tone > 55 ? '#000' : '#fff');
        return cell;
      })),
    ])));
    const s = materialScheme(state.seed, { dark: isDark(), variant: state.m3variant });
    const pairs: Array<[string, string, string]> = [
      ['primary', s.primary, s.onPrimary], ['primaryContainer', s.primaryContainer, s.onPrimaryContainer],
      ['secondaryContainer', s.secondaryContainer, s.onSecondaryContainer], ['tertiaryContainer', s.tertiaryContainer, s.onTertiaryContainer],
      ['errorContainer', s.errorContainer, s.onErrorContainer], ['surfaceContainerHigh', s.surfaceContainerHigh, s.onSurface],
      ['inverseSurface', s.inverseSurface, s.inverseOnSurface], ['outline', s.outline, s.surface],
    ];
    roles.replaceChildren(...pairs.map(([name, bg, fg]) => {
      const chip = el('span', { className: 'demo-role', textContent: name });
      chip.style.setProperty('background', bg);
      chip.style.setProperty('color', fg);
      return chip;
    }));
  };
  drawPalettes();
  refreshers.push(drawPalettes);

  const live = progress({ value: 35, ariaLabel: 'Downloading' });
  const liveRing = progress({ shape: 'circle', value: 35, ariaLabel: 'Downloading' });
  let pct = 35;
  const timer = setInterval(() => {
    if (!live.isConnected) return;
    pct = pct >= 100 ? 0 : pct + 5;
    setProgress(live, pct);
    setProgress(liveRing, pct);
  }, 600);
  void timer;
  const showcase = [
    row(button({ label: 'Filled', icon: 'check' }), button({ label: 'Tonal', variant: 'secondary' }), button({ label: 'Outlined', variant: 'outline' }), button({ label: 'Text', variant: 'ghost' })),
    row(button({ label: 'Small', size: 'sm' }), button({ label: 'Large', size: 'lg', icon: 'sparkles' }), button({ icon: 'search', size: 'icon', ariaLabel: 'Search', variant: 'secondary' }), button({ label: 'Delete', variant: 'destructive' })),
    row(switchControl({ checked: true, ariaLabel: 'On' }), switchControl({ checked: false, ariaLabel: 'Off' }), checkbox({ checked: true }), checkbox({}), badge({ text: 'Badge' }), badge({ text: 'Tonal', variant: 'secondary' })),
    slider({ value: 60, showValue: (v) => `${v}%` }),
    live,
    progress({ value: null, ariaLabel: 'Working' }),
    row(liveRing, progress({ shape: 'circle', value: null, ariaLabel: 'Working' }), progress({ shape: 'circle', value: 70, size: 32, ariaLabel: 'Small' })),
    segmented({ ariaLabel: 'Range', options: ['Day', 'Week', 'Month', 'Year'], value: 'Week', fullWidth: true }),
    tabs({ ariaLabel: 'Tabs', items: [{ value: 'a', label: 'Flights', icon: 'play', content: '' }, { value: 'b', label: 'Trips', icon: 'layers', content: '' }, { value: 'c', label: 'Explore', icon: 'search', content: '' }] }),
    field({ label: 'Text field', control: input({ placeholder: 'Outlined, 2px on focus' }) }),
    row(button({ label: 'Snackbar', variant: 'outline', onClick: () => toast({ title: 'Photo archived', action: { label: 'Undo', onClick: () => {} } }) }), button({ label: 'Dialog', variant: 'outline', onClick: () => { const d = dialog({ title: 'Reset settings?', description: 'Everything goes back to the defaults.', footer: [button({ label: 'Cancel', variant: 'ghost', onClick: () => d.close() }), button({ label: 'Reset', variant: 'ghost', onClick: () => d.close() })] }); d.open(); } })),
  ];
  return [
    block('Material You', [controls], `setKitSkin('material')                         // dialogs, popovers, toasts in the kit root
applySkin(scope, 'material')                     // a light-DOM .uik-scope
applyMaterial(getKitHost(), '#6750a4', { dark: true, variant: 'tonal' })
applyMaterial(scope, seed, { dark, variant })    // every kit token + --uik-m3-<role>
materialScheme(seed, { dark })                   // the M3 roles as hex`),
    block('M3 Expressive components', showcase, `// the same calls as always: the skin restyles them
button({ label: 'Tonal', variant: 'secondary' })   // filled / tonal / outlined / text; pills that morph when pressed
switchControl({ checked: true })                  // outlined track, thumb grows and shows a check
progress({ value: 35 })                           // the wavy line, a gap and a stop dot
progress({ shape: 'circle', value: 35 })          // the wavy ring; null spins`),
    (() => {
      const node = block('Tonal palettes and roles', [strips, roles], `tonalPalette(hue, chroma)(tone)   // tone = L*, as in M3's HCT
hctOf('#6750a4')                   // { hue, chroma, tone }`);
      node.classList.add('demo-wide');
      return node;
    })(),
  ];
}

const M3_KEY = 'pinus-demo-m3';
function saveM3(): void {
  try {
    localStorage.setItem(M3_KEY, JSON.stringify({ skin: state.skin, seed: state.seed, variant: state.m3variant, mode: state.mode }));
  } catch {
    /* private mode */
  }
}
function loadM3(): void {
  try {
    const saved = JSON.parse(localStorage.getItem(M3_KEY) ?? 'null') as { skin?: string; seed?: string; variant?: string; dark?: boolean; mode?: string } | null;
    if (!saved) return;
    if (saved.skin === 'material' || saved.skin === 'kit') state.skin = saved.skin;
    if (saved.seed) state.seed = saved.seed;
    if (saved.variant === 'tonal' || saved.variant === 'vibrant' || saved.variant === 'neutral') state.m3variant = saved.variant;
    if (saved.mode === 'system' || saved.mode === 'light' || saved.mode === 'dark') setMode(saved.mode);
    else if (typeof saved.dark === 'boolean') setMode(saved.dark ? 'dark' : 'light');
  } catch {
    /* ignore */
  }
}

// ---- the page: side tabs over every section --------------------------------------------------------

function start(): void {
  ensureKit();
  loadM3();
  scope = kitScope([], { className: 'demo' });
  document.body.append(scope);
  const pages = components();
  const sections = settingsSection();
  const page = (lead: string, content: () => HTMLElement | HTMLElement[]) => () => {
    const nodes = content();
    const list = Array.isArray(nodes) ? nodes : [nodes];
    // One block takes the whole width: its content (a row of previews, a player) lays out across it
    return [el('p', { className: 'demo-lead', textContent: lead }), el('div', { className: list.length === 1 ? 'demo-grid demo-grid--single' : 'demo-grid' }, list)];
  };
  const header = el('div', { className: 'demo-brand' });
  redrawable(header, () => [
    el('b', { textContent: STRINGS[lang].title }),
    el('span', { className: 'demo-muted', textContent: 'CSP: style-src self · prefix uik' }),
  ]);
  const items: SideNavNode[] = [
    { type: 'group', label: 'Start', items: [
      { value: 'create', label: 'Create', icon: 'sparkles', badge: 'new', content: page('Make a theme: style, colours, fonts and radius on the left, real cards on the right (scroll sideways). Take it away as code or a preset code.', createPage) },
      { value: 'settings', label: 'Settings pattern', icon: 'sliders', content: () => [el('p', { className: 'demo-lead', textContent: STRINGS[lang].lead }), sections.settings] },
      { value: 'themes', label: 'Themes', icon: 'droplet', content: page('The same components in four themes, painted per scope.', () => sections.themes) },
      { value: 'material', label: 'Material You', icon: 'sparkles', badge: 'M3', content: page('Material 3 Expressive: a skin over every component, and a whole colour scheme from one seed. Turn it on and walk the other pages.', materialPage) },
      { value: 'previews', label: 'Theme previews', icon: 'eye', content: page('A mini page per theme, and hold the eye to see the real page in it.', themePreviewBlock) },
    ] },
    { type: 'group', label: 'Components', items: [
      { value: 'buttons', label: 'Buttons', icon: 'square', content: page('Variants, sizes, loading and success.', () => pages['buttons']?.() ?? []) },
      { value: 'switchers', label: 'Switchers', icon: 'toggle', badge: 'new', content: page('Segmented controls and tabs: one pill that springs to the choice, in five looks.', switchersPage) },
      { value: 'navigation', label: 'Navigation', icon: 'panel-left', badge: 'new', content: page('A side nav with buttons, groups and a tree, an icon rail, and side tabs.', navigationPage) },
      { value: 'motion', label: 'Motion', icon: 'sparkles', content: page('Springy micro-interactions; setKitMotion turns them down or off.', () => pages['motion']?.() ?? []) },
      { label: 'Forms', icon: 'type', open: true, children: [
        { value: 'inputs', label: 'Inputs', content: page('Fields, errors, selects and a searchable combobox.', () => pages['inputs']?.() ?? []) },
        { value: 'toggles', label: 'Toggles and ranges', content: page('Checkbox, switch, slider and progress.', () => pages['toggles']?.() ?? []) },
      ] },
      { value: 'overlays', label: 'Overlays', icon: 'layers', content: page('Dialogs, sheets, popovers, tooltips and toasts, in the kit shadow root.', () => pages['overlays']?.() ?? []) },
      { value: 'display', label: 'Display', icon: 'list', content: page('Badges, keys, tabs and a scroll area.', () => pages['display']?.() ?? []) },
      { value: 'loading', label: 'Loading and empty', icon: 'loader-circle', content: page('Skeletons that ease into content, and an empty state.', () => pages['loading']?.() ?? []) },
    ] },
    { type: 'group', label: 'Media', items: [
      { value: 'viewer', label: 'Image viewer', icon: 'image', content: page('Zoom, pan, swipe and a filmstrip.', viewerBlock) },
      { value: 'player', label: 'Video player', icon: 'film', content: page('The kit player: keys, gestures, captions, quality and casting.', playerBlock) },
    ] },
    { type: 'separator' },
    { label: 'Streams test page', icon: 'play', action: () => location.assign('./streams.html') },
    { label: 'GitHub', icon: 'external-link', action: () => window.open('https://github.com/bropines/pinus-ui-kit', '_blank', 'noopener') },
  ];
  const fromHash = location.hash.slice(1);
  const layout = sideTabs({
    ariaLabel: 'Sections',
    items,
    titles: true,
    collapsible: true,
    header,
    railHeader: el('b', { className: 'demo-mark', textContent: 'P', title: 'pinus-ui-kit' }),
    ...(fromHash ? { value: fromHash } : {}),
    onChange: (value) => history.replaceState(null, '', `#${value}`),
  });
  layout.element.classList.add('demo-tabs');
  scope.append(layout.element);
  applyTheme();
  // 'system' follows the OS live (the kit theme does it in CSS; Material needs a repaint)
  systemDark.addEventListener('change', () => {
    if (state.mode === 'system') applyTheme();
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
else start();
