import { Asterisk } from 'lucide-react';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import { ALIGN_OPTIONS } from '@/features/editor/config/field-options';
import {
  FORM_BORDER_PRESET_OPTIONS,
  FORM_FIELD_TYPE_OPTIONS,
  FORM_LABEL_SIZE_OPTIONS,
  FORM_RADIUS_PRESET_OPTIONS,
  FORM_RING_PRESET_OPTIONS,
  formBorderPresetPatch,
  formLabelSizePresetPatch,
  formRadiusPresetPatch,
  formRingPresetPatch,
  resolveFormBorderPreset,
  resolveFormLabelSizePreset,
  resolveFormRadiusPreset,
  resolveFormRingPreset,
} from '@/features/editor/utils/form-style-utils';
import type { FormFieldType, TextAlign } from '@/features/editor/types';
import { cn } from '@/lib/utils';

type FormFieldToolbarProps = {
  kind: 'label' | 'input' | 'select' | 'textarea';
  required?: boolean;
  type?: FormFieldType;
  rows?: number;
  align?: TextAlign;
  labelFontSizePx?: number;
  surfaceBorderWidth?: number;
  surfaceBorderStyle?: string;
  surfaceRadius?: number;
  focusRingWidth?: number;
  onChange: (patch: Record<string, unknown>) => void;
};

type ToolbarOption = {
  label: string;
  value: string;
};

function ToolbarSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly ToolbarOption[];
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center gap-1.5">
      <span className={FLOATING_TOOLBAR_LABEL_CLASS}>{label}</span>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className={FLOATING_TOOLBAR_FIELD_CLASS}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

/**
 * Floating toolbar shared by the four form primitives. It exposes the visual
 * presets people reach for while composing a form; exact values and content stay
 * in the right inspector so the toolbar never becomes a second inspector.
 */
export function FormFieldToolbar({
  kind,
  required = false,
  type = 'text',
  rows = 4,
  align = 'left',
  labelFontSizePx,
  surfaceBorderWidth,
  surfaceBorderStyle,
  surfaceRadius,
  focusRingWidth,
  onChange,
}: FormFieldToolbarProps) {
  const isLabel = kind === 'label';
  const borderPreset = resolveFormBorderPreset({ surfaceBorderWidth, surfaceBorderStyle });
  const radiusPreset = resolveFormRadiusPreset({ surfaceRadius });
  const ringPreset = resolveFormRingPreset({ focusRingWidth });
  const labelSizePreset = resolveFormLabelSizePreset(labelFontSizePx);

  return (
    <>
      {isLabel ? (
        <ToolbarSelect
          label="Size"
          value={labelSizePreset}
          options={FORM_LABEL_SIZE_OPTIONS}
          onChange={(value) => {
            onChange(formLabelSizePresetPatch(value as typeof labelSizePreset));
          }}
        />
      ) : null}

      {isLabel ? (
        <ToolbarSelect
          label="Align"
          value={align}
          options={ALIGN_OPTIONS}
          onChange={(value) => {
            onChange({ align: value });
          }}
        />
      ) : null}

      {kind === 'input' ? (
        <ToolbarSelect
          label="Type"
          value={type}
          options={FORM_FIELD_TYPE_OPTIONS}
          onChange={(value) => {
            onChange({ type: value });
          }}
        />
      ) : null}

      {kind === 'textarea' ? (
        <ToolbarSelect
          label="Rows"
          value={String(rows)}
          options={[
            { label: '3', value: '3' },
            { label: '4', value: '4' },
            { label: '6', value: '6' },
            { label: '8', value: '8' },
          ]}
          onChange={(value) => {
            onChange({ rows: Number(value) });
          }}
        />
      ) : null}

      {!isLabel ? (
        <>
          <ToolbarSelect
            label="Border"
            value={borderPreset}
            options={FORM_BORDER_PRESET_OPTIONS}
            onChange={(value) => {
              onChange(formBorderPresetPatch(value as typeof borderPreset));
            }}
          />
          <ToolbarSelect
            label="Radius"
            value={radiusPreset}
            options={FORM_RADIUS_PRESET_OPTIONS}
            onChange={(value) => {
              onChange(formRadiusPresetPatch(value as typeof radiusPreset));
            }}
          />
          <ToolbarSelect
            label="Ring"
            value={ringPreset}
            options={FORM_RING_PRESET_OPTIONS}
            onChange={(value) => {
              onChange(formRingPresetPatch(value as typeof ringPreset));
            }}
          />
        </>
      ) : null}

      <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-neutral-700" />

      <button
        type="button"
        title={required ? 'Required field' : 'Mark as required'}
        aria-label={required ? 'Required field' : 'Mark as required'}
        aria-pressed={required}
        onClick={() => {
          onChange({ required: !required });
        }}
        className={cn(FLOATING_TOOLBAR_BUTTON_CLASS, required && FLOATING_TOOLBAR_ACTIVE_CLASS)}
      >
        <Asterisk aria-hidden="true" className="h-3.5 w-3.5" />
        Required
      </button>
    </>
  );
}
