import type { CSSProperties } from 'react';
import {
  MAX_SURFACE_BORDER_WIDTH_PX,
  MAX_SURFACE_RADIUS_PX,
  SURFACE_SHADOWS,
  normalizeSurfaceBorderStyle,
} from './style-utils.ts';
import {
  clampFontSizePx,
  clampFontWeight,
  clampLetterSpacingPx,
  clampLineHeight,
} from './inline-text-utils.ts';
import type { FormFieldType, FormSelectOption } from '../types.ts';

/**
 * Shared visual defaults for the form primitives.
 *
 * Values reference the semantic theme tokens with hard fallbacks, so a form
 * dropped into a template page inherits the site's ink/line/accent palette while
 * still rendering correctly if the tokens are unavailable inside an iframe.
 */
export const FORM_FIELD_DEFAULTS = {
  labelFontFamily: '',
  labelFontSizePx: 14,
  labelFontWeight: 500 as const,
  labelColor: 'var(--color-ink, #18181b)',
  labelLetterSpacingPx: 0,
  labelLineHeight: 1.4,
  fieldFontFamily: '',
  fieldFontSizePx: 14,
  fieldFontWeight: 400 as const,
  fieldColor: 'var(--color-ink, #18181b)',
  fieldLetterSpacingPx: 0,
  fieldLineHeight: 1.5,
  placeholderColor: 'var(--color-muted, #71717a)',
  descriptionColor: 'var(--color-muted, #71717a)',
  descriptionFontSizePx: 12,
  surfaceColor: 'var(--color-surface, #ffffff)',
  surfaceBorderWidth: 1,
  surfaceBorderStyle: 'solid' as const,
  // 50% ink on the surface clears the 3:1 non-text contrast threshold instead
  // of the very light section divider colour.
  surfaceBorderColor:
    'color-mix(in srgb, var(--color-ink, #18181b) 50%, var(--color-surface, #ffffff))',
  surfaceRadius: 8,
  surfaceShadow: 'none' as const,
  focusRingWidth: 2,
  focusRingColor: 'color-mix(in srgb, var(--color-accent, #1b633e) 24%, transparent)',
  focusRingOffset: 0,
} as const;

/** Style props a new Label block starts with. */
export const FORM_LABEL_STYLE_DEFAULTS = {
  labelFontFamily: FORM_FIELD_DEFAULTS.labelFontFamily,
  labelFontSizePx: FORM_FIELD_DEFAULTS.labelFontSizePx,
  labelFontWeight: FORM_FIELD_DEFAULTS.labelFontWeight,
  labelColor: FORM_FIELD_DEFAULTS.labelColor,
  labelLetterSpacingPx: FORM_FIELD_DEFAULTS.labelLetterSpacingPx,
  labelLineHeight: FORM_FIELD_DEFAULTS.labelLineHeight,
  descriptionColor: FORM_FIELD_DEFAULTS.descriptionColor,
  descriptionFontSizePx: FORM_FIELD_DEFAULTS.descriptionFontSizePx,
};

/** Style props a new Input, Select or Textarea block starts with. */
export const FORM_FIELD_STYLE_DEFAULTS = {
  ...FORM_LABEL_STYLE_DEFAULTS,
  fieldFontFamily: FORM_FIELD_DEFAULTS.fieldFontFamily,
  fieldFontSizePx: FORM_FIELD_DEFAULTS.fieldFontSizePx,
  fieldFontWeight: FORM_FIELD_DEFAULTS.fieldFontWeight,
  fieldColor: FORM_FIELD_DEFAULTS.fieldColor,
  fieldLetterSpacingPx: FORM_FIELD_DEFAULTS.fieldLetterSpacingPx,
  fieldLineHeight: FORM_FIELD_DEFAULTS.fieldLineHeight,
  placeholderColor: FORM_FIELD_DEFAULTS.placeholderColor,
  surfaceColor: FORM_FIELD_DEFAULTS.surfaceColor,
  surfaceBorderWidth: FORM_FIELD_DEFAULTS.surfaceBorderWidth,
  surfaceBorderStyle: FORM_FIELD_DEFAULTS.surfaceBorderStyle,
  surfaceBorderColor: FORM_FIELD_DEFAULTS.surfaceBorderColor,
  surfaceRadius: FORM_FIELD_DEFAULTS.surfaceRadius,
  surfaceShadow: FORM_FIELD_DEFAULTS.surfaceShadow,
  focusRingWidth: FORM_FIELD_DEFAULTS.focusRingWidth,
  focusRingColor: FORM_FIELD_DEFAULTS.focusRingColor,
  focusRingOffset: FORM_FIELD_DEFAULTS.focusRingOffset,
};

export const MAX_FORM_RING_WIDTH_PX = 6;
export const MAX_FORM_RING_OFFSET_PX = 8;

export const MAX_FORM_GAP_PX = 64;
export const DEFAULT_FORM_GAP_PX = 16;

/** Clamps the Form field gap to a usable range, defaulting to 16px. */
export function resolveFormGap(value: unknown): number {
  const numeric = toNumber(value);
  if (numeric === undefined) return DEFAULT_FORM_GAP_PX;
  return Math.min(MAX_FORM_GAP_PX, Math.max(0, Math.round(numeric)));
}

export const FORM_FIELD_TYPE_OPTIONS: { label: string; value: FormFieldType }[] = [
  { label: 'Text', value: 'text' },
  { label: 'Email', value: 'email' },
  { label: 'Password', value: 'password' },
  { label: 'Number', value: 'number' },
  { label: 'Telephone', value: 'tel' },
  { label: 'URL', value: 'url' },
];

export const FORM_LABEL_SIZE_OPTIONS = [
  { label: 'Small', value: 'small' },
  { label: 'Medium', value: 'medium' },
  { label: 'Large', value: 'large' },
  { label: 'Custom', value: 'custom' },
] as const;

export const FORM_BORDER_PRESET_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Hairline', value: 'hairline' },
  { label: 'Strong', value: 'strong' },
  { label: 'Custom', value: 'custom' },
] as const;

export const FORM_RADIUS_PRESET_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Small', value: 'small' },
  { label: 'Medium', value: 'medium' },
  { label: 'Large', value: 'large' },
  { label: 'Pill', value: 'pill' },
  { label: 'Custom', value: 'custom' },
] as const;

export const FORM_RING_PRESET_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Subtle', value: 'subtle' },
  { label: 'Strong', value: 'strong' },
  { label: 'Custom', value: 'custom' },
] as const;

export type FormLabelSizePreset = (typeof FORM_LABEL_SIZE_OPTIONS)[number]['value'];
export type FormBorderPreset = (typeof FORM_BORDER_PRESET_OPTIONS)[number]['value'];
export type FormRadiusPreset = (typeof FORM_RADIUS_PRESET_OPTIONS)[number]['value'];
export type FormRingPreset = (typeof FORM_RING_PRESET_OPTIONS)[number]['value'];

type StyleInput = Record<string, unknown>;

function toNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function readText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function readTextOr(value: unknown, fallback: string): string {
  return readText(value) || fallback;
}

function clampBorderWidth(value: unknown, fallback: number): number {
  const numeric = toNumber(value) ?? fallback;
  return Math.min(MAX_SURFACE_BORDER_WIDTH_PX, Math.max(0, Math.round(numeric)));
}

function clampRadius(value: unknown, fallback: number): number {
  const numeric = toNumber(value) ?? fallback;
  return Math.min(MAX_SURFACE_RADIUS_PX, Math.max(0, Math.round(numeric)));
}

function clampRingWidth(value: unknown, fallback: number): number {
  const numeric = toNumber(value) ?? fallback;
  return Math.min(MAX_FORM_RING_WIDTH_PX, Math.max(0, Math.round(numeric)));
}

function clampRingOffset(value: unknown, fallback: number): number {
  const numeric = toNumber(value) ?? fallback;
  return Math.min(MAX_FORM_RING_OFFSET_PX, Math.max(0, Math.round(numeric)));
}

function resolveTextStyle(options: {
  family: unknown;
  size: unknown;
  weight: unknown;
  color: unknown;
  letterSpacing: unknown;
  lineHeight: unknown;
  fallbackSize: number;
  fallbackWeight: number;
  fallbackColor: string;
  fallbackLineHeight: number;
}): CSSProperties {
  const style: CSSProperties = {};
  const family = readText(options.family);
  if (family) style.fontFamily = family;

  style.fontSize = `${String(clampFontSizePx(toNumber(options.size) ?? options.fallbackSize))}px`;
  style.fontWeight = clampFontWeight(toNumber(options.weight)) ?? options.fallbackWeight;
  style.color = readTextOr(options.color, options.fallbackColor);
  style.lineHeight = clampLineHeight(toNumber(options.lineHeight)) ?? options.fallbackLineHeight;

  const letterSpacing = clampLetterSpacingPx(toNumber(options.letterSpacing));
  if (letterSpacing !== undefined && letterSpacing !== 0) {
    style.letterSpacing = `${String(letterSpacing)}px`;
  }

  return style;
}

export function resolveFormLabelStyle(input: StyleInput): CSSProperties {
  return resolveTextStyle({
    family: input.labelFontFamily,
    size: input.labelFontSizePx,
    weight: input.labelFontWeight,
    color: input.labelColor,
    letterSpacing: input.labelLetterSpacingPx,
    lineHeight: input.labelLineHeight,
    fallbackSize: FORM_FIELD_DEFAULTS.labelFontSizePx,
    fallbackWeight: FORM_FIELD_DEFAULTS.labelFontWeight,
    fallbackColor: FORM_FIELD_DEFAULTS.labelColor,
    fallbackLineHeight: FORM_FIELD_DEFAULTS.labelLineHeight,
  });
}

export function resolveFormFieldTextStyle(input: StyleInput): CSSProperties {
  return resolveTextStyle({
    family: input.fieldFontFamily,
    size: input.fieldFontSizePx,
    weight: input.fieldFontWeight,
    color: input.fieldColor,
    letterSpacing: input.fieldLetterSpacingPx,
    lineHeight: input.fieldLineHeight,
    fallbackSize: FORM_FIELD_DEFAULTS.fieldFontSizePx,
    fallbackWeight: FORM_FIELD_DEFAULTS.fieldFontWeight,
    fallbackColor: FORM_FIELD_DEFAULTS.fieldColor,
    fallbackLineHeight: FORM_FIELD_DEFAULTS.fieldLineHeight,
  });
}

export function resolveFormDescriptionStyle(input: StyleInput): CSSProperties {
  return {
    fontSize: `${String(
      clampFontSizePx(
        toNumber(input.descriptionFontSizePx) ?? FORM_FIELD_DEFAULTS.descriptionFontSizePx
      )
    )}px`,
    color: readTextOr(input.descriptionColor, FORM_FIELD_DEFAULTS.descriptionColor),
    lineHeight: 1.4,
  };
}

export type FormControlKind = 'input' | 'select' | 'textarea';

export type FormControlStyle = {
  className: string;
  style: CSSProperties;
};

/**
 * Turns the control style props into CSS variables consumed by
 * `styles/form-controls.css`. Inline styles cannot target `::placeholder` or
 * `:focus-visible`, so the stylesheet owns those states.
 */
export function resolveFormControlStyle(
  input: StyleInput,
  kind: FormControlKind
): FormControlStyle {
  const foreground = resolveFormFieldTextStyle(input);
  const borderWidth = clampBorderWidth(
    input.surfaceBorderWidth,
    FORM_FIELD_DEFAULTS.surfaceBorderWidth
  );
  const radius = clampRadius(input.surfaceRadius, FORM_FIELD_DEFAULTS.surfaceRadius);
  const ringWidth = clampRingWidth(input.focusRingWidth, FORM_FIELD_DEFAULTS.focusRingWidth);
  const ringOffset = clampRingOffset(input.focusRingOffset, FORM_FIELD_DEFAULTS.focusRingOffset);
  const shadowToken = readTextOr(input.surfaceShadow, FORM_FIELD_DEFAULTS.surfaceShadow);
  const backgroundColor =
    input.surfaceColor === undefined
      ? FORM_FIELD_DEFAULTS.surfaceColor
      : readText(input.surfaceColor);

  const vars: Record<string, string> = {
    '--cms-field-bg': backgroundColor,
    '--cms-field-text': String(foreground.color ?? FORM_FIELD_DEFAULTS.fieldColor),
    '--cms-field-border-width': `${String(borderWidth)}px`,
    '--cms-field-border-style': normalizeSurfaceBorderStyle(input.surfaceBorderStyle),
    '--cms-field-border-color': readTextOr(
      input.surfaceBorderColor,
      FORM_FIELD_DEFAULTS.surfaceBorderColor
    ),
    '--cms-field-radius': `${String(radius)}px`,
    '--cms-field-shadow': SURFACE_SHADOWS[shadowToken] ?? 'none',
    '--cms-field-font-size':
      typeof foreground.fontSize === 'string'
        ? foreground.fontSize
        : `${String(FORM_FIELD_DEFAULTS.fieldFontSizePx)}px`,
    '--cms-field-font-weight': String(foreground.fontWeight ?? FORM_FIELD_DEFAULTS.fieldFontWeight),
    '--cms-field-line-height': String(foreground.lineHeight ?? FORM_FIELD_DEFAULTS.fieldLineHeight),
    '--cms-field-placeholder': readTextOr(
      input.placeholderColor,
      FORM_FIELD_DEFAULTS.placeholderColor
    ),
    '--cms-field-ring-width': `${String(ringWidth)}px`,
    '--cms-field-ring-offset': `${String(ringOffset)}px`,
    '--cms-field-ring-color': readTextOr(input.focusRingColor, FORM_FIELD_DEFAULTS.focusRingColor),
  };

  if (typeof foreground.fontFamily === 'string' && foreground.fontFamily) {
    vars['--cms-field-font-family'] = foreground.fontFamily;
  }
  if (typeof foreground.letterSpacing === 'string') {
    vars['--cms-field-letter-spacing'] = foreground.letterSpacing;
  }

  return {
    className: `cms-form-control cms-form-control--${kind}`,
    style: vars,
  };
}

const LEGACY_LABEL_KEYS: Record<string, string> = {
  fontFamily: 'labelFontFamily',
  fontSizePx: 'labelFontSizePx',
  fontWeight: 'labelFontWeight',
  textColor: 'labelColor',
  letterSpacingPx: 'labelLetterSpacingPx',
  lineHeight: 'labelLineHeight',
};

const LEGACY_FIELD_KEYS: Record<string, string> = {
  fontFamily: 'fieldFontFamily',
  fontSizePx: 'fieldFontSizePx',
  fontWeight: 'fieldFontWeight',
  textColor: 'fieldColor',
  letterSpacingPx: 'fieldLetterSpacingPx',
  lineHeight: 'fieldLineHeight',
};

/**
 * Fills the style keys a saved block predates so the inspector shows the same
 * values the renderer already applies. Explicit values (including 0 and empty
 * strings) always win.
 */
export function resolveMissingFormStylePatch(
  input: StyleInput,
  defaults: Record<string, unknown>
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(defaults)) {
    if (input[key] === undefined) {
      patch[key] = value;
    }
  }
  return patch;
}

/**
 * Copies the old single typography group into both the label and control groups
 * so pages saved before the split keep their appearance. New values win.
 */
export function resolveLegacyFormStylePatch(
  input: StyleInput,
  options: { includeField?: boolean } = {}
): Record<string, unknown> {
  const patch: Record<string, unknown> = {};

  for (const [legacyKey, labelKey] of Object.entries(LEGACY_LABEL_KEYS)) {
    const value = input[legacyKey];
    if (value === undefined) continue;

    if (input[labelKey] === undefined) {
      patch[labelKey] = value;
    }

    if (options.includeField !== false) {
      const fieldKey = LEGACY_FIELD_KEYS[legacyKey];
      if (fieldKey && input[fieldKey] === undefined) {
        patch[fieldKey] = value;
      }
    }
  }

  return patch;
}

export function parseFormOptions(value: unknown): { label: string; value: string }[] {
  if (typeof value !== 'string') return [];

  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separatorIndex = line.indexOf('|');
      if (separatorIndex === -1) {
        return { label: line, value: line };
      }
      const label = line.slice(0, separatorIndex).trim();
      const value = line.slice(separatorIndex + 1).trim();
      return { label, value: value || label };
    });
}

/**
 * Normalizes both the repeater array and the legacy `one per line` string into
 * the option list the Select block renders. Blank values fall back to the label.
 */
export function resolveFormSelectOptions(value: unknown): FormSelectOption[] {
  if (typeof value === 'string') {
    return parseFormOptions(value).map((option) => ({
      label: option.label,
      value: option.value || option.label,
    }));
  }

  if (!Array.isArray(value)) return [];

  const options: FormSelectOption[] = [];
  for (const item of value) {
    if (typeof item !== 'object' || item === null) continue;

    const record = item as { label?: unknown; value?: unknown };
    const rawLabel = readText(record.label);
    const rawValue = readText(record.value);
    const label = rawLabel || rawValue;
    if (!label) continue;

    options.push({ label, value: rawValue || label });
  }

  return options;
}

export function resolveFormLabelSizePreset(value: unknown): FormLabelSizePreset {
  const size = toNumber(value) ?? FORM_FIELD_DEFAULTS.labelFontSizePx;
  if (size === 12) return 'small';
  if (size === 14) return 'medium';
  if (size === 18) return 'large';
  return 'custom';
}

export function resolveFormBorderPreset(input: StyleInput): FormBorderPreset {
  const width = clampBorderWidth(input.surfaceBorderWidth, FORM_FIELD_DEFAULTS.surfaceBorderWidth);
  if (width === 0) return 'none';
  const style = normalizeSurfaceBorderStyle(input.surfaceBorderStyle);
  if (width === 1 && style === 'solid') return 'hairline';
  if (width === 2 && style === 'solid') return 'strong';
  return 'custom';
}

export function resolveFormRadiusPreset(input: StyleInput): FormRadiusPreset {
  const radius = clampRadius(input.surfaceRadius, FORM_FIELD_DEFAULTS.surfaceRadius);
  if (radius === 0) return 'none';
  if (radius === 6) return 'small';
  if (radius === 8) return 'medium';
  if (radius === 16) return 'large';
  if (radius >= 24) return 'pill';
  return 'custom';
}

export function resolveFormRingPreset(input: StyleInput): FormRingPreset {
  const width = clampRingWidth(input.focusRingWidth, FORM_FIELD_DEFAULTS.focusRingWidth);
  if (width === 0) return 'none';
  if (width === 2) return 'subtle';
  if (width === 3) return 'strong';
  return 'custom';
}

export function formLabelSizePresetPatch(preset: FormLabelSizePreset): Record<string, unknown> {
  if (preset === 'small') return { labelFontSizePx: 12 };
  if (preset === 'medium') return { labelFontSizePx: 14 };
  if (preset === 'large') return { labelFontSizePx: 18 };
  return {};
}

export function formBorderPresetPatch(preset: FormBorderPreset): Record<string, unknown> {
  if (preset === 'none') return { surfaceBorderWidth: 0 };
  if (preset === 'hairline') {
    return { surfaceBorderWidth: 1, surfaceBorderStyle: 'solid' };
  }
  if (preset === 'strong') {
    return { surfaceBorderWidth: 2, surfaceBorderStyle: 'solid' };
  }
  return {};
}

export function formRadiusPresetPatch(preset: FormRadiusPreset): Record<string, unknown> {
  if (preset === 'none') return { surfaceRadius: 0 };
  if (preset === 'small') return { surfaceRadius: 6 };
  if (preset === 'medium') return { surfaceRadius: 8 };
  if (preset === 'large') return { surfaceRadius: 16 };
  if (preset === 'pill') return { surfaceRadius: 24 };
  return {};
}

export function formRingPresetPatch(preset: FormRingPreset): Record<string, unknown> {
  if (preset === 'none') return { focusRingWidth: 0 };
  if (preset === 'subtle') return { focusRingWidth: 2 };
  if (preset === 'strong') return { focusRingWidth: 3 };
  return {};
}
