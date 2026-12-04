// The viewer's icons: the project's registry first (configureKit({ icons })), then these shapes, so the
// built-in controls look complete without any registry. Shapes from Lucide (https://lucide.dev), ISC license.

import { P, getKitConfig } from '../core/config';
import { svgEl } from '../core/dom';

type Shape = readonly [tag: 'path' | 'circle' | 'rect' | 'line' | 'polygon', attrs: Record<string, string | number>];
const p = (d: string): Shape => ['path', { d }];

const VIEWER_ICONS: Readonly<Record<string, readonly Shape[]>> = {
  'zoom-in': [['circle', { cx: 11, cy: 11, r: 8 }], p('m21 21-4.3-4.3'), p('M11 8v6'), p('M8 11h6')],
  'zoom-out': [['circle', { cx: 11, cy: 11, r: 8 }], p('m21 21-4.3-4.3'), p('M8 11h6')],
  'rotate-cw': [p('M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8'), p('M21 3v5h-5')],
  'rotate-ccw': [p('M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8'), p('M3 3v5h5')],
  maximize: [p('M8 3H5a2 2 0 0 0-2 2v3'), p('M21 8V5a2 2 0 0 0-2-2h-3'), p('M3 16v3a2 2 0 0 0 2 2h3'), p('M16 21h3a2 2 0 0 0 2-2v-3')],
  minimize: [p('M8 3v3a2 2 0 0 1-2 2H3'), p('M21 8h-3a2 2 0 0 1-2-2V3'), p('M3 16h3a2 2 0 0 1 2 2v3'), p('M16 21v-3a2 2 0 0 1 2-2h3')],
  play: [['polygon', { points: '6 3 20 12 6 21 6 3', fill: 'currentColor' }]],
  pause: [['rect', { x: 14, y: 4, width: 4, height: 16, rx: 1, fill: 'currentColor' }], ['rect', { x: 6, y: 4, width: 4, height: 16, rx: 1, fill: 'currentColor' }]],
  'image-off': [p('M2 2l20 20'), p('M10.41 10.41a2 2 0 1 1-2.83-2.83'), p('M13.5 13.5 6 21'), p('M18 12l3 3'), p('M3.59 3.59A1.99 1.99 0 0 0 3 5v14a2 2 0 0 0 2 2h14c.55 0 1.052-.22 1.41-.59'), p('M21 15V5a2 2 0 0 0-2-2H9')],
};

/** `<prefix>-ui-icon` for the viewer: the project's icon of that name, else the viewer's own. */
export function viewerIcon(name: string, extra?: string): SVGElement {
  const className = [`${P}-ui-icon`, extra].filter(Boolean).join(' ');
  const own = getKitConfig().icons?.(name, className);
  if (own) {
    for (const c of className.split(' ')) own.classList.add(c);
    return own;
  }
  const node = svgEl('svg', {
    class: className,
    xmlns: 'http://www.w3.org/2000/svg',
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    'stroke-width': 2,
    'stroke-linecap': 'round',
    'stroke-linejoin': 'round',
    'aria-hidden': 'true',
  });
  for (const [tag, attrs] of VIEWER_ICONS[name] ?? []) node.appendChild(svgEl(tag, attrs));
  return node;
}
