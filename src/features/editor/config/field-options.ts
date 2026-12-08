import type {
  CustomField,
  NumberField,
  ObjectField,
  RadioField,
  SelectField,
} from '@puckeditor/core';
import { PaddingField } from '../components/PaddingField.tsx';
import type {
  FormActionType,
  FormSubmitMode,
  ImageAspectRatio,
  ImageObjectFit,
  LayoutFieldProps,
  MapAspectRatio,
  MapLocationMode,
  PaddingBoxValue,
  // PdfDisplayMode,
  // PdfPreviewHeight,
  SocialPlatform,
  ScrollDirection,
  SpacingValue,
  TeamImageShape,
  TextAlign,
  VideoAspectRatio,
  VideoAutoplay,
} from '../types.ts';
import {
  DEFAULT_BLOCK_ALIGNMENT,
  DEFAULT_BLOCK_WIDTH_PERCENT,
  MAX_BLOCK_WIDTH_PERCENT,
  MIN_BLOCK_WIDTH_PERCENT,
} from '../utils/layout-utils.ts';

export const SPACING_OPTIONS: { label: string; value: SpacingValue }[] = [
  { label: '0px', value: '0px' },
  { label: '8px', value: '8px' },
  { label: '16px', value: '16px' },
  { label: '24px', value: '24px' },
  { label: '32px', value: '32px' },
  { label: '48px', value: '48px' },
  { label: '64px', value: '64px' },
  { label: '80px', value: '80px' },
  { label: '96px', value: '96px' },
];

export const ALIGN_OPTIONS: { label: string; value: TextAlign }[] = [
  { label: 'Left', value: 'left' },
  { label: 'Center', value: 'center' },
  { label: 'Right', value: 'right' },
];

export const FONT_FAMILY_OPTIONS: { label: string; value: string }[] = [
  { label: 'Default (Inherit)', value: '' },
  { label: 'Inter', value: 'Inter, ui-sans-serif, system-ui, sans-serif' },
  { label: 'Arial', value: 'Arial, Helvetica, sans-serif' },
  { label: 'Helvetica', value: 'Helvetica, Arial, sans-serif' },
  { label: 'Verdana', value: 'Verdana, Geneva, sans-serif' },
  { label: 'Trebuchet MS', value: '"Trebuchet MS", Helvetica, sans-serif' },
  { label: 'Georgia', value: 'Georgia, "Times New Roman", serif' },
  { label: 'Times New Roman', value: '"Times New Roman", Times, serif' },
  { label: 'Courier New', value: '"Courier New", Courier, monospace' },
];

export const MAP_LOCATION_MODE_OPTIONS: { label: string; value: MapLocationMode }[] = [
  { label: 'Coordinates (Lat/Lng)', value: 'coordinates' },
  { label: 'Google Maps Link', value: 'link' },
];

export const MAP_ASPECT_RATIO_OPTIONS: { label: string; value: MapAspectRatio }[] = [
  { label: 'Free form', value: 'auto' },
  { label: '16:9 (Widescreen)', value: '16/9' },
  { label: '4:3 (Standard)', value: '4/3' },
  { label: '1:1 (Square)', value: '1/1' },
];

export const MAP_THEME_OPTIONS: { label: string; value: 'dark' | 'light' }[] = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

export const FORM_THEME_OPTIONS: { label: string; value: 'light' | 'dark' }[] = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

export const FORM_SUBMIT_MODE_OPTIONS: { label: string; value: FormSubmitMode }[] = [
  { label: 'Action', value: 'action' },
  { label: 'Redirect', value: 'redirect' },
];

export const FORM_ACTION_TYPE_OPTIONS: { label: string; value: FormActionType }[] = [
  { label: 'Contact Us', value: 'contact' },
  { label: 'Subscribe to Newsletter', value: 'subscribe' },
];

export const FOOTER_THEME_OPTIONS: { label: string; value: 'light' | 'dark' }[] = [
  { label: 'Dark (Black)', value: 'dark' },
  { label: 'Light (White)', value: 'light' },
];

export const SOCIAL_PLATFORM_OPTIONS: { label: string; value: SocialPlatform }[] = [
  { label: 'LinkedIn', value: 'linkedin' },
  { label: 'X (Twitter)', value: 'twitter' },
  { label: 'Facebook', value: 'facebook' },
  { label: 'YouTube', value: 'youtube' },
  { label: 'Instagram', value: 'instagram' },
  { label: 'GitHub', value: 'github' },
  { label: 'Pinterest', value: 'pinterest' },
];

export const BOOLEAN_RADIO_OPTIONS: { label: string; value: boolean }[] = [
  { label: 'Yes', value: true },
  { label: 'No', value: false },
];

export const SCROLL_DIRECTION_OPTIONS: { label: string; value: ScrollDirection }[] = [
  { label: 'Right (Forward)', value: 'right' },
  { label: 'Left (Backward)', value: 'left' },
];

export const AUTO_SCROLL_INTERVAL_OPTIONS: { label: string; value: number }[] = [
  { label: '2 Seconds', value: 2000 },
  { label: '3 Seconds', value: 3000 },
  { label: '5 Seconds', value: 5000 },
  { label: '8 Seconds', value: 8000 },
];

export const TEAM_IMAGE_SHAPE_OPTIONS: { label: string; value: TeamImageShape }[] = [
  { label: 'Rounded (Circle)', value: 'rounded' },
  { label: 'Square (1:1)', value: 'square' },
  { label: 'Rectangle (Portrait 3:4)', value: 'rectangle' },
];

export const TEAM_CARDS_PER_VIEW_OPTIONS: { label: string; value: 2 | 3 | 4 }[] = [
  { label: '2 Cards', value: 2 },
  { label: '3 Cards', value: 3 },
  { label: '4 Cards', value: 4 },
];

export const CLIENT_COLUMNS_OPTIONS: { label: string; value: 3 | 4 }[] = [
  { label: '3 Columns', value: 3 },
  { label: '4 Columns', value: 4 },
];

export const VIDEO_ASPECT_RATIO_OPTIONS: { label: string; value: VideoAspectRatio }[] = [
  { label: 'Free form', value: 'auto' },
  { label: '16:9 (Widescreen)', value: '16/9' },
  { label: '21:9 (Cinematic)', value: '21/9' },
  { label: '4:3 (Standard)', value: '4/3' },
  { label: '1:1 (Square)', value: '1/1' },
];

export const VIDEO_AUTOPLAY_OPTIONS: { label: string; value: VideoAutoplay }[] = [
  { label: 'Off', value: 'off' },
  { label: 'On', value: 'on' },
  { label: 'When scrolled into view', value: 'in-view' },
];

export const IMAGE_COLUMNS_OPTIONS: { label: string; value: 1 | 2 | 3 }[] = [
  { label: '1 Column (Featured)', value: 1 },
  { label: '2 Columns', value: 2 },
  { label: '3 Columns', value: 3 },
];

export const IMAGE_ASPECT_RATIO_OPTIONS: { label: string; value: ImageAspectRatio }[] = [
  { label: '16:9 (Landscape)', value: '16/9' },
  { label: '4:3 (Standard)', value: '4/3' },
  { label: '1:1 (Square)', value: '1/1' },
  { label: '3:4 (Portrait)', value: '3/4' },
  { label: 'Auto (Original Ratio)', value: 'auto' },
];

/** Image Box ratios. `auto` means Free form, where width and height resize independently. */
export const IMAGE_BOX_ASPECT_RATIO_OPTIONS: { label: string; value: ImageAspectRatio }[] = [
  { label: 'Free form', value: 'auto' },
  { label: '16:9 (Widescreen)', value: '16/9' },
  { label: '4:3 (Standard)', value: '4/3' },
  { label: '1:1 (Square)', value: '1/1' },
  { label: '3:4 (Portrait)', value: '3/4' },
];

export const IMAGE_OBJECT_FIT_OPTIONS: { label: string; value: ImageObjectFit }[] = [
  { label: 'Cover (Fill Frame)', value: 'cover' },
  { label: 'Contain (Full Image)', value: 'contain' },
];

/*
export const PDF_DISPLAY_MODE_OPTIONS: { label: string; value: PdfDisplayMode }[] = [
  { label: 'Embedded Viewer + Card', value: 'viewer' },
  { label: 'Compact Document Card', value: 'card' },
];

export const PDF_PREVIEW_HEIGHT_OPTIONS: { label: string; value: PdfPreviewHeight }[] = [
  { label: 'Compact (384px)', value: 'sm' },
  { label: 'Standard (512px)', value: 'md' },
  { label: 'Expanded (672px)', value: 'lg' },
];
*/

export function getTeamImageShapeClass(shape: TeamImageShape): string {
  switch (shape) {
    case 'rounded':
      return 'h-28 w-28 rounded-full aspect-square object-cover mx-auto';
    case 'square':
      return 'w-full aspect-square object-cover';
    case 'rectangle':
      return 'w-full aspect-[3/4] object-cover';
    default:
      return 'h-28 w-28 rounded-full aspect-square object-cover mx-auto';
  }
}

export const DEFAULT_PADDING_BOX: PaddingBoxValue = {
  mode: 'all',
  top: 0,
  right: 0,
  bottom: 0,
  left: 0,
};

export const DEFAULT_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: DEFAULT_PADDING_BOX,
  widthPercent: DEFAULT_BLOCK_WIDTH_PERCENT,
  align: DEFAULT_BLOCK_ALIGNMENT,
};

/**
 * Insertion layout for the visual media blocks (Image Box, Video Box, Map).
 * They drop in at 40% width and centered so a 1:1 frame does not fill the
 * canvas; the user can still resize them afterwards.
 */
export const DEFAULT_MEDIA_BLOCK_LAYOUT: LayoutFieldProps = {
  ...DEFAULT_LAYOUT,
  widthPercent: 40,
};

export const paddingBoxField: CustomField<PaddingBoxValue | undefined> = {
  type: 'custom',
  label: 'Padding',
  render: PaddingField,
};

export const verticalPaddingField: SelectField = {
  type: 'select',
  label: 'Vertical padding',
  options: SPACING_OPTIONS,
};

export const widthPercentField: NumberField = {
  type: 'number',
  label: 'Width (%)',
  min: MIN_BLOCK_WIDTH_PERCENT,
  max: MAX_BLOCK_WIDTH_PERCENT,
  step: 1,
};

export const blockAlignField: RadioField = {
  type: 'radio',
  label: 'Block Alignment',
  options: ALIGN_OPTIONS,
};

export const layoutField: ObjectField<LayoutFieldProps> = {
  type: 'object',
  label: 'Layout',
  collapsible: true,
  defaultExpanded: true,
  variant: 'flush',
  objectFields: {
    paddingBox: paddingBoxField,
    widthPercent: widthPercentField,
    align: blockAlignField,
  },
};

/**
 * Layout field for fit-to-content blocks: padding and horizontal alignment only.
 * Percentage width is intentionally omitted because the block is not resizable.
 */
export const fitContentLayoutField: ObjectField<LayoutFieldProps> = {
  type: 'object',
  label: 'Layout',
  collapsible: true,
  defaultExpanded: true,
  variant: 'flush',
  objectFields: {
    paddingBox: paddingBoxField,
    align: blockAlignField,
  },
};

export function getTextAlignClass(align: TextAlign): string {
  if (align === 'center') return 'text-center';
  if (align === 'right') return 'text-right';
  return 'text-left';
}

export function getGridColumnsClass(columns: 2 | 3 | 4): string {
  if (columns === 2) return 'grid-cols-1 md:grid-cols-2';
  if (columns === 4) return 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4';
  return 'grid-cols-1 md:grid-cols-3';
}

export function getMapContainerClass(aspectRatio?: MapAspectRatio): string {
  switch (aspectRatio) {
    case '16/9':
      return 'aspect-video w-full';
    case '4/3':
      return 'aspect-[4/3] w-full';
    case '1/1':
      return 'aspect-square w-full';
    case 'auto':
    default:
      return 'h-96 w-full';
  }
}
