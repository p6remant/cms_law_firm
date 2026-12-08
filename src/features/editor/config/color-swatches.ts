/**
 * Surface colours offered by the Section background control and the Divider
 * stroke control.
 *
 * These mirror the `@theme` tokens in `src/index.css` (`--color-paper`,
 * `--color-surface`, `--color-dark`, `--color-accent`, …) so surfaces stay
 * on-brand with the supplied templates instead of drifting into arbitrary
 * hexes. A custom colour is still available through the colour input.
 *
 * Kept as one list so the picker and the Section preset mapping cannot drift.
 */
export const SURFACE_SWATCH_SOURCES = [
  { background: 'surface', hex: '#ffffff' },
  { background: 'paper', hex: '#f7f6f2' },
  { background: 'paper-alt', hex: '#efece6' },
  { background: 'line', hex: '#dcd9d1' },
  { background: 'dark', hex: '#20211f' },
  { background: 'ink', hex: '#191919' },
  { background: 'accent', hex: '#1b633e' },
  { background: 'accent-dark', hex: '#144d30' },
] as const;

/** Hex values only, for generic colour pickers (e.g. the Divider stroke). */
export const SURFACE_SWATCHES: readonly string[] = SURFACE_SWATCH_SOURCES.map(
  (source) => source.hex
);
