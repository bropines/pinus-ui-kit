// Kit-wide settings, set once by the project before it draws anything: the class prefix, the
// strings the kit itself shows, the icon registry and where the shadow host lives.
// Module state only: nothing is put on window, nothing runs on import.

/** A string, or a factory read at draw time (so a locale change shows up on the next redraw). */
export type Label = string | (() => string);

/** Strings the kit draws by itself. Pass translations (or factories) through configureKit. */
export interface KitStrings {
  close: Label;
  dismiss: Label;
  notifications: Label;
  search: Label;
  noResults: Label;
  colorShade: Label;
  colorHue: Label;
  colorPick: Label;
  preview: Label;
  /** The image viewer's accessible name. */
  viewer: Label;
  previous: Label;
  next: Label;
  imageFailed: Label;
  /** The side tabs' rail button. */
  expand: Label;
  collapse: Label;
  /** The side tabs' menu button on a narrow screen. */
  sections: Label;
}

/**
 * Builds an icon by name. Return null for a name you do not have and the kit falls back to its
 * own few icons (x, check, chevrons, search, spinner, alerts, pipette, image).
 */
export type IconFactory = (name: string, className: string) => SVGElement | null | undefined;

export interface KitConfig {
  /**
   * Prefix of every class, id, data attribute and CSS variable: `kdl` gives `#kdl-root`,
   * `.kdl-ui-btn`, `--kdl-primary`, `.kdl-scope`. Lowercase letters and digits, letter first.
   */
  prefix: string;
  strings: Partial<KitStrings>;
  icons: IconFactory | null;
  /**
   * The project's own shadow root to draw overlays into. When set, the kit does not create a host:
   * it styles this root and portals into it. The project then owns the host's inline styles.
   */
  root: (() => ShadowRoot) | null;
  /** Where the kit's own shadow host goes (default: document.documentElement). */
  container: (() => Node) | null;
  /** Move the kit host into the fullscreen element while one is shown (default true). */
  followFullscreen: boolean;
  /** z-index of the kit host (default 2147483000). */
  hostZIndex: number;
}

const DEFAULT_STRINGS: KitStrings = {
  close: 'Close',
  dismiss: 'Dismiss',
  notifications: 'Notifications',
  search: 'Search',
  noResults: 'Nothing found',
  colorShade: 'Shade',
  colorHue: 'Hue',
  colorPick: 'Pick from the screen',
  preview: 'Preview',
  viewer: 'Image viewer',
  previous: 'Previous image',
  next: 'Next image',
  imageFailed: 'The image did not load',
  expand: 'Show labels',
  collapse: 'Icons only',
  sections: 'Sections',
};

/** The current prefix. A live binding: modules read it when they draw, not when they load. */
export let P = 'uik';

const config: KitConfig = {
  prefix: P,
  strings: {},
  icons: null,
  root: null,
  container: null,
  followFullscreen: true,
  hostZIndex: 2147483000,
};

const PREFIX_RE = /^[a-z][a-z0-9]*$/;

/**
 * Sets the kit up. Call it once at startup, before the first component is drawn: nodes drawn
 * earlier keep the old prefix. Later calls merge (e.g. `configureKit({ strings })` on a locale change).
 */
export function configureKit(options: Partial<KitConfig>): void {
  if (options.prefix !== undefined) {
    if (!PREFIX_RE.test(options.prefix)) throw new Error(`pinus-ui-kit: bad prefix "${options.prefix}"`);
    P = options.prefix;
  }
  Object.assign(config, options, {
    prefix: P,
    strings: { ...config.strings, ...(options.strings ?? {}) },
  });
}

export function getKitConfig(): Readonly<KitConfig> {
  return config;
}

/** Resolves a Label. */
export function text(label: Label | null | undefined): string {
  if (label == null) return '';
  return typeof label === 'function' ? label() : label;
}

/** One of the kit's own strings, translated if the project gave one. */
export function kitString(key: keyof KitStrings): string {
  return text(config.strings[key] ?? DEFAULT_STRINGS[key]);
}
