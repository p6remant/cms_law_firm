import type { PuckContext } from '@puckeditor/core';
import { FormFieldShell } from '@/features/editor/components/blocks/FormFieldShell';
import { FormFieldToolbar } from '@/features/editor/components/blocks/FormFieldToolbar';
import type { FormTextareaBlockProps } from '@/features/editor/types';
import {
  resolveFormControlStyle,
  resolveFormDescriptionStyle,
  resolveFormLabelStyle,
} from '@/features/editor/utils/form-style-utils';
import { resolveFieldName } from '@/features/editor/utils/form-payload';

type FormTextareaBlockComponentProps = FormTextareaBlockProps & {
  id: string;
  puck: PuckContext;
};

/** Multi-line form field with the shared label, helper text and control chrome. */
export function FormTextareaBlock({
  puck,
  id,
  label,
  name,
  placeholder,
  rows,
  required,
  description,
  layout,
  ...styleProps
}: FormTextareaBlockComponentProps) {
  const labelStyle = resolveFormLabelStyle(styleProps);
  const descriptionStyle = resolveFormDescriptionStyle(styleProps);
  const control = resolveFormControlStyle(styleProps, 'textarea');
  const controlLabel = typeof label === 'string' && label.trim() ? undefined : 'Field';

  return (
    <FormFieldShell
      id={id}
      label={label}
      description={description}
      required={required}
      layout={layout}
      labelStyle={labelStyle}
      descriptionStyle={descriptionStyle}
      puck={puck}
      toolbarLabel="Textarea"
      renderControl={({ id: controlId, describedBy }) => (
        <textarea
          id={controlId}
          name={resolveFieldName(name, label, 'field')}
          placeholder={placeholder}
          rows={rows}
          required={required}
          aria-required={required || undefined}
          aria-describedby={describedBy}
          aria-label={controlLabel}
          className={control.className}
          style={control.style}
        />
      )}
      renderToolbar={(updateProps) => (
        <FormFieldToolbar
          kind="textarea"
          required={required}
          rows={rows}
          surfaceBorderWidth={styleProps.surfaceBorderWidth}
          surfaceBorderStyle={styleProps.surfaceBorderStyle}
          surfaceRadius={styleProps.surfaceRadius}
          focusRingWidth={styleProps.focusRingWidth}
          onChange={updateProps}
        />
      )}
    />
  );
}
