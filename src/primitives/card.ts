import { el } from '../core/dom';
import { cx, type Child } from '../core/utils';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { cardStyles } from './card.styles';

interface PartOptions {
  className?: string;
}

// The class is built when the part is drawn, so the prefix set by configureKit applies
const part =
  <K extends 'div' | 'h3' | 'p'>(tag: K, name: string) =>
  (children: Child[] | string = [], options: PartOptions = {}): HTMLElementTagNameMap[K] => {
    useStyles(cardStyles);
    return el(tag, { className: cx(`${P}-ui-card__${name}`, options.className) }, typeof children === 'string' ? [children] : children);
  };

export const cardHeader = /* @__PURE__ */ part('div', 'header');
export const cardTitle = /* @__PURE__ */ part('h3', 'title');
export const cardDescription = /* @__PURE__ */ part('p', 'description');
export const cardContent = /* @__PURE__ */ part('div', 'content');
export const cardFooter = /* @__PURE__ */ part('div', 'footer');

export interface CardOptions {
  title?: string;
  description?: string;
  /** Extra nodes in the header row, right of the title (e.g. an action button). */
  headerAction?: Child;
  content?: Child[];
  footer?: Child[];
  className?: string;
}

/** Card with optional header/content/footer; or compose the parts yourself and pass them as content. */
export function card(options: CardOptions = {}): HTMLDivElement {
  useStyles(cardStyles);
  const hasHeader = options.title || options.description || options.headerAction;
  const header = hasHeader
    ? cardHeader([
        el('div', { className: `${P}-ui-card__heading` }, [
          options.title ? cardTitle(options.title) : null,
          options.description ? cardDescription(options.description) : null,
        ]),
        options.headerAction,
      ])
    : null;
  return el('div', { className: cx(`${P}-ui-card`, options.className) }, [
    header,
    options.content ? cardContent(options.content) : null,
    options.footer ? cardFooter(options.footer) : null,
  ]);
}
