// Getting CSS into a root without tripping a page's Content Security Policy.
//
// A constructed CSSStyleSheet in adoptedStyleSheets is not subject to `style-src`, so it is the
// first choice. A `<style>` element is the fallback for engines without constructed sheets (and for
// Firefox userscript sandboxes, where adopting a sheet built in the sandbox can throw). In the light
// DOM the order is reversed when asked: a `<style>` first in <head> loses ties to the page's later
// sheets on purpose (call-site overrides win), and if CSP blocks it the adopted sheet takes over.

export type SheetMode = 'adopted' | 'style-first';

type AdoptingRoot = (Document | ShadowRoot) & { adoptedStyleSheets: CSSStyleSheet[] };

export interface SheetWriter {
  write(cssText: string): void;
  /** How the CSS currently gets in: 'adopted', 'style' or 'none' (nothing written yet). */
  readonly via: 'adopted' | 'style' | 'none';
}

// nodeType, not instanceof: a userscript sandbox or a test DOM may hand us another realm's Document
function isDocument(root: Document | ShadowRoot): root is Document {
  return root.nodeType === 9;
}

function ownerDocument(root: Document | ShadowRoot): Document {
  return isDocument(root) ? root : root.ownerDocument;
}

function makeSheet(root: Document | ShadowRoot): CSSStyleSheet | null {
  if (!Array.isArray((root as Partial<AdoptingRoot>).adoptedStyleSheets)) return null;
  // The page's own constructor first: a sheet from another realm cannot be adopted
  const Ctor = (ownerDocument(root).defaultView as (Window & { CSSStyleSheet?: typeof CSSStyleSheet }) | null)?.CSSStyleSheet;
  for (const C of [Ctor, typeof CSSStyleSheet === 'undefined' ? undefined : CSSStyleSheet]) {
    if (!C) continue;
    try {
      const sheet = new C();
      if (typeof sheet.replaceSync === 'function') return sheet;
    } catch {
      /* not constructible here */
    }
  }
  return null;
}

function adopt(root: Document | ShadowRoot, sheet: CSSStyleSheet, cssText: string): boolean {
  try {
    sheet.replaceSync(cssText);
    const r = root as AdoptingRoot;
    // First in the list: the project's own sheets come later and win ties of specificity (the kit's
    // `:host *` reset against a project rule), whatever order the two were added in
    if (!r.adoptedStyleSheets.includes(sheet)) r.adoptedStyleSheets = [sheet, ...r.adoptedStyleSheets];
    return true;
  } catch {
    return false;
  }
}

/** The element a `<style>` goes into: <head> for a document, the root itself for a shadow root. */
function styleParent(root: Document | ShadowRoot): ParentNode {
  return isDocument(root) ? (root.head ?? root.documentElement) : root;
}

/**
 * Writes one block of CSS into a root, again and again as it changes.
 * `id` names the fallback `<style>` element; `onStyleElement` sees it when it is created.
 */
export function sheetWriter(
  root: Document | ShadowRoot,
  id: string,
  mode: SheetMode = 'adopted',
  onStyleElement?: (style: HTMLStyleElement) => void
): SheetWriter {
  let sheet: CSSStyleSheet | null = null;
  let style: HTMLStyleElement | null = null;
  let via: SheetWriter['via'] = 'none';
  let styleBlocked = false;

  const writeStyle = (cssText: string): boolean => {
    const doc = ownerDocument(root);
    if (!style) {
      style = doc.createElement('style');
      style.id = id;
      onStyleElement?.(style);
    }
    if (style.textContent !== cssText) style.textContent = cssText;
    if (!style.isConnected) styleParent(root).prepend(style);
    return true;
  };

  const writeAdopted = (cssText: string): boolean => {
    if (!sheet) sheet = makeSheet(root);
    return !!sheet && adopt(root, sheet, cssText);
  };

  return {
    get via() {
      return via;
    },
    write(cssText: string) {
      if (mode === 'style-first' && !styleBlocked) {
        writeStyle(cssText);
        // CSP drops the rules of a blocked <style>: its sheet is missing or empty
        const s = (style as HTMLStyleElement | null)?.sheet;
        if (cssText.trim() && (!s || s.cssRules.length === 0) && writeAdopted(cssText)) {
          styleBlocked = true;
          (style as HTMLStyleElement | null)?.remove();
          via = 'adopted';
          return;
        }
        via = 'style';
        return;
      }
      if (writeAdopted(cssText)) {
        via = 'adopted';
        return;
      }
      writeStyle(cssText);
      via = 'style';
    },
  };
}
