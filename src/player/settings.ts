import { settingRow, optionSetting } from '../settings/row';
import { switchControl } from '../primitives/switch';
import { slider } from '../primitives/slider';
import { labelReader, readPlayerPrefs, writePlayerPref, type PlayerLabels, type PlayerPrefs, type PlayerStore } from './prefs';

export interface PlayerSettingsOptions {
  store: PlayerStore;
  storePrefix?: string;
  defaults?: Partial<PlayerPrefs>;
  labels?: Partial<PlayerLabels>;
  /** Speed choices (default 0.5–2). */
  rates?: number[];
  /** Seek step choices in seconds (default 5, 10, 15, 30). */
  steps?: number[];
  /** Which rows, in order (default: all). */
  rows?: Array<'rate' | 'volume' | 'autoplay' | 'loop' | 'gestures' | 'seekStep' | 'rememberPosition' | 'captions'>;
  /** After every change, with the new prefs (to update an open player, say). */
  onChange?: (prefs: PlayerPrefs) => void;
}

/**
 * The player's settings as kit setting rows, read from and written to the project's store: the
 * same keys `videoPlayer` reads, so a player opened later starts with them. Put the rows in any
 * settings panel; build it with `redrawable` and the rows keep unsaved values across a locale change.
 */
export function playerSettings(options: PlayerSettingsOptions): HTMLDivElement[] {
  const L = labelReader(options.labels);
  const prefix = options.storePrefix ?? '';
  const prefs = readPlayerPrefs(options.store, options.defaults, prefix);
  const set = <K extends keyof PlayerPrefs>(name: K, value: PlayerPrefs[K]) => {
    prefs[name] = value;
    writePlayerPref(options.store, name, value, prefix);
    options.onChange?.({ ...prefs });
  };
  const toggle = (name: 'autoplay' | 'loop' | 'gestures' | 'rememberPosition' | 'captions', label: string, hint?: string) =>
    settingRow({
      label,
      hint,
      control: switchControl({ checked: prefs[name], ariaLabel: label, key: `player.${name}`, onChange: (on) => set(name, on) }),
    });
  const rates = options.rates ?? [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2];
  const steps = options.steps ?? [5, 10, 15, 30];
  const builders = {
    rate: () =>
      optionSetting({
        label: L('defaultSpeed'),
        mode: 'select',
        key: 'player.rate',
        value: String(prefs.rate),
        options: rates.map((r) => ({ value: String(r), label: r === 1 ? `${L('normal')} (1×)` : `${r}×` })),
        onChange: (v) => set('rate', Number(v)),
      }),
    volume: () =>
      settingRow({
        label: L('defaultVolume'),
        control: slider({ min: 0, max: 100, step: 5, value: Math.round(prefs.volume * 100), ariaLabel: L('defaultVolume'), showValue: (v) => `${v}%`, onChange: (v) => set('volume', v / 100) }),
      }),
    autoplay: () => toggle('autoplay', L('autoplay')),
    loop: () => toggle('loop', L('loop').replace(/\s*\(.\)$/, '')),
    gestures: () => toggle('gestures', L('gestures'), L('gesturesHint')),
    seekStep: () =>
      optionSetting({
        label: L('seekStep'),
        mode: 'select',
        key: 'player.seekStep',
        value: String(prefs.seekStep),
        options: steps.map((s) => ({ value: String(s), label: `${s} ${L('seconds')}` })),
        onChange: (v) => set('seekStep', Number(v)),
      }),
    rememberPosition: () => toggle('rememberPosition', L('rememberPosition')),
    captions: () => toggle('captions', L('captions').replace(/\s*\(.\)$/, '')),
  } as const;
  const rows = options.rows ?? ['rate', 'volume', 'seekStep', 'autoplay', 'loop', 'captions', 'gestures', 'rememberPosition'];
  return rows.map((name) => builders[name]());
}
