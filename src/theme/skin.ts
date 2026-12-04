// Skins: a whole design language over the kit's markup. 'material' is Material 3 Expressive. A skin
// changes shapes, components and motion; colours stay with the theme (applyMaterial gives M3 ones).

import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { getKitHost, setKitHostData } from '../root';
import { materialSkinStyles } from './material.styles';

export type KitSkin = 'material';

// The wavy progress is an SVG mask from a data: URL. A page whose CSP blocks data: images would
// hide a masked element completely, so one probe checks; if it fails, the skin draws a flat bar.
let dataImages: 'unknown' | 'probing' | 'ok' | 'blocked' = 'unknown';

function flatten(node: HTMLElement): void {
  node.dataset['wave'] = 'flat';
}

function probeDataImages(): void {
  if (dataImages !== 'unknown' || typeof Image === 'undefined') return;
  dataImages = 'probing';
  const img = new Image();
  img.onload = () => {
    dataImages = 'ok';
  };
  img.onerror = () => {
    dataImages = 'blocked';
    flatten(getKitHost());
    document.querySelectorAll<HTMLElement>(`.${P}-scope[data-skin]`).forEach(flatten);
  };
  img.src = `data:image/svg+xml,${encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='1' height='1'/>")}`;
}

/** Puts a skin on the kit host (dialogs, popovers, toasts); null goes back to the kit's own look. */
export function setKitSkin(skin: KitSkin | null): void {
  if (skin) {
    useStyles(materialSkinStyles);
    probeDataImages();
  }
  setKitHostData('skin', skin);
}

/** Puts a skin on a light-DOM `.<prefix>-scope` (or takes it off with null). */
export function applySkin(scope: HTMLElement, skin: KitSkin | null): void {
  if (skin) {
    useStyles(materialSkinStyles);
    probeDataImages();
    scope.dataset['skin'] = skin;
    if (dataImages === 'blocked') flatten(scope);
  } else delete scope.dataset['skin'];
}
