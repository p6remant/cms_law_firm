import type { CustomField } from '@puckeditor/core';
import { RepeaterField, type RepeaterInput } from '@/features/editor/components/RepeaterField';

export function createRepeaterField<T extends object>(options: {
  label: string;
  fields: RepeaterInput[];
  defaultItem: T;
  getSummary: (item: T, index: number) => string;
  addLabel?: string;
}): CustomField<T[]> {
  return {
    type: 'custom',
    label: options.label,
    render: ({ id, value, onChange, readOnly }) => (
      <RepeaterField<T>
        id={id}
        label={options.label}
        value={Array.isArray(value) ? value : []}
        fields={options.fields}
        defaultItem={options.defaultItem}
        getSummary={options.getSummary}
        addLabel={options.addLabel}
        readOnly={readOnly}
        onChange={(next) => {
          onChange(next);
        }}
      />
    ),
  };
}
