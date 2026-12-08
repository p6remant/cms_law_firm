import type { CustomFieldRender } from '@puckeditor/core';
import { PaddingBoxEditor } from '@/features/editor/components/PaddingBoxEditor';
import type { PaddingBoxValue } from '@/features/editor/types';

/**
 * Puck inspector field for block padding. The control itself is shared with the
 * Section and Divider block toolbars; this wrapper only binds the field label and
 * the inspector's light colour tone.
 */
export function PaddingField({
  field,
  value,
  onChange,
}: Parameters<CustomFieldRender<PaddingBoxValue | undefined>>[0]) {
  return (
    <PaddingBoxEditor
      label={field.label ?? 'Padding'}
      value={value}
      onChange={onChange}
      tone="light"
    />
  );
}
