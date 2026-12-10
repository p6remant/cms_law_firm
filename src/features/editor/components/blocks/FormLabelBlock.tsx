import type { PuckContext } from '@puckeditor/core';
import { FormFieldShell } from '@/features/editor/components/blocks/FormFieldShell';
import { FormFieldToolbar } from '@/features/editor/components/blocks/FormFieldToolbar';
import type { FormLabelBlockProps } from '@/features/editor/types';
import {
  resolveFormDescriptionStyle,
  resolveFormLabelStyle,
} from '@/features/editor/utils/form-style-utils';

type FormLabelBlockComponentProps = FormLabelBlockProps & {
  id: string;
  puck: PuckContext;
};

/**
 * Standalone label / group heading. It is intentionally not a `<label>`: the
 * Input, Select and Textarea blocks own their accessible labels. This block
 * renders presentational text and an optional helper line.
 */
export function FormLabelBlock({
  puck,
  id,
  text,
  description,
  required,
  align,
  layout,
  ...styleProps
}: FormLabelBlockComponentProps) {
  const labelStyle = resolveFormLabelStyle(styleProps);
  const descriptionStyle = resolveFormDescriptionStyle(styleProps);

  return (
    <FormFieldShell
      id={id}
      label={text}
      description={description}
      required={required}
      align={align}
      layout={layout}
      labelStyle={labelStyle}
      descriptionStyle={descriptionStyle}
      puck={puck}
      toolbarLabel="Label"
      labelPropKey="text"
      renderToolbar={(updateProps) => (
        <FormFieldToolbar
          kind="label"
          required={required}
          align={align}
          labelFontSizePx={styleProps.labelFontSizePx}
          onChange={updateProps}
        />
      )}
    />
  );
}
