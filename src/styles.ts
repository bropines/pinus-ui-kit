// The kit's CSS as whole sheets: what every root gets first (core), the classic component set in the
// order Kemono shipped it (kitStyles), and the light-DOM rewrite of any sheet (lightDomCss).

import { P } from './core/config';
import { lightDomCss } from './core/lightCss';

export { lightDomCss } from './core/lightCss';
import { joinStyles, type StyleDef } from './core/registry';
import { tokenStyles } from './tokens';
import { viewportStyles } from './coreStyles';

export { viewportStyles, CORE_STYLES } from './coreStyles';
import { baseStyles } from './base.styles';
import { buttonStyles } from './primitives/button.styles';
import { inputStyles } from './primitives/input.styles';
import { textareaStyles } from './primitives/textarea.styles';
import { selectStyles } from './primitives/select.styles';
import { checkboxStyles } from './primitives/checkbox.styles';
import { switchStyles } from './primitives/switch.styles';
import { sliderStyles } from './primitives/slider.styles';
import { fieldStyles } from './primitives/field.styles';
import { cardStyles } from './primitives/card.styles';
import { badgeStyles } from './primitives/badge.styles';
import { separatorStyles } from './primitives/separator.styles';
import { tabsStyles } from './primitives/tabs.styles';
import { dialogStyles } from './primitives/dialog.styles';
import { sheetStyles } from './primitives/sheet.styles';
import { popoverStyles } from './primitives/popover.styles';
import { tooltipStyles } from './primitives/tooltip.styles';
import { toastStyles } from './primitives/toast.styles';
import { progressStyles } from './primitives/progress.styles';
import { scrollAreaStyles } from './primitives/scrollArea.styles';
import { kbdStyles } from './primitives/kbd.styles';
import { emptyStateStyles } from './primitives/emptyState.styles';
import { skeletonStyles } from './primitives/skeleton.styles';

/** The classic component set, in Kemono's order. */
export const CLASSIC_STYLES: readonly StyleDef[] = [
  viewportStyles,
  tokenStyles,
  baseStyles,
  buttonStyles,
  inputStyles,
  textareaStyles,
  selectStyles,
  checkboxStyles,
  switchStyles,
  sliderStyles,
  fieldStyles,
  cardStyles,
  badgeStyles,
  separatorStyles,
  tabsStyles,
  dialogStyles,
  sheetStyles,
  popoverStyles,
  tooltipStyles,
  toastStyles,
  progressStyles,
  scrollAreaStyles,
  kbdStyles,
  emptyStateStyles,
  skeletonStyles,
];

/**
 * Every classic kit rule as one string, tokens and reset first so component rules win at equal
 * specificity. With prefix `kdl` this is Kemono's `kitStyles` (with `--kdl-radius` in px).
 * Importing this pulls every classic style into the bundle; components alone add only their own.
 */
export function kitStyles(prefix: string = P): string {
  return joinStyles(CLASSIC_STYLES, prefix);
}

/** Kemono's `lightDomKitStyles`: the classic set rewritten for the light DOM. */
export function lightDomKitStyles(prefix: string = P): string {
  return lightDomCss(kitStyles(prefix), prefix);
}
