import type { PuckContext } from '@puckeditor/core';
import { FormFieldShell } from '@/features/editor/components/blocks/FormFieldShell';
import { FormFieldToolbar } from '@/features/editor/components/blocks/FormFieldToolbar';
import type { FormInputBlockProps } from '@/features/editor/types';
import {
  resolveFormControlStyle,
  resolveFormDescriptionStyle,
  resolveFormLabelStyle,
} from '@/features/editor/utils/form-style-utils';
import { resolveFieldName } from '@/features/editor/utils/form-payload';

type FormInputBlockComponentProps = FormInputBlockProps & {
  id: string;
  puck: PuckContext;
};

function resolveInputMode(type: FormInputBlockProps['type']) {
  if (type === 'email') return 'email' as const;
  if (type === 'tel') return 'tel' as const;
  if (type === 'number') return 'numeric' as const;
  if (type === 'url') return 'url' as const;
  return undefined;
}

/**
 * Single-line form input. The label and control keep separate type scales, and
 * the control chrome is driven by the shared form CSS variables.
 */
export function FormInputBlock({
  puck,
  id,
  label,
  name,
  placeholder,
  type,
  required,
  description,
  layout,
  ...styleProps
}: FormInputBlockComponentProps) {
  const labelStyle = resolveFormLabelStyle(styleProps);
  const descriptionStyle = resolveFormDescriptionStyle(styleProps);
  const control = resolveFormControlStyle(styleProps, 'input');
  // Preserve the contact API key for legacy email fields with an empty name.
  const fieldName =
    type === 'email' && !name.trim() ? 'email' : resolveFieldName(name, label, 'field');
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
      toolbarLabel="Input"
      renderControl={({ id: controlId, describedBy }) => (
        <input
          id={controlId}
          name={fieldName}
          type={type}
          placeholder={placeholder}
          required={required}
          aria-required={required || undefined}
          aria-describedby={describedBy}
          aria-label={controlLabel}
          inputMode={resolveInputMode(type)}
          className={control.className}
          style={control.style}
        />
      )}
      renderToolbar={(updateProps) => (
        <FormFieldToolbar
          kind="input"
          required={required}
          type={type}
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
