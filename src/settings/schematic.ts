// Small pictures as data (the Lens pattern): a list of shapes on a grid, drawn with createElementNS.
// A shape's tone becomes a class and the theme gives the class its colour, so one picture works in
// every theme and can be checked without a page.

import { P } from '../core/config';
import { svgEl } from '../core/dom';
import { useStyles } from '../core/registry';
import { schematicStyles } from './settings.styles';

/**
 * How a shape is painted.
 *   'dim'    an outline in the muted colour (the frame, a bubble)
 *   'ink'    an outline in the text colour (what the choice moves)
 *   'solid'  filled with the text colour (the main thing)
 *   'soft'   filled with a quiet accent tint (an area that is covered)
 *   'accent' filled with the primary colour
 */
export type Tone = 'dim' | 'ink' | 'solid' | 'soft' | 'accent';

export type Shape =
  | { kind: 'rect'; x: number; y: number; w: number; h: number; r?: number; tone: Tone }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; tone: Tone }
  | { kind: 'ellipse'; cx: number; cy: number; rx: number; ry: number; tone: Tone }
  | { kind: 'polygon'; points: ReadonlyArray<readonly [number, number]>; tone: Tone }
  | { kind: 'text'; x: number; y: number; text: string; tone: Tone };

export interface SchematicOptions {
  /** Grid width (default 60). */
  width?: number;
  /** Grid height (default 40). */
  height?: number;
  /** Accessible name; without one the picture is hidden from assistive tech. */
  label?: string;
  /** Class for a tone (default `<prefix>-ui-schem__<tone>`), to use the project's own colours. */
  toneClass?: (tone: Tone) => string;
}

function shapeNode(shape: Shape, cls: string): SVGElement {
  switch (shape.kind) {
    case 'rect':
      return svgEl('rect', { x: shape.x, y: shape.y, width: shape.w, height: shape.h, rx: shape.r ?? 1.5, class: cls });
    case 'line':
      return svgEl('line', { x1: shape.x1, y1: shape.y1, x2: shape.x2, y2: shape.y2, class: cls });
    case 'ellipse':
      return svgEl('ellipse', { cx: shape.cx, cy: shape.cy, rx: shape.rx, ry: shape.ry, class: cls });
    case 'polygon':
      return svgEl('polygon', { points: shape.points.map(([x, y]) => `${x},${y}`).join(' '), class: cls });
    case 'text':
      return svgEl('text', { x: shape.x, y: shape.y, class: cls, 'text-anchor': 'middle', 'dominant-baseline': 'central' }, [shape.text]);
  }
}

/** Draws shapes as an `<svg>` that fills its box (a tile sample, for instance). */
export function schematic(shapes: readonly Shape[], options: SchematicOptions = {}): SVGSVGElement {
  useStyles(schematicStyles);
  const w = options.width ?? 60;
  const h = options.height ?? 40;
  const node = svgEl('svg', { class: `${P}-ui-schem`, viewBox: `0 0 ${w} ${h}`, preserveAspectRatio: 'xMidYMid meet' });
  if (options.label) {
    node.setAttribute('role', 'img');
    node.setAttribute('aria-label', options.label);
  } else {
    node.setAttribute('aria-hidden', 'true');
  }
  const toneClass = options.toneClass ?? ((tone: Tone) => `${P}-ui-schem__${tone}`);
  for (const shape of shapes) node.appendChild(shapeNode(shape, toneClass(shape.tone)));
  return node;
}
