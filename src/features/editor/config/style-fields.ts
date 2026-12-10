import type { NumberField, SelectField, TextField } from '@puckeditor/core';
import { FONT_FAMILY_OPTIONS } from './field-options.ts';
import {
  FONT_WEIGHT_VALUES,
  MAX_LETTER_SPACING_PX,
  MAX_LINE_HEIGHT,
  MAX_SURFACE_BORDER_WIDTH_PX,
  MAX_SURFACE_RADIUS_PX,
  MIN_LETTER_SPACING_PX,
  MIN_LINE_HEIGHT,
  SURFACE_BORDER_STYLES,
} from '../utils/style-utils.ts';

/**
 * Shared Style-panel controls.
 *
 * Every block that has text or a frame reuses these definitions so the wording,
 * ranges and defaults stay identical across the editor. The matching resolvers
 * live in `utils/style-utils.ts`.
 */

export const FONT_WEIGHT_OPTIONS = FONT_WEIGHT_VALUES.map((value) => ({
  label: String(value),
  value,
}));

export const SURFACE_BORDER_STYLE_OPTIONS = SURFACE_BORDER_STYLES.map((value) => ({
  label: value.charAt(0).toUpperCase() + value.slice(1),
  value,
}));

export const SURFACE_SHADOW_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Small', value: 'sm' },
  { label: 'Medium', value: 'md' },
  { label: 'Large', value: 'lg' },
  { label: 'Extra large', value: 'xl' },
];

export const fontFamilyField: SelectField = {
  type: 'select',
  label: 'Font family',
  options: FONT_FAMILY_OPTIONS,
};

export const fontSizePxField: NumberField = {
  type: 'number',
  label: 'Font size (px)',
  min: 8,
  max: 200,
  step: 1,
};

export const fontWeightField: SelectField = {
  type: 'select',
  label: 'Font weight',
  options: FONT_WEIGHT_OPTIONS,
};

export const textColorField: TextField = {
  type: 'text',
  label: 'Text colour',
  placeholder: 'Blank = theme, e.g. #111827',
};

export const letterSpacingField: NumberField = {
  type: 'number',
  label: 'Letter spacing (px)',
  min: MIN_LETTER_SPACING_PX,
  max: MAX_LETTER_SPACING_PX,
  step: 0.5,
};

export const lineHeightField: NumberField = {
  type: 'number',
  label: 'Line height',
  min: MIN_LINE_HEIGHT,
  max: MAX_LINE_HEIGHT,
  step: 0.1,
};

export const surfaceColorField: TextField = {
  type: 'text',
  label: 'Background colour',
  placeholder: 'Blank = transparent, e.g. #ffffff',
};

export const surfaceBorderWidthField: NumberField = {
  type: 'number',
  label: 'Border width (px)',
  min: 0,
  max: MAX_SURFACE_BORDER_WIDTH_PX,
  step: 1,
};

export const surfaceBorderStyleField: SelectField = {
  type: 'select',
  label: 'Border style',
  options: SURFACE_BORDER_STYLE_OPTIONS,
};

export const surfaceBorderColorField: TextField = {
  type: 'text',
  label: 'Border colour',
  placeholder: 'Blank = current text colour',
};

export const surfaceRadiusField: NumberField = {
  type: 'number',
  label: 'Corner radius (px)',
  min: 0,
  max: MAX_SURFACE_RADIUS_PX,
  step: 1,
};

export const surfaceShadowField: SelectField = {
  type: 'select',
  label: 'Shadow',
  options: SURFACE_SHADOW_OPTIONS,
};

/** The six shared typography fields, ready to spread into a block's `fields`. */
export const typographyStyleFields = {
  fontFamily: fontFamilyField,
  fontSizePx: fontSizePxField,
  fontWeight: fontWeightField,
  textColor: textColorField,
  letterSpacingPx: letterSpacingField,
  lineHeight: lineHeightField,
};

/** The shared frame fields (background, border, radius, shadow). */
export const surfaceStyleFields = {
  surfaceColor: surfaceColorField,
  surfaceBorderWidth: surfaceBorderWidthField,
  surfaceBorderStyle: surfaceBorderStyleField,
  surfaceBorderColor: surfaceBorderColorField,
  surfaceRadius: surfaceRadiusField,
  surfaceShadow: surfaceShadowField,
};

/**
 * Form fields use two type scales: one for the label and one for the control
 * text. The keys are separate so changing the label never changes the input
 * value's typography.
 */
export const formLabelStyleFields = {
  labelFontFamily: {
    type: 'select' as const,
    label: 'Label font family',
    options: FONT_FAMILY_OPTIONS,
  } satisfies SelectField,
  labelFontSizePx: {
    type: 'number' as const,
    label: 'Label font size (px)',
    min: 8,
    max: 200,
    step: 1,
  } satisfies NumberField,
  labelFontWeight: {
    type: 'select' as const,
    label: 'Label font weight',
    options: FONT_WEIGHT_OPTIONS,
  } satisfies SelectField,
  labelColor: {
    type: 'text' as const,
    label: 'Label colour',
    placeholder: 'Blank = theme ink, e.g. #111827',
  } satisfies TextField,
  labelLetterSpacingPx: {
    type: 'number' as const,
    label: 'Label letter spacing (px)',
    min: MIN_LETTER_SPACING_PX,
    max: MAX_LETTER_SPACING_PX,
    step: 0.5,
  } satisfies NumberField,
  labelLineHeight: {
    type: 'number' as const,
    label: 'Label line height',
    min: MIN_LINE_HEIGHT,
    max: MAX_LINE_HEIGHT,
    step: 0.1,
  } satisfies NumberField,
};

export const formFieldTextStyleFields = {
  fieldFontFamily: {
    type: 'select' as const,
    label: 'Field font family',
    options: FONT_FAMILY_OPTIONS,
  } satisfies SelectField,
  fieldFontSizePx: {
    type: 'number' as const,
    label: 'Field font size (px)',
    min: 8,
    max: 200,
    step: 1,
  } satisfies NumberField,
  fieldFontWeight: {
    type: 'select' as const,
    label: 'Field font weight',
    options: FONT_WEIGHT_OPTIONS,
  } satisfies SelectField,
  fieldColor: {
    type: 'text' as const,
    label: 'Field text colour',
    placeholder: 'Blank = theme ink, e.g. #111827',
  } satisfies TextField,
  fieldLetterSpacingPx: {
    type: 'number' as const,
    label: 'Field letter spacing (px)',
    min: MIN_LETTER_SPACING_PX,
    max: MAX_LETTER_SPACING_PX,
    step: 0.5,
  } satisfies NumberField,
  fieldLineHeight: {
    type: 'number' as const,
    label: 'Field line height',
    min: MIN_LINE_HEIGHT,
    max: MAX_LINE_HEIGHT,
    step: 0.1,
  } satisfies NumberField,
  placeholderColor: {
    type: 'text' as const,
    label: 'Placeholder colour',
    placeholder: 'Blank = theme muted, e.g. #6b7280',
  } satisfies TextField,
};

export const formFocusRingFields = {
  focusRingWidth: {
    type: 'number' as const,
    label: 'Focus ring width (px)',
    min: 0,
    max: 6,
    step: 1,
  } satisfies NumberField,
  focusRingColor: {
    type: 'text' as const,
    label: 'Focus ring colour',
    placeholder: 'Blank = theme accent',
  } satisfies TextField,
  focusRingOffset: {
    type: 'number' as const,
    label: 'Focus ring offset (px)',
    min: 0,
    max: 8,
    step: 1,
  } satisfies NumberField,
};

export const formDescriptionStyleFields = {
  descriptionColor: {
    type: 'text' as const,
    label: 'Description colour',
    placeholder: 'Blank = theme muted',
  } satisfies TextField,
  descriptionFontSizePx: {
    type: 'number' as const,
    label: 'Description font size (px)',
    min: 8,
    max: 32,
    step: 1,
  } satisfies NumberField,
};
