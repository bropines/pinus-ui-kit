// Importing the kit must do nothing: no element, no listener, no global. Projects bundle it and
// rely on tree-shaking, and a userscript that imports it on every page must not leave a trace.
import { describe, expect, it, vi } from 'vitest';

describe('import has no side effects', () => {
  it('touches neither the DOM nor window', async () => {
    const create = vi.spyOn(document, 'createElement');
    const listen = vi.spyOn(document, 'addEventListener');
    const winListen = vi.spyOn(window, 'addEventListener');
    const before = new Set(Object.keys(window));
    const kit = await import('../src/index');
    expect(typeof kit.button).toBe('function');
    expect(create).not.toHaveBeenCalled();
    expect(listen).not.toHaveBeenCalled();
    expect(winListen).not.toHaveBeenCalled();
    expect(Object.keys(window).filter((k) => !before.has(k))).toEqual([]);
    expect(document.querySelector('[id$="-root"]')).toBeNull();
  });
});
