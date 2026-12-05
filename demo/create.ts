// The Create page: pick a style, base colour, theme colour, fonts and radius on the left, see a
// canvas of real cards scroll sideways on the right, and take the theme away as code or as a short
// preset code. In the spirit of shadcn/ui's Create page; the cards and their content are our own.
import {
  ACCENTS,
  addKitStyles,
  applyAccent,
  applyMaterial,
  applyPalette,
  applySkin,
  badge,
  button,
  card,
  checkbox,
  copyButton,
  dialog,
  el,
  emptyState,
  field,
  input,
  kitIcon,
  kitScope,
  materialTokens,
  numberStepper,
  odometer,
  paletteTokens,
  progress,
  segmented,
  select,
  setOdometer,
  setProgress,
  slider,
  switchControl,
  tabs,
  textarea,
  type Child,
  type PaletteBase,
} from '../src/index';

addKitStyles(
  'demo-create',
  String.raw`
.demo-create { display: grid; grid-template-columns: 244px minmax(0, 1fr); gap: 16px; height: calc(100dvh - 200px); min-height: 480px; }
.demo-create__panel { display: flex; flex-direction: column; gap: 8px; min-height: 0; overflow: auto; padding: 8px; border: 1px solid var(--uik-border); border-radius: calc(var(--uik-radius) + 6px); background: var(--uik-card); }
.demo-create__opt { display: flex; flex-direction: column; gap: 4px; padding: 8px 10px; border: 1px solid var(--uik-border); border-radius: var(--uik-radius); }
.demo-create__opt small { color: var(--uik-muted-foreground); font-size: 11px; }
.demo-create__pick { display: flex; align-items: center; gap: 8px; }
.demo-create__pick > :last-child { flex: 1 1 auto; min-width: 0; }
.demo-create__opt select { height: 32px; font-size: 13px; font-weight: 600; }
.demo-create__dot { width: 14px; height: 14px; border-radius: 50%; flex: none; background: var(--dot); box-shadow: inset 0 0 0 1px rgba(127,127,127,.4); }
.demo-create__actions { display: flex; flex-direction: column; gap: 6px; margin-top: auto; padding-top: 8px; border-top: 1px solid var(--uik-border); }
.demo-create__actions .uik-ui-btn { width: 100%; }
.demo-create__full { width: 100%; }
.demo-create__code { font-family: ui-monospace, SFMono-Regular, Consolas, monospace; }
.demo-create__canvas { min-width: 0; min-height: 0; overflow: auto; padding: 20px; border: 1px solid var(--uik-border); border-radius: calc(var(--uik-radius) + 6px); background: var(--uik-background); color: var(--uik-foreground); font-family: var(--uik-font); scroll-snap-type: x proximity; }
.demo-create__cols { display: flex; align-items: flex-start; gap: 16px; width: max-content; }
.demo-create__col { display: flex; flex-direction: column; gap: 16px; width: 340px; scroll-snap-align: start; }
.demo-create__canvas .uik-ui-card__title, .demo-create__big { font-family: var(--demo-heading, var(--uik-font)); }
.demo-create__bars { display: flex; align-items: flex-end; gap: 10px; height: 140px; padding-top: 8px; }
.demo-create__bar { flex: 1; display: flex; flex-direction: column; align-items: center; gap: 6px; height: 100%; justify-content: flex-end; color: var(--uik-muted-foreground); font-size: 11px; }
.demo-create__bar i { display: block; width: 100%; height: var(--h); border-radius: calc(var(--uik-radius) * .6) calc(var(--uik-radius) * .6) 2px 2px; background: var(--demo-chart, var(--uik-primary)); transition: height .5s cubic-bezier(.22, 1, .36, 1); }
.demo-create__tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.demo-create__tile { display: flex; flex-direction: column; gap: 2px; padding: 10px 12px; border-radius: var(--uik-radius); background: var(--uik-muted); }
.demo-create__tile small, .demo-create__label { color: var(--uik-muted-foreground); font-size: 11px; font-weight: 600; letter-spacing: .06em; text-transform: uppercase; }
.demo-create__tile b { font-size: 17px; }
.demo-create__tile span { color: var(--uik-muted-foreground); font-size: 12px; }
.demo-create__big { font-size: 34px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.1; }
.demo-create__kv { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; color: var(--uik-muted-foreground); }
.demo-create__kv b { color: var(--uik-foreground); font-weight: 600; }
.demo-create__item { display: grid; grid-template-columns: auto minmax(0, 1fr) auto; align-items: center; gap: 12px; padding: 8px 0; border-bottom: 1px solid var(--uik-border); font-size: 13px; }
.demo-create__item:last-child { border-bottom: 0; }
.demo-create__item small { display: block; color: var(--uik-muted-foreground); font-size: 12px; }
.demo-create__icon { display: grid; place-items: center; width: 34px; height: 34px; border-radius: var(--uik-radius); background: var(--uik-muted); }
.demo-create__icon .uik-ui-icon { width: 16px; height: 16px; }
.demo-create__canvas .uik-ui-progress--circle { --uik-primary: var(--demo-chart, var(--uik-primary)); }
.demo-create__goal .uik-ui-progress { margin: 8px 0 4px; }
@media (max-width: 760px) { .demo-create { grid-template-columns: minmax(0, 1fr); height: auto; } .demo-create__canvas { height: 70vh; } }
`
);

// ---- the theme being made ------------------------------------------------------------------------

interface Base {
  label: string;
  light: Omit<PaletteBase, 'accent'>;
  dark: Omit<PaletteBase, 'accent'>;
}
// Neutral bases in light and dark (Tailwind's grey families)
const BASES: Record<string, Base> = {
  neutral: { label: 'Neutral', light: { bg: '#ffffff', surface: '#fafafa', text: '#0a0a0a' }, dark: { bg: '#0a0a0a', surface: '#171717', text: '#fafafa' } },
  zinc: { label: 'Zinc', light: { bg: '#ffffff', surface: '#fafafa', text: '#09090b' }, dark: { bg: '#09090b', surface: '#18181b', text: '#fafafa' } },
  stone: { label: 'Stone', light: { bg: '#ffffff', surface: '#fafaf9', text: '#0c0a09' }, dark: { bg: '#0c0a09', surface: '#1c1917', text: '#fafaf9' } },
  slate: { label: 'Slate', light: { bg: '#ffffff', surface: '#f8fafc', text: '#020617' }, dark: { bg: '#020617', surface: '#0f172a', text: '#f8fafc' } },
  gray: { label: 'Gray', light: { bg: '#ffffff', surface: '#f9fafb', text: '#030712' }, dark: { bg: '#030712', surface: '#111827', text: '#f9fafb' } },
};
const COLORS: Record<string, string> = { base: '', ...ACCENTS };
const FONTS: Record<string, { label: string; stack: string }> = {
  system: { label: 'System', stack: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif" },
  inter: { label: 'Inter', stack: "Inter, 'Segoe UI', system-ui, sans-serif" },
  rounded: { label: 'Rounded', stack: "ui-rounded, 'SF Pro Rounded', Nunito, Quicksand, system-ui, sans-serif" },
  serif: { label: 'Serif', stack: "Georgia, 'Times New Roman', serif" },
  mono: { label: 'Mono', stack: 'ui-monospace, SFMono-Regular, Consolas, monospace' },
};
const RADII: Record<string, number> = { none: 0, small: 4, default: 8, medium: 12, large: 16 };

// Every option as an ordered list: the preset code is the indices, packed
const OPTIONS = {
  style: ['kit', 'material'],
  base: Object.keys(BASES),
  theme: Object.keys(COLORS),
  chart: Object.keys(COLORS),
  heading: Object.keys(FONTS),
  font: Object.keys(FONTS),
  radius: Object.keys(RADII),
  mode: ['system', 'light', 'dark'],
} as const;
type Key = keyof typeof OPTIONS;
type Choice = Record<Key, string>;
const KEYS = Object.keys(OPTIONS) as Key[];
const DEFAULT: Choice = { style: 'kit', base: 'neutral', theme: 'base', chart: 'blue', heading: 'system', font: 'system', radius: 'default', mode: 'system' };
const ABC = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

/** The choice as a short code: the option indices in mixed radix, then base 62. */
export function presetCode(c: Choice): string {
  let n = 0;
  for (const key of KEYS) n = n * OPTIONS[key].length + Math.max(0, (OPTIONS[key] as readonly string[]).indexOf(c[key]));
  let out = '';
  do {
    out = ABC[n % 62] + out;
    n = Math.floor(n / 62);
  } while (n > 0);
  return out;
}

/** A code back to a choice; null if it is not one. */
export function parsePreset(code: string): Choice | null {
  const clean = code.trim().replace(/^--preset\s+/, '');
  if (!/^[0-9a-zA-Z]{1,8}$/.test(clean)) return null;
  let n = 0;
  for (const ch of clean) n = n * 62 + ABC.indexOf(ch);
  const out = {} as Choice;
  for (const key of [...KEYS].reverse()) {
    const list = OPTIONS[key] as readonly string[];
    out[key] = list[n % list.length] ?? DEFAULT[key];
    n = Math.floor(n / list.length);
  }
  return n === 0 ? out : null;
}

const darkNow = (c: Choice) => (c.mode === 'system' ? window.matchMedia('(prefers-color-scheme: dark)').matches : c.mode === 'dark');

/** The kit palette for a choice in one mode. "Base" as the theme colour: the text colour, as in shadcn's neutral. */
function paletteOf(c: Choice, dark: boolean): PaletteBase {
  const base = (BASES[c.base] ?? (BASES['neutral'] as Base))[dark ? 'dark' : 'light'];
  return { ...base, accent: COLORS[c.theme] || base.text };
}
const seedOf = (c: Choice) => COLORS[c.theme] || '#6750a4';
const chartOf = (c: Choice, dark: boolean) => COLORS[c.chart] || paletteOf(c, dark).text;

function paintCanvas(node: HTMLElement, c: Choice): void {
  const dark = darkNow(c);
  if (c.style === 'material') {
    applyMaterial(node, seedOf(c), { dark });
    applySkin(node, 'material');
  } else {
    applySkin(node, null);
    applyPalette(node, paletteOf(c, dark));
  }
  applyAccent(node, null);
  node.dataset['theme'] = dark ? 'dark' : 'light';
  node.style.setProperty('--uik-radius', `${RADII[c.radius] ?? 8}px`);
  node.style.setProperty('--uik-font', FONTS[c.font]?.stack ?? 'system-ui');
  node.style.setProperty('--demo-heading', FONTS[c.heading]?.stack ?? 'system-ui');
  node.style.setProperty('--demo-chart', chartOf(c, dark));
}

const block = (selector: string, tokens: Record<string, string>) =>
  `${selector} {\n${Object.entries(tokens).map(([k, v]) => `  ${k}: ${v};`).join('\n')}\n}`;

/** The theme as CSS for the kit host and scopes: light, then dark. */
export function themeCss(c: Choice, prefix = 'uik'): string {
  const extra = (dark: boolean) => ({
    [`--${prefix}-radius`]: `${RADII[c.radius] ?? 8}px`,
    [`--${prefix}-font`]: FONTS[c.font]?.stack ?? 'system-ui',
    [`--${prefix}-chart`]: chartOf(c, dark),
  });
  const tokens = (dark: boolean) => ({ ...(c.style === 'material' ? materialTokens(seedOf(c), { dark }, prefix) : paletteTokens(paletteOf(c, dark), prefix)), ...extra(dark) });
  return [
    `/* pinus-ui-kit theme  --preset ${presetCode(c)} */`,
    block(`:host, .${prefix}-scope`, tokens(false)),
    block(`:host([data-theme="dark"]), .${prefix}-scope[data-theme="dark"]`, tokens(true)),
  ].join('\n\n');
}

/** The theme as TypeScript: the same tokens through the kit's own calls. */
export function themeTs(c: Choice): string {
  const radius = RADII[c.radius] ?? 8;
  const font = FONTS[c.font]?.stack ?? 'system-ui';
  if (c.style === 'material') {
    return `import { applyMaterial, applySkin, getKitHost, setKitSkin } from 'pinus-ui-kit';

const dark = matchMedia('(prefers-color-scheme: dark)').matches;
setKitSkin('material');                                   // dialogs, popovers, toasts
applyMaterial(getKitHost(), '${seedOf(c)}', { dark });
applySkin(scope, 'material');                             // a light-DOM .uik-scope
applyMaterial(scope, '${seedOf(c)}', { dark });
getKitHost().style.setProperty('--uik-font', "${font}");`;
  }
  const p = (dark: boolean) => JSON.stringify(paletteOf(c, dark)).replace(/"(\w+)":/g, '$1: ').replace(/,/g, ', ');
  return `import { applyPalette, getKitHost } from 'pinus-ui-kit';

const light = ${p(false)};
const dark = ${p(true)};
const host = getKitHost();                                // and any .uik-scope
const media = matchMedia('(prefers-color-scheme: dark)');
const paint = () => applyPalette(host, media.matches ? dark : light);
paint();
media.addEventListener('change', paint);
host.style.setProperty('--uik-radius', '${radius}px');
host.style.setProperty('--uik-font', "${font}");`;
}

// ---- the canvas: our own cards -----------------------------------------------------------------------

const icon = (name: string) => el('span', { className: 'demo-create__icon' }, [kitIcon(name)]);
const kv = (k: string, v: string) => el('div', { className: 'demo-create__kv' }, [el('span', { textContent: k }), el('b', { textContent: v })]);
const tile = (label: string, value: string, note: string) =>
  el('div', { className: 'demo-create__tile' }, [el('small', { textContent: label }), el('b', { textContent: value }), el('span', { textContent: note })]);

function chartCard(): HTMLElement {
  const months = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const values = [42, 68, 51, 86, 47, 100];
  const bars = el('div', { className: 'demo-create__bars' }, months.map((m, i) => {
    const bar = el('i');
    bar.style.setProperty('--h', `${values[i] ?? 0}%`);
    return el('div', { className: 'demo-create__bar' }, [bar, el('span', { textContent: m })]);
  }));
  const shuffle = button({ label: 'Refresh', variant: 'outline', size: 'sm', icon: 'download' });
  shuffle.addEventListener('click', () => bars.querySelectorAll('i').forEach((b) => b.style.setProperty('--h', `${20 + Math.round(Math.random() * 80)}%`)));
  return card({
    title: 'Downloads',
    description: 'Files saved in the last six months',
    headerAction: shuffle,
    content: [bars, el('div', { className: 'demo-create__tiles' }, [tile('Queue', '12 files', '3 creators'), tile('Saved', '3.2 GB', 'this month')])],
    footer: [button({ label: 'Open folder', variant: 'secondary', className: 'demo-create__full' })],
  });
}

function exportCard(): HTMLElement {
  const value = el('b', { className: 'demo-create__big', textContent: '4' });
  return card({
    title: 'Export settings',
    description: 'How new posts are saved.',
    headerAction: button({ icon: 'x', size: 'icon', variant: 'ghost', ariaLabel: 'Close' }),
    content: [
      field({ label: 'File names', control: select({ options: ['{creator}/{date} {title}', '{post_id}_{index}', '{title}'], ariaLabel: 'File names' }) }),
      el('div', { className: 'demo-create__kv' }, [el('b', { textContent: 'Parallel downloads' }), value]),
      slider({ min: 1, max: 8, value: 4, ariaLabel: 'Parallel downloads', onInput: (v) => (value.textContent = String(v)) }),
      field({ label: 'Notes', control: textarea({ placeholder: 'Anything to remember about this creator…', rows: 3 }) }),
    ],
    footer: [button({ label: 'Save settings', className: 'demo-create__full' })],
  });
}

function queueCard(): HTMLElement {
  const files = [
    { name: 'cover_full.png', size: '12.4 MB', v: 72 },
    { name: 'chapter-12.zip', size: '210 MB', v: 34 },
    { name: 'voice_memo.mp3', size: '8.1 MB', v: 96 },
    { name: 'sketches.psd', size: '640 MB', v: 8 },
  ];
  const rings = files.map((f) => progress({ shape: 'circle', value: f.v, size: 34, ariaLabel: f.name }));
  const values = files.map((f) => f.v);
  setInterval(() => {
    if (!rings[0]?.isConnected) return;
    values.forEach((v, i) => {
      values[i] = v >= 100 ? 0 : Math.min(100, v + Math.round(Math.random() * 12));
      setProgress(rings[i] as HTMLElement, values[i] ?? 0);
    });
  }, 900);
  return card({
    title: 'Download queue',
    description: 'Four files in flight',
    headerAction: badge({ text: 'Live', variant: 'secondary' }),
    content: files.map((f, i) => el('div', { className: 'demo-create__item' }, [rings[i] as HTMLElement, el('div', {}, [el('b', { textContent: f.name }), el('small', { textContent: f.size })]), button({ icon: 'x', size: 'icon', variant: 'ghost', ariaLabel: `Cancel ${f.name}` })])),
  });
}

function storageCard(): HTMLElement {
  const total = odometer(0, { format: (v) => `${v.toFixed(1)} GB` });
  setTimeout(() => setOdometer(total, 48.6), 300);
  return card({
    content: [
      el('span', { className: 'demo-muted', textContent: 'Local archive' }),
      el('div', { className: 'demo-create__big' }, [total]),
      el('div', { className: 'demo-row' }, [badge({ text: 'Synced', icon: 'check' })]),
      kv('Images', '31.2 GB'),
      kv('Video', '14.9 GB'),
      kv('Other', '2.5 GB'),
    ],
  });
}

function goalsCard(): HTMLElement {
  const goal = (label: string, value: string, pct: number, note: string) =>
    el('div', { className: 'demo-create__tile demo-create__goal' }, [el('small', { textContent: label }), el('b', { className: 'demo-create__big', textContent: value }), progress({ value: pct, ariaLabel: label }), el('div', { className: 'demo-create__kv' }, [el('span', { textContent: `${pct}% done` }), el('b', { textContent: note })])]);
  return card({
    title: 'Backups',
    description: 'Creators archived this year',
    headerAction: button({ label: 'New backup', variant: 'outline', size: 'sm' }),
    content: [goal('Full archive', '1,240 posts', 65, '806 saved'), goal('Video only', '210 posts', 32, '67 saved')],
  });
}

function syncCard(): HTMLElement {
  const row = (label: string, note: string, on: boolean) =>
    el('div', { className: 'demo-create__item' }, [icon(on ? 'bell' : 'layers'), el('div', {}, [el('b', { textContent: label }), el('small', { textContent: note })]), switchControl({ checked: on, ariaLabel: label })]);
  return card({ title: 'Sync', description: 'What follows you between browsers.', content: [row('Settings', 'Themes, shortcuts', true), row('History', 'Saved posts', true), row('Queue', 'Unfinished files', false)] });
}

function archiveCard(): HTMLElement {
  return card({
    title: 'New archive',
    content: [
      field({ label: 'Name', control: input({ value: 'Winter 2026', ariaLabel: 'Name' }) }),
      field({ label: 'Format', control: segmented({ ariaLabel: 'Format', options: ['Zip', 'Folder', 'CBZ'], value: 'Zip', fullWidth: true }) }),
      field({ label: 'Posts per file', control: numberStepper({ value: 50, min: 10, max: 500, step: 10, ariaLabel: 'Posts per file' }), orientation: 'horizontal' }),
      el('label', { className: 'demo-row demo-muted' }, [checkbox({ checked: true }), 'Keep the original file names']),
    ],
    footer: [button({ label: 'Start archive', icon: 'download', className: 'demo-create__full' })],
  });
}

function activityCard(): HTMLElement {
  const items: Array<[string, string, string, string, string]> = [
    ['image', 'Moonlit harbour', 'Images · 14 files', 'Today, 10:24', '84 MB'],
    ['film', 'Timelapse, part 3', 'Video', 'Yesterday', '1.2 GB'],
    ['file', 'Brush pack v2', 'Downloads', 'Dec 2', '36 MB'],
    ['play', 'Studio stream', 'Video', 'Nov 29', '2.8 GB'],
  ];
  return card({
    title: 'Recent activity',
    description: 'Your latest saves.',
    headerAction: button({ label: 'View all', variant: 'ghost', size: 'sm' }),
    content: items.map(([ic, name, kind, when, size]) => el('div', { className: 'demo-create__item' }, [icon(ic), el('div', {}, [el('b', { textContent: name }), el('small', { textContent: `${kind} · ${when}` })]), el('b', { textContent: size })])),
  });
}

function emptyCard(): HTMLElement {
  return card({ content: [emptyState({ icon: 'download', title: 'No creators yet', description: 'Follow a creator and their new posts show up here, ready to save.', action: button({ label: 'Add creator', size: 'sm' }) })] });
}

function readerCard(): HTMLElement {
  return card({
    title: 'Reader',
    content: [
      tabs({ ariaLabel: 'Reader', items: [
        { value: 'page', label: 'Page', content: () => el('div', { className: 'uik-ui-stack' }, [field({ label: 'Fit', control: segmented({ ariaLabel: 'Fit', options: ['Width', 'Height', 'Original'], value: 'Width', fullWidth: true }) }), field({ label: 'Zoom', control: slider({ value: 100, min: 50, max: 200, showValue: (v) => `${v}%`, ariaLabel: 'Zoom' }) })]) },
        { value: 'keys', label: 'Keys', content: () => el('div', { className: 'uik-ui-stack' }, [kv('Next page', '→ or Space'), kv('Previous page', '←'), kv('Download', 'D')]) },
      ] }),
    ],
  });
}

function canvasColumns(): HTMLElement {
  const col = (...cards: HTMLElement[]) => el('div', { className: 'demo-create__col' }, cards);
  return el('div', { className: 'demo-create__cols' }, [
    col(chartCard(), emptyCard()),
    col(exportCard(), storageCard()),
    col(goalsCard(), activityCard()),
    col(queueCard(), syncCard()),
    col(archiveCard(), readerCard()),
  ]);
}

// ---- the page --------------------------------------------------------------------------------------

const STORE = 'pinus-demo-create';

export function createPage(): HTMLElement[] {
  let choice: Choice = { ...DEFAULT };
  try {
    const saved = parsePreset(localStorage.getItem(STORE) ?? '');
    if (saved) choice = saved;
  } catch {
    /* private mode */
  }

  const canvas = kitScope([canvasColumns()]);
  canvas.classList.add('demo-create__canvas');
  const panel = el('aside', { className: 'demo-create__panel', ariaLabel: 'Theme' });
  const codeBtn = button({ label: '', variant: 'outline', className: 'demo-create__code', title: 'Copy the preset code' });

  const apply = () => {
    paintCanvas(canvas, choice);
    codeBtn.textContent = `--preset ${presetCode(choice)}`;
    try {
      localStorage.setItem(STORE, presetCode(choice));
    } catch {
      /* private mode */
    }
  };
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => choice.mode === 'system' && apply());

  const LABELS: Record<Key, string> = { style: 'Style', base: 'Base colour', theme: 'Theme', chart: 'Chart colour', heading: 'Heading', font: 'Font', radius: 'Radius', mode: 'Mode' };
  const nameOf = (key: Key, value: string): string => {
    if (key === 'style') return value === 'material' ? 'Material 3 Expressive' : 'Kit';
    if (key === 'base') return BASES[value]?.label ?? value;
    if (key === 'heading' || key === 'font') return FONTS[value]?.label ?? value;
    return value.charAt(0).toUpperCase() + value.slice(1);
  };
  const dotColour = (key: Key, value: string) => {
    if (key === 'base') return BASES[value]?.[darkNow(choice) ? 'dark' : 'light'].surface ?? '#888';
    return COLORS[value] || (darkNow(choice) ? '#fafafa' : '#0a0a0a');
  };

  const drawPanel = () => {
    const option = (key: Key): HTMLElement => {
      const list = OPTIONS[key] as readonly string[];
      const control = select({ ariaLabel: LABELS[key], value: choice[key], options: list.map((v) => ({ value: v, label: nameOf(key, v) })), onChange: (v) => { choice = { ...choice, [key]: v }; apply(); drawPanel(); } });
      const pick: Child[] = [control];
      if (key === 'base' || key === 'theme' || key === 'chart') {
        const dot = el('i', { className: 'demo-create__dot' });
        dot.style.setProperty('--dot', dotColour(key, choice[key]));
        pick.unshift(dot);
      }
      return el('div', { className: 'demo-create__opt' }, [el('small', { textContent: LABELS[key] }), el('div', { className: 'demo-create__pick' }, pick)]);
    };
    const shuffle = button({ label: 'Shuffle', variant: 'outline', icon: 'sparkles', onClick: () => {
      const pick = (key: Key) => { const list = OPTIONS[key] as readonly string[]; return list[Math.floor(Math.random() * list.length)] ?? DEFAULT[key]; };
      choice = { ...choice, base: pick('base'), theme: pick('theme'), chart: pick('chart'), heading: pick('heading'), font: pick('font'), radius: pick('radius') };
      apply();
      drawPanel();
    } });
    panel.replaceChildren(
      ...KEYS.map(option),
      el('div', { className: 'demo-create__actions' }, [codeBtn, button({ label: 'Open preset', variant: 'outline', onClick: openPreset }), shuffle, button({ label: 'Get code', icon: 'type', onClick: getCode })])
    );
  };

  codeBtn.addEventListener('click', () => void navigator.clipboard?.writeText(`--preset ${presetCode(choice)}`).catch(() => {}));

  function openPreset(): void {
    const field_ = input({ placeholder: '--preset 1a2B3c', ariaLabel: 'Preset code' });
    const error = el('p', { className: 'demo-muted', textContent: '' });
    const d = dialog({
      title: 'Open a preset',
      description: 'Paste a code from the Create page.',
      size: 'sm',
      content: [field_, error],
      footer: [
        button({ label: 'Cancel', variant: 'ghost', onClick: () => d.close() }),
        button({ label: 'Open', onClick: () => {
          const next = parsePreset(field_.value);
          if (!next) {
            error.textContent = 'That is not a preset code.';
            return;
          }
          choice = next;
          apply();
          drawPanel();
          d.close();
        } }),
      ],
    });
    d.open();
  }

  function getCode(): void {
    const css = themeCss(choice);
    const ts = themeTs(choice);
    const pre = (text: string) => el('pre', { className: 'demo-code demo-create__code', textContent: text });
    const d = dialog({
      title: 'Theme code',
      description: 'Put it on the kit host and on your .uik-scope. Swap uik for your prefix.',
      size: 'lg',
      content: [tabs({ ariaLabel: 'Format', items: [
        { value: 'css', label: 'CSS', content: () => el('div', { className: 'uik-ui-stack' }, [copyButton({ text: css, label: 'Copy CSS', variant: 'outline', size: 'sm' }), pre(css)]) },
        { value: 'ts', label: 'TypeScript', content: () => el('div', { className: 'uik-ui-stack' }, [copyButton({ text: ts, label: 'Copy TypeScript', variant: 'outline', size: 'sm' }), pre(ts)]) },
      ] })],
    });
    d.open();
  }

  apply();
  drawPanel();
  return [el('div', { className: 'demo-create' }, [panel, canvas])];
}
