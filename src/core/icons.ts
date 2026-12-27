// Icons. The project supplies its own registry through configureKit({ icons }); the kit keeps only
// the handful it draws by itself, as shape data rendered with createElementNS (no markup strings).
// Shapes from Lucide (https://lucide.dev), ISC license.

import { getKitConfig, P } from './config';
import { svgEl } from './dom';

/** Any name the project registry (or the kit) knows. */
export type IconName = string;

type Shape = readonly [tag: 'path' | 'circle' | 'rect' | 'line' | 'polyline', attrs: Record<string, string | number>];

const p = (d: string): Shape => ['path', { d }];

/** The icons the kit itself uses. */
export const KIT_ICONS: Readonly<Record<string, readonly Shape[]>> = {
  x: [p('M18 6 6 18'), p('m6 6 12 12')],
  check: [p('M20 6 9 17l-5-5')],
  'chevron-down': [p('m6 9 6 6 6-6')],
  'chevron-up': [p('m18 15-6-6-6 6')],
  'chevron-left': [p('m15 18-6-6 6-6')],
  'chevron-right': [p('m9 18 6-6-6-6')],
  'chevrons-up-down': [p('m7 15 5 5 5-5'), p('m7 9 5-5 5 5')],
  search: [['circle', { cx: 11, cy: 11, r: 8 }], p('m21 21-4.3-4.3')],
  'loader-circle': [p('M21 12a9 9 0 1 1-6.219-8.56')],
  'circle-x': [['circle', { cx: 12, cy: 12, r: 10 }], p('m15 9-6 6'), p('m9 9 6 6')],
  'triangle-alert': [p('m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3'), p('M12 9v4'), p('M12 17h.01')],
  info: [['circle', { cx: 12, cy: 12, r: 10 }], p('M12 16v-4'), p('M12 8h.01')],
  pipette: [p('m2 22 1-1h3l9-9'), p('M3 21v-3l9-9'), p('m15 6 3.4-3.4a2.1 2.1 0 1 1 3 3L18 9l.4.4a2.1 2.1 0 1 1-3 3l-3.8-3.8a2.1 2.1 0 1 1 3-3l.4.4Z')],
  copy: [['rect', { width: 14, height: 14, x: 8, y: 8, rx: 2, ry: 2 }], p('M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2')],
  plus: [p('M5 12h14'), p('M12 5v14')],
  minus: [p('M5 12h14')],
  eye: [p('M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0'), ['circle', { cx: 12, cy: 12, r: 3 }]],
  menu: [p('M4 12h16'), p('M4 6h16'), p('M4 18h16')],
  'panel-left': [['rect', { width: 18, height: 18, x: 3, y: 3, rx: 2 }], p('M9 3v18')],
  image: [['rect', { width: 18, height: 18, x: 3, y: 3, rx: 2, ry: 2 }], ['circle', { cx: 9, cy: 9, r: 2 }], p('m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21')],
  settings: [
    p('M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z'),
    ['circle', { cx: 12, cy: 12, r: 3 }],
  ],
};

/** Draws one of KIT_ICONS, or null for an unknown name. */
export function builtinIcon(name: string, className: string): SVGSVGElement | null {
  const shapes = KIT_ICONS[name];
  if (!shapes) return null;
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
  for (const [tag, attrs] of shapes) node.appendChild(svgEl(tag, attrs));
  return node;
}

function addClasses(node: Element, className: string): void {
  for (const c of className.split(/\s+/)) if (c) node.classList.add(c);
}

/**
 * Kit-styled icon (`<prefix>-ui-icon`): the project's registry first, then the kit's own.
 * An unknown name gives an empty, sized svg rather than throwing.
 */
export function kitIcon(name: string, extra?: string): SVGElement {
  const className = [`${P}-ui-icon`, extra].filter(Boolean).join(' ');
  const own = getKitConfig().icons?.(name, className);
  if (own) {
    addClasses(own, className);
    return own;
  }
  return builtinIcon(name, className) ?? svgEl('svg', { class: className, viewBox: '0 0 24 24', 'aria-hidden': 'true' });
}
