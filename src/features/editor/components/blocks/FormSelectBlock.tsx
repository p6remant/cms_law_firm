import { ChevronDown } from 'lucide-react';
import type { PuckContext } from '@puckeditor/core';
import { FLOATING_TOOLBAR_DIVIDER_CLASS } from '@/features/editor/components/FloatingBlockToolbar';
import { FormFieldShell } from '@/features/editor/components/blocks/FormFieldShell';
import { FormFieldToolbar } from '@/features/editor/components/blocks/FormFieldToolbar';
import { FormSelectOptionsButton } from '@/features/editor/components/blocks/FormSelectOptionsButton';
import type { FormSelectBlockProps } from '@/features/editor/types';
import {
  resolveFormControlStyle,
  resolveFormDescriptionStyle,
  resolveFormLabelStyle,
  resolveFormSelectOptions,
} from '@/features/editor/utils/form-style-utils';
import { resolveFieldName } from '@/features/editor/utils/form-payload';

type FormSelectBlockComponentProps = FormSelectBlockProps & {
  id: string;
  puck: PuckContext;
};

/** Native select with a themed chevron and a disabled empty placeholder option. */
export function FormSelectBlock({
  puck,
  id,
  label,
  name,
  placeholder,
  options,
  required,
  description,
  layout,
  ...styleProps
}: FormSelectBlockComponentProps) {
  const labelStyle = resolveFormLabelStyle(styleProps);
  const descriptionStyle = resolveFormDescriptionStyle(styleProps);
  const control = resolveFormControlStyle(styleProps, 'select');
  const parsedOptions = resolveFormSelectOptions(options);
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
      toolbarLabel="Select"
      renderControl={({ id: controlId, describedBy }) => (
        <div className="relative" style={control.style}>
          <select
            id={controlId}
            name={resolveFieldName(name, label, 'field')}
            required={required}
            aria-required={required || undefined}
            aria-describedby={describedBy}
            aria-label={controlLabel}
            defaultValue=""
            className={control.className}
            style={control.style}
          >
            <option value="" disabled>
              {placeholder}
            </option>
            {parsedOptions.map((option) => (
              <option key={`${option.label}-${option.value}`} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-3 h-4 w-4 -translate-y-1/2 opacity-60"
            style={{ color: 'var(--cms-field-text)' }}
          />
        </div>
      )}
      renderToolbar={(updateProps) => (
        <>
          <FormSelectOptionsButton componentId={id} />
          <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />
          <FormFieldToolbar
            kind="select"
            required={required}
            surfaceBorderWidth={styleProps.surfaceBorderWidth}
            surfaceBorderStyle={styleProps.surfaceBorderStyle}
            surfaceRadius={styleProps.surfaceRadius}
            focusRingWidth={styleProps.focusRingWidth}
            onChange={updateProps}
          />
        </>
      )}
    />
  );
}
