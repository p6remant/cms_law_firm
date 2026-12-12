/**
 * Site-content stacking bands. Keep these below editor chrome (`z-[9999]` /
 * `z-[10000]`) so floating toolbars and dialogs always win.
 *
 * - `navbar` — sticky header chrome (existing Navbar preset).
 * - `floatingContact` — fixed quick-contact FAB stack; sits under the navbar
 *   so open menus are never covered.
 */
export const CONTENT_STACK = {
  floatingContact: 40,
  navbar: 50,
} as const;

export type ContentStackLayer = keyof typeof CONTENT_STACK;
