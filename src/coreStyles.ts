import { defineStyles, type StyleDef } from './core/registry';
import { tokenStyles, themeExtraStyles } from './tokens';
import { baseStyles } from './base.styles';

// --<prefix>-vh: 1% of the visible viewport. On phones vh also counts the area under the browser's own bars, so a
// dialog sized in vh ran past the top of the screen; dvh leaves them out (vh where it is unknown)
export const viewportStyles: StyleDef = defineStyles(
  'viewport',
  0,
  `:host, :root { --__P__-vh: 1vh; }
@supports (height: 1dvh) {
  :host, :root { --__P__-vh: 1dvh; }
}
`
);

/** What every mounted root gets before any component: viewport unit, tokens, reset. */
export const CORE_STYLES: readonly StyleDef[] = [viewportStyles, tokenStyles, themeExtraStyles, baseStyles];

