// CSS is written as TypeScript objects (camelCase properties) and as strings with the prefix
// placeholder `__P__`: `.__P__-ui-btn`, `var(--__P__-primary)`. renderCss() swaps in the project's
// prefix when the sheet is built, so one source serves every project.

export type CSSProperties = Record<string, string | number>;
export type CSSRules = Record<string, CSSProperties | Record<string, CSSProperties | Record<string, string | number>>>;

/** The placeholder every style source uses for the prefix. */
export const PREFIX_PLACEHOLDER = '__P__';

// Custom properties keep their case (the `__P__` placeholder is uppercase)
const kebab = (prop: string) => (prop.startsWith('--') ? prop : prop.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`));

function block(selector: string, props: CSSProperties, indent: string): string {
  let out = `${indent}${selector} {\n`;
  for (const [prop, value] of Object.entries(props)) out += `${indent}  ${kebab(prop)}: ${value};\n`;
  return `${out}${indent}}\n`;
}

/**
 * Converts a structured object of CSS rules into a CSS string.
 * Supports camelCase property names, pseudo-classes, @keyframes, @media, @supports and @container blocks.
 */
export function css(rules: CSSRules): string {
  let out = '';
  for (const [selector, properties] of Object.entries(rules)) {
    if (selector.startsWith('@media') || selector.startsWith('@supports') || selector.startsWith('@keyframes') || selector.startsWith('@container')) {
      out += `${selector} {\n`;
      for (const [sub, subProps] of Object.entries(properties as Record<string, CSSProperties>)) out += block(sub, subProps, '  ');
      out += `}\n`;
    } else {
      out += block(selector, properties as CSSProperties, '');
    }
  }
  return out;
}

/** Puts the prefix in place of `__P__`. */
export function renderCss(template: string, prefix: string): string {
  return template.split(PREFIX_PLACEHOLDER).join(prefix);
}
