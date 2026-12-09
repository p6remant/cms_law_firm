import type { CustomField } from '@puckeditor/core';
import { MediaUploadInput } from '@/features/editor/components/MediaUploadField';
import type { MediaType } from '@/features/editor/types';

/**
 * Text field backed by the media library. The stored value is the media URL, so
 * the block keeps working when the picker is unavailable (public render, tests).
 */
export function createMediaUploadField<T extends string | undefined = string>(options: {
  label: string;
  mediaType: MediaType;
  placeholder?: string;
}): CustomField<T> {
  return {
    type: 'custom',
    label: options.label,
    render: ({ value, onChange, readOnly }) => (
      <MediaUploadInput
        label={options.label}
        mediaType={options.mediaType}
        value={typeof value === 'string' ? value : ''}
        onChange={(nextValue) => {
          onChange(nextValue as T);
        }}
        placeholder={options.placeholder}
        readOnly={readOnly}
      />
    ),
  };
}
