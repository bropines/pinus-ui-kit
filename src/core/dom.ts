// Element builders. Text goes in as text nodes and properties, never as markup; inline styles go
// through the CSSOM (`element.style`), never through a `style` attribute, so strict CSP pages
// (`style-src` without 'unsafe-inline') render the same.

/** Anything el() accepts as a child. */
export type Child = string | Node | null | undefined | false;

type Props = Record<string, unknown> & {
  style?: Partial<CSSStyleDeclaration> | Record<string, string>;
  dataset?: Record<string, string | number | boolean>;
};

// No markup in: innerHTML, outerHTML and friends are refused
const isMarkupProp = (key: string) => /HTML$/.test(key);

function appendChildren(element: Element, children: readonly Child[]): void {
  for (const child of children) {
    if (child === null || child === undefined || child === false || child === '') continue;
    element.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
  }
}

/**
 * Creates an element. `props` are set as properties (className, textContent, type, disabled...),
 * `style` is merged into element.style, `dataset` into data-*, `onX` functions become listeners.
 */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  props: Props = {},
  children: readonly Child[] = []
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined) continue;
    if (isMarkupProp(key)) throw new Error(`pinus-ui-kit: el() does not take ${key}`);
    if (key === 'style' && typeof value === 'object' && value !== null) {
      Object.assign(element.style, value);
    } else if (key === 'dataset' && typeof value === 'object' && value !== null) {
      for (const [dataKey, dataValue] of Object.entries(value as Record<string, unknown>)) element.dataset[dataKey] = String(dataValue);
    } else if (key.startsWith('on') && typeof value === 'function') {
      element.addEventListener(key.slice(2).toLowerCase(), value as EventListener);
    } else {
      (element as unknown as Record<string, unknown>)[key] = value;
    }
  }
  appendChildren(element, children);
  return element;
}

export const SVG_NS = 'http://www.w3.org/2000/svg';

/** Creates an SVG element with attributes (createElementNS, no markup). */
export function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number | undefined> = {},
  children: readonly Child[] = []
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [name, value] of Object.entries(attrs)) {
    if (value === undefined) continue;
    if (name === 'style') throw new Error('pinus-ui-kit: svgEl() does not take a style attribute');
    node.setAttribute(name, String(value));
  }
  appendChildren(node, children);
  return node;
}

// Realm-safe checks. `instanceof HTMLElement` is false for an element from another realm: a Firefox
// userscript sandbox or content script holding page objects, or an iframe's document.
/** Whether `node` is an element (of any realm). */
export const isElement = (node: unknown): node is Element => !!node && (node as Node).nodeType === 1;

/** Whether `node` is an element with this tag name (lowercase, any realm): `isTag(node, 'input')`. */
export function isTag<K extends keyof HTMLElementTagNameMap>(node: unknown, tag: K): node is HTMLElementTagNameMap[K] {
  return isElement(node) && node.localName === tag;
}
