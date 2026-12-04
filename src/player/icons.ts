// The player's icons: the project's registry first (configureKit({ icons })), then these shapes, so the
// player looks complete without any registry. Shapes from Lucide (https://lucide.dev), ISC license.

import { P, getKitConfig } from '../core/config';
import { svgEl } from '../core/dom';

type Shape = readonly [tag: 'path' | 'circle' | 'rect' | 'line' | 'polygon', attrs: Record<string, string | number>];
const p = (d: string): Shape => ['path', { d }];

export const PLAYER_ICONS: Readonly<Record<string, readonly Shape[]>> = {
  play: [['polygon', { points: '6 3 20 12 6 21 6 3', fill: 'currentColor' }]],
  pause: [['rect', { x: 14, y: 4, width: 4, height: 16, rx: 1, fill: 'currentColor' }], ['rect', { x: 6, y: 4, width: 4, height: 16, rx: 1, fill: 'currentColor' }]],
  'volume-2': [p('M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z'), p('M16 9a5 5 0 0 1 0 6'), p('M19.364 18.364a9 9 0 0 0 0-12.728')],
  'volume-1': [p('M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z'), p('M16 9a5 5 0 0 1 0 6')],
  'volume-x': [p('M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z'), ['line', { x1: 22, x2: 16, y1: 9, y2: 15 }], ['line', { x1: 16, x2: 22, y1: 9, y2: 15 }]],
  maximize: [p('M8 3H5a2 2 0 0 0-2 2v3'), p('M21 8V5a2 2 0 0 0-2-2h-3'), p('M3 16v3a2 2 0 0 0 2 2h3'), p('M16 21h3a2 2 0 0 0 2-2v-3')],
  minimize: [p('M8 3v3a2 2 0 0 1-2 2H3'), p('M21 8h-3a2 2 0 0 1-2-2V3'), p('M3 16h3a2 2 0 0 1 2 2v3'), p('M16 21v-3a2 2 0 0 1 2-2h3')],
  'picture-in-picture-2': [p('M21 9V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h4'), ['rect', { width: 10, height: 7, x: 12, y: 13, rx: 2 }]],
  repeat: [p('m17 2 4 4-4 4'), p('M3 11v-1a4 4 0 0 1 4-4h14'), p('m7 22-4-4 4-4'), p('M21 13v1a4 4 0 0 1-4 4H3')],
  gauge: [p('m12 14 4-4'), p('M3.34 19a10 10 0 1 1 17.32 0')],
  captions: [['rect', { width: 18, height: 14, x: 3, y: 5, rx: 2, ry: 2 }], p('M7 15h4M15 15h2M7 11h2M13 11h4')],
  'list-video': [p('M12 12H3'), p('M16 6H3'), p('M12 18H3'), p('m16 12 5 3-5 3v-6Z')],
  airplay: [p('M5 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-1'), ['polygon', { points: '12 15 17 21 7 21 12 15' }]],
  cast: [p('M2 8V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6'), p('M2 12a9 9 0 0 1 8 8'), p('M2 16a5 5 0 0 1 4 4'), ['line', { x1: 2, x2: 2.01, y1: 20, y2: 20 }]],
  'circle-alert': [['circle', { cx: 12, cy: 12, r: 10 }], ['line', { x1: 12, x2: 12, y1: 8, y2: 12 }], ['line', { x1: 12, x2: 12.01, y1: 16, y2: 16 }]],
  'chevron-left': [p('m15 18-6-6 6-6')],
  'chevron-right': [p('m9 18 6-6-6-6')],
  sun: [['circle', { cx: 12, cy: 12, r: 4 }], p('M12 2v2'), p('M12 20v2'), p('m4.93 4.93 1.41 1.41'), p('m17.66 17.66 1.41 1.41'), p('M2 12h2'), p('M20 12h2'), p('m6.34 17.66-1.41 1.41'), p('m19.07 4.93-1.41 1.41')],
  check: [p('M20 6 9 17l-5-5')],
};

/** `<prefix>-ui-icon` for the player: the project's icon of that name, else the player's own. */
export function playerIcon(name: string, extra?: string): SVGElement {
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
  for (const [tag, attrs] of PLAYER_ICONS[name] ?? []) node.appendChild(svgEl(tag, attrs));
  return node;
}
