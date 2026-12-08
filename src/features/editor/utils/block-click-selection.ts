/**
 * Controls that should keep their own click behavior inside a media block
 * instead of being treated as a "click the block" activation. Presses on these
 * still reach Puck and the element's own handlers.
 */
export const BLOCK_CLICK_INTERACTIVE_SELECTOR = [
  'a[href]',
  'button',
  'input',
  'textarea',
  'select',
  'label',
  'summary',
  '[role="button"]',
  '[role="link"]',
  '[contenteditable="true"]',
  '[data-block-click-ignore]',
].join(', ');

/**
 * Inline text editors own their own pointer behaviour (caret placement,
 * selection), so a press inside one must never re-activate the block.
 */
export const INLINE_EDITABLE_SELECTOR = [
  '[contenteditable="true"]',
  '[contenteditable="plaintext-only"]',
  '[contenteditable=""]',
].join(', ');

/**
 * Returns true when a click landed on the block's own surface (frame, padding,
 * placeholder) rather than on one of its controls. Media blocks use this to keep
 * the block selected and its toolbar open when the surface is clicked again,
 * instead of letting Puck's click handler toggle the selection off.
 */
export function isBlockSurfaceClick(target: unknown): boolean {
  if (!target || typeof target !== 'object') {
    return true;
  }

  const candidate = target as { closest?: (selector: string) => unknown };
  if (typeof candidate.closest !== 'function') {
    return true;
  }

  return candidate.closest(BLOCK_CLICK_INTERACTIVE_SELECTOR) === null;
}

type BlockClickActivationOptions = {
  /**
   * Blocks whose whole surface is a control (Button, Submit button) still want
   * a press on that control to select the block and open its toolbar, instead
   * of letting the click navigate or submit the surrounding form.
   */
  activateOnInteractive?: boolean;
};

/**
 * Decides whether a click inside a block should select it. Surface clicks always
 * do; clicks on inner controls only do when the block opts in, and presses in an
 * inline text editor always pass through so the caret lands where it was placed.
 */
export function shouldActivateBlockOnClick(
  target: unknown,
  options: BlockClickActivationOptions = {}
): boolean {
  if (target && typeof target === 'object') {
    const candidate = target as { closest?: (selector: string) => unknown };
    if (typeof candidate.closest === 'function') {
      if (candidate.closest(INLINE_EDITABLE_SELECTOR) !== null) {
        return false;
      }
    }
  }

  if (isBlockSurfaceClick(target)) {
    return true;
  }

  return options.activateOnInteractive === true;
}
