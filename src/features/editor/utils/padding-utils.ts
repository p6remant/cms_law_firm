import type { PaddingBoxMode, PaddingBoxValue } from '@/features/editor/types';

/**
 * Clamps a padding entry to the 0–256px range used by the block layout system.
 */
export function clampPaddingPx(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(256, Math.round(value));
}

/**
 * Normalizes a partial padding box into a complete value, defaulting to the
 * uniform mode and zero on every side.
 */
export function normalizePaddingBox(value?: Partial<PaddingBoxValue> | null): PaddingBoxValue {
  const mode: PaddingBoxMode =
    value?.mode === 'axis' || value?.mode === 'sides' || value?.mode === 'all' ? value.mode : 'all';

  return {
    mode,
    top: clampPaddingPx(value?.top ?? 0),
    right: clampPaddingPx(value?.right ?? 0),
    bottom: clampPaddingPx(value?.bottom ?? 0),
    left: clampPaddingPx(value?.left ?? 0),
  };
}
