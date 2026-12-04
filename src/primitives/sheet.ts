import { el } from '../core/dom';
import { createModal } from '../behaviors/modal';
import { cx } from '../core/utils';
import { buildPanel, type DialogHandle, type DialogOptions } from './dialog';
import { P } from '../core/config';
import { useStyles } from '../core/registry';
import { dialogStyles } from './dialog.styles';
import { sheetStyles, sheetMobileStyles } from './sheet.styles';
import { motionTokenStyles } from '../motion/tokens.styles';
import { dialogMotionStyles } from '../motion/dialog.styles';
import { sheetMotionStyles } from '../motion/sheet.styles';
import { modalExit } from '../motion/exit';

export interface SheetOptions extends Omit<DialogOptions, 'size'> {
  side?: 'left' | 'right' | 'bottom' | 'top';
}

/** Modal panel sliding in from a screen edge. Same handle and behaviour as dialog(). */
export function sheet(options: SheetOptions): DialogHandle {
  useStyles(dialogStyles, sheetStyles, sheetMobileStyles, motionTokenStyles, dialogMotionStyles, sheetMotionStyles);
  const element = el('div', {
    className: cx(`${P}-ui-sheet`, `${P}-ui-sheet--${options.side ?? 'right'}`, options.className),
  });
  const exit = modalExit(element);
  const modal = createModal(element, exit.options(options));
  const { body, footer } = buildPanel(element, options, modal.close);
  return { ...modal, open: exit.open(modal.open), element, body, footer };
}
