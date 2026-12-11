import type { NumberField, SelectField, TextField } from '@puckeditor/core';
import { createMediaUploadField } from './media-field.tsx';

export function opacityField(label: string): NumberField {
  return { type: 'number', label, min: 0, max: 100, step: 5 };
}

export const overlayColorField: TextField = {
  type: 'text',
  label: 'Overlay colour',
  placeholder: 'e.g. #000000 or linear-gradient(...)',
};

/** Image + overlay controls shared by Section and Box. */
export const backgroundLayerFields = {
  backgroundImage: createMediaUploadField<string | undefined>({
    label: 'Background image',
    mediaType: 'image',
  }),
  backgroundImageOpacity: opacityField('Image opacity (%)'),
  backgroundPosition: {
    type: 'select',
    label: 'Image position',
    options: [
      { label: 'Center', value: 'center' },
      { label: 'Top', value: 'top' },
      { label: 'Bottom', value: 'bottom' },
    ],
  } satisfies SelectField,
  overlayColor: overlayColorField,
  overlayOpacity: opacityField('Overlay opacity (%)'),
};

export const BACKGROUND_LAYER_KEYS = Object.keys(backgroundLayerFields);

/** Field keys to hide while the layer they tune is unset. */
export function hiddenBackgroundLayerKeys(props: Record<string, unknown>): string[] {
  const hasText = (value: unknown) => typeof value === 'string' && value.trim().length > 0;
  return [
    ...(hasText(props.backgroundImage) ? [] : ['backgroundImageOpacity', 'backgroundPosition']),
    ...(hasText(props.overlayColor) ? [] : ['overlayOpacity']),
  ];
}
