// Skins: a whole design language over the kit's markup. 'material' is Material 3 Expressive. A skin
// changes shapes, components and motion; colours stay with the theme (applyMaterial gives M3 ones).

import { useStyles } from '../core/registry';
import { setKitHostData } from '../root';
import { materialSkinStyles } from './material.styles';

export type KitSkin = 'material';

/** Puts a skin on the kit host (dialogs, popovers, toasts); null goes back to the kit's own look. */
export function setKitSkin(skin: KitSkin | null): void {
  if (skin) useStyles(materialSkinStyles);
  setKitHostData('skin', skin);
}

/** Puts a skin on a light-DOM `.<prefix>-scope` (or takes it off with null). */
export function applySkin(scope: HTMLElement, skin: KitSkin | null): void {
  if (skin) {
    useStyles(materialSkinStyles);
    scope.dataset['skin'] = skin;
  } else delete scope.dataset['skin'];
}
