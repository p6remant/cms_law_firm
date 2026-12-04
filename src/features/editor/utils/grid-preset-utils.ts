export type GridColumnCount = 1 | 2 | 3 | 4 | 5;

export const GRID_PRESET_DEFAULTS: Record<
  string,
  { columns: GridColumnCount; defaultRatios: readonly number[] }
> = {
  GridPresetOneColumn: { columns: 1, defaultRatios: [100] },
  GridPresetTwoColumns: { columns: 2, defaultRatios: [50, 50] },
  GridPresetThreeColumns: { columns: 3, defaultRatios: [33.3, 33.3, 33.4] },
  GridPresetTwoColumnsThirtySeventy: { columns: 2, defaultRatios: [30, 70] },
  GridPresetTwoColumnsFiftyFifty: { columns: 2, defaultRatios: [50, 50] },
  GridPresetTwoColumnsTwentyFiveSeventyFive: { columns: 2, defaultRatios: [25, 75] },
  GridPresetTwoColumnsSeventyFiveTwentyFive: { columns: 2, defaultRatios: [75, 25] },
  GridPresetThreeColumnsFiftyTwentyFiveTwentyFive: { columns: 3, defaultRatios: [50, 25, 25] },
  GridPresetThreeColumnsTwentyFiveFiftyTwentyFive: { columns: 3, defaultRatios: [25, 50, 25] },
  GridPresetThreeColumnsTwentyFiveTwentyFiveFifty: { columns: 3, defaultRatios: [25, 25, 50] },
  GridPresetFourColumns: { columns: 4, defaultRatios: [25, 25, 25, 25] },
  GridPresetFiveColumns: { columns: 5, defaultRatios: [20, 20, 20, 20, 20] },
};

function isPositiveRatioArray(value: unknown): value is readonly number[] {
  return (
    Array.isArray(value) &&
    value.every(
      (ratio: unknown) => typeof ratio === 'number' && Number.isFinite(ratio) && ratio > 0
    )
  );
}

export function normalizeColumnRatios(
  ratios: unknown,
  columns: GridColumnCount,
  defaultRatios: readonly number[]
): number[] {
  const source =
    isPositiveRatioArray(ratios) && ratios.length === columns
      ? ratios
      : defaultRatios.length === columns
        ? defaultRatios
        : Array.from({ length: columns }, () => 100 / columns);

  const total = source.reduce((sum, value) => sum + value, 0);
  if (total <= 0) {
    return Array.from({ length: columns }, () => 100 / columns);
  }

  return source.map((value) => (value / total) * 100);
}

export function formatDividerCenterLeft(
  cumulativeFraction: number,
  dividerIndex: number,
  columns: GridColumnCount,
  gap: number
): string {
  const totalGapPx = (columns - 1) * gap;
  const offsetPx = dividerIndex * gap + gap / 2;
  return `calc((100% - ${String(totalGapPx)}px) * ${String(cumulativeFraction)} + ${String(offsetPx)}px)`;
}
