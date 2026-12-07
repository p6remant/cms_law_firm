import { ArrowRight, Check, Mail, Phone, ShieldCheck, Star, type LucideIcon } from 'lucide-react';
import type { ComponentConfig, PuckComponent } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { EditorSlotBox } from '@/features/editor/components/EditorSlotBox';
import { FieldTabs } from '@/features/editor/components/FieldTabs';
import { GridPresetRenderer } from '@/features/editor/components/GridPresetRenderer';
import { InlineTextBlock } from '@/features/editor/components/InlineTextBlock';
import {
  ALIGN_OPTIONS,
  DEFAULT_LAYOUT,
  fitContentLayoutField,
  layoutField,
} from '@/features/editor/config/field-options';
import { sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';
import type {
  AccordionBlockProps,
  AccordionGroupBlockProps,
  DividerBlockProps,
  FormButtonBlockProps,
  FormCheckboxBlockProps,
  FormInputBlockProps,
  FormLabelBlockProps,
  FormRadioBlockProps,
  FormSelectBlockProps,
  FormTextareaBlockProps,
  GridPresetProps,
  IconBlockProps,
  LinkBoxBlockProps,
  NavbarBlockProps,
  PuckConfig,
} from '@/features/editor/types';
import { ImageBoxBlock } from '@/features/editor/components/blocks';

const iconComponents: Record<IconBlockProps['icon'], LucideIcon> = {
  star: Star,
  shield: ShieldCheck,
  check: Check,
  phone: Phone,
  mail: Mail,
  arrow: ArrowRight,
};

const gridPreset = (
  label: string,
  columns: 1 | 2 | 3 | 4 | 5,
  defaultRatios?: readonly number[]
) => {
  const resolvedRatios =
    defaultRatios && defaultRatios.length === columns
      ? [...defaultRatios]
      : Array.from({ length: columns }, () => Math.round((100 / columns) * 10) / 10);

  return {
    label,
    fields: {
      col1: { type: 'slot' as const, label: 'Column 1' },
      ...(columns >= 2 ? { col2: { type: 'slot' as const, label: 'Column 2' } } : {}),
      ...(columns >= 3 ? { col3: { type: 'slot' as const, label: 'Column 3' } } : {}),
      ...(columns >= 4 ? { col4: { type: 'slot' as const, label: 'Column 4' } } : {}),
      ...(columns >= 5 ? { col5: { type: 'slot' as const, label: 'Column 5' } } : {}),
      gap: { type: 'number' as const, label: 'Gap (px)', min: 0, max: 64 },
      layout: layoutField,
    },
    defaultProps: {
      gap: 16,
      columnRatios: resolvedRatios,
      col1: [],
      ...(columns >= 2 ? { col2: [] } : {}),
      ...(columns >= 3 ? { col3: [] } : {}),
      ...(columns >= 4 ? { col4: [] } : {}),
      ...(columns >= 5 ? { col5: [] } : {}),
      layout: DEFAULT_LAYOUT,
    },
    render: ((props) => (
      <GridPresetRenderer {...props} columns={columns} defaultRatios={resolvedRatios} />
    )) satisfies PuckComponent<GridPresetProps>,
  } satisfies ComponentConfig<GridPresetProps>;
};

function parseLines(value: string) {
  return value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const separatorIndex = line.indexOf('|');
      if (separatorIndex === -1) {
        return { label: line, value: '' };
      }
      return {
        label: line.slice(0, separatorIndex).trim(),
        value: line.slice(separatorIndex + 1).trim(),
      };
    });
}

export const blockComponents: PuckConfig['components'] = {
  GridPresetOneColumn: gridPreset('1 Column', 1, [100]),
  GridPresetTwoColumns: gridPreset('2 Columns', 2, [50, 50]),
  GridPresetThreeColumns: gridPreset('3 Columns', 3, [33.3, 33.3, 33.4]),
  GridPresetTwoColumnsThirtySeventy: gridPreset('2 Columns 3/7', 2, [30, 70]),
  GridPresetTwoColumnsFiftyFifty: gridPreset('2 Columns 50/50', 2, [50, 50]),
  GridPresetTwoColumnsTwentyFiveSeventyFive: gridPreset('2 Columns 25/75', 2, [25, 75]),
  GridPresetTwoColumnsSeventyFiveTwentyFive: gridPreset('2 Columns 75/25', 2, [75, 25]),
  GridPresetThreeColumnsFiftyTwentyFiveTwentyFive: gridPreset(
    '3 Columns 50/25/25',
    3,
    [50, 25, 25]
  ),
  GridPresetThreeColumnsTwentyFiveFiftyTwentyFive: gridPreset(
    '3 Columns 25/50/25',
    3,
    [25, 50, 25]
  ),
  GridPresetThreeColumnsTwentyFiveTwentyFiveFifty: gridPreset(
    '3 Columns 25/25/50',
    3,
    [25, 25, 50]
  ),
  GridPresetFourColumns: gridPreset('4 Columns', 4, [25, 25, 25, 25]),
  GridPresetFiveColumns: gridPreset('5 Columns', 5, [20, 20, 20, 20, 20]),
  SectionBlock: {
    label: 'Section',
    fields: {
      anchorId: { type: 'text', label: 'Anchor ID' },
      items: { type: 'slot', label: 'Content' },
      layout: layoutField,
    },
    defaultProps: { anchorId: '', items: [], layout: DEFAULT_LAYOUT },
    render: ({ anchorId, items: Items, layout, puck }) => {
      const resolvedId = sanitizeAnchorId(anchorId);

      return (
        <BlockLayout layout={layout}>
          <section id={resolvedId || undefined} className="relative">
            {puck.isEditing && resolvedId ? (
              <span className="pointer-events-none mb-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-500">
                #{resolvedId}
              </span>
            ) : null}
            <EditorSlotBox slot={Items} isEditing={puck.isEditing} />
          </section>
        </BlockLayout>
      );
    },
  },
  DividerBlock: {
    label: 'Divider',
    fields: {
      style: {
        type: 'select',
        label: 'Style',
        options: [
          { label: 'Solid', value: 'solid' },
          { label: 'Dashed', value: 'dashed' },
          { label: 'Dotted', value: 'dotted' },
        ],
      },
      color: { type: 'text', label: 'Color' },
      layout: layoutField,
    },
    defaultProps: { style: 'solid', color: '#e2e8f0', layout: DEFAULT_LAYOUT },
    render: ({ style, color, layout }: DividerBlockProps) => (
      <BlockLayout layout={layout}>
        <hr style={{ borderTop: `1px ${style} ${color}` }} />
      </BlockLayout>
    ),
  },
  LinkBlock: {
    label: 'Link',
    fields: {
      content: { type: 'textarea', label: 'Text' },
      href: { type: 'text', label: 'URL' },
      target: {
        type: 'select',
        label: 'Open link',
        options: [
          { label: 'Same tab', value: '_self' },
          { label: 'New tab', value: '_blank' },
        ],
      },
      anchorId: { type: 'text', label: 'Anchor ID' },
      align: { type: 'radio', label: 'Alignment', options: ALIGN_OPTIONS },
      size: {
        type: 'select',
        label: 'Size',
        options: [
          { label: 'Small', value: 'sm' },
          { label: 'Medium', value: 'base' },
          { label: 'Large', value: 'lg' },
        ],
      },
      layout: fitContentLayoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.content}
            {fields.href}
            {fields.target}
            {fields.anchorId}
          </>
        }
        appearance={
          <>
            {fields.align}
            {fields.size}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      // Empty on purpose: the editor shows a "Link" placeholder until typing.
      content: '',
      href: '',
      target: '_self',
      anchorId: '',
      align: 'left',
      size: 'base',
      fontSizePx: 16,
      // Fit blocks hug their content and are not width-resizable.
      layout: { ...DEFAULT_LAYOUT, fitContent: true },
    },
    render: (props) => (
      <InlineTextBlock
        {...props}
        content={props.content || props.label || ''}
        toolbarVariant="link"
      />
    ),
  },
  LinkBoxBlock: {
    label: 'Link Box',
    fields: {
      title: { type: 'text', label: 'Title' },
      description: { type: 'textarea', label: 'Description' },
      href: { type: 'text', label: 'URL' },
      target: {
        type: 'select',
        label: 'Open link',
        options: [
          { label: 'Same tab', value: '_self' },
          { label: 'New tab', value: '_blank' },
        ],
      },
      layout: layoutField,
    },
    defaultProps: {
      title: 'Link title',
      description: 'Add a short description.',
      href: '#',
      target: '_self',
      layout: DEFAULT_LAYOUT,
    },
    render: ({ title, description, href, target, layout }: LinkBoxBlockProps) => (
      <BlockLayout layout={layout}>
        <a
          href={href}
          target={target}
          rel={target === '_blank' ? 'noreferrer' : undefined}
          className="block rounded-lg border border-slate-200 p-4 text-slate-900 no-underline transition hover:border-slate-300"
        >
          <h3 className="font-semibold">{title}</h3>
          <p className="mt-1 text-sm text-slate-600">{description}</p>
        </a>
      </BlockLayout>
    ),
  },
  ImageBoxBlock: {
    label: 'Image Box',
    fields: {
      imageUrl: { type: 'text', label: 'Image URL' },
      alt: { type: 'text', label: 'Alt text' },
      layout: layoutField,
    },
    defaultProps: {
      imageUrl: '',
      alt: '',
      layout: DEFAULT_LAYOUT,
    },
    render: (props) => <ImageBoxBlock {...props} />,
  },
  IconBlock: {
    label: 'Icon',
    fields: {
      icon: {
        type: 'select',
        label: 'Icon',
        options: [
          { label: 'Star', value: 'star' },
          { label: 'Shield', value: 'shield' },
          { label: 'Check', value: 'check' },
          { label: 'Phone', value: 'phone' },
          { label: 'Mail', value: 'mail' },
          { label: 'Arrow', value: 'arrow' },
        ],
      },
      label: { type: 'text', label: 'Label' },
      size: { type: 'number', label: 'Size (px)', min: 12, max: 128 },
      layout: layoutField,
    },
    defaultProps: { icon: 'star', label: 'Icon label', size: 32, layout: DEFAULT_LAYOUT },
    render: ({ icon, label, size, layout }: IconBlockProps) => {
      const Icon = iconComponents[icon];
      return (
        <BlockLayout layout={layout}>
          <div className="flex items-center gap-2 text-slate-700">
            <Icon aria-hidden="true" size={size} />
            {label ? <span>{label}</span> : null}
          </div>
        </BlockLayout>
      );
    },
  },
  FormBlock: {
    label: 'Form',
    fields: { items: { type: 'slot', label: 'Form fields' } },
    defaultProps: { items: [] },
    render: ({ items: Items }) => (
      <div role="group" aria-label="Form" className="space-y-4">
        <Items />
      </div>
    ),
  },
  FormInputBlock: {
    label: 'Input',
    fields: {
      label: { type: 'text', label: 'Label' },
      placeholder: { type: 'text', label: 'Placeholder' },
      type: {
        type: 'select',
        label: 'Input type',
        options: [
          { label: 'Text', value: 'text' },
          { label: 'Email', value: 'email' },
          { label: 'Password', value: 'password' },
          { label: 'Number', value: 'number' },
          { label: 'Telephone', value: 'tel' },
        ],
      },
      required: {
        type: 'radio',
        label: 'Required',
        options: [
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ],
      },
    },
    defaultProps: { label: 'Name', placeholder: 'Enter a value', type: 'text', required: false },
    render: ({ label, placeholder, type, required }: FormInputBlockProps) => (
      <label className="block space-y-1 text-sm font-medium text-slate-700">
        <span>{label}</span>
        <input
          type={type}
          placeholder={placeholder}
          required={required}
          className="w-full rounded-md border border-slate-300 px-3 py-2 font-normal text-slate-900"
        />
      </label>
    ),
  },
  FormTextareaBlock: {
    label: 'Textarea',
    fields: {
      label: { type: 'text', label: 'Label' },
      placeholder: { type: 'text', label: 'Placeholder' },
      rows: { type: 'number', label: 'Rows', min: 2, max: 12 },
      required: {
        type: 'radio',
        label: 'Required',
        options: [
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ],
      },
    },
    defaultProps: {
      label: 'Message',
      placeholder: 'Enter a message',
      rows: 4,
      required: false,
    },
    render: ({ label, placeholder, rows, required }: FormTextareaBlockProps) => (
      <label className="block space-y-1 text-sm font-medium text-slate-700">
        <span>{label}</span>
        <textarea
          placeholder={placeholder}
          rows={rows}
          required={required}
          className="w-full rounded-md border border-slate-300 px-3 py-2 font-normal text-slate-900"
        />
      </label>
    ),
  },
  FormSelectBlock: {
    label: 'Select',
    fields: {
      label: { type: 'text', label: 'Label' },
      placeholder: { type: 'text', label: 'Placeholder' },
      options: { type: 'textarea', label: 'Options (one per line)' },
      required: {
        type: 'radio',
        label: 'Required',
        options: [
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ],
      },
    },
    defaultProps: {
      label: 'Choose an option',
      placeholder: 'Select an option',
      options: 'First option\nSecond option',
      required: false,
    },
    render: ({ label, placeholder, options, required }: FormSelectBlockProps) => (
      <label className="block space-y-1 text-sm font-medium text-slate-700">
        <span>{label}</span>
        <select
          required={required}
          defaultValue=""
          className="w-full rounded-md border border-slate-300 px-3 py-2 font-normal text-slate-900"
        >
          <option value="" disabled>
            {placeholder}
          </option>
          {parseLines(options).map((option) => (
            <option key={`${option.label}-${option.value}`} value={option.value || option.label}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    ),
  },
  FormButtonBlock: {
    label: 'Button',
    fields: {
      label: { type: 'text', label: 'Label' },
      type: {
        type: 'select',
        label: 'Button type',
        options: [
          { label: 'Button', value: 'button' },
          { label: 'Submit', value: 'submit' },
          { label: 'Reset', value: 'reset' },
        ],
      },
    },
    defaultProps: { label: 'Submit', type: 'button' },
    render: ({ label, type }: FormButtonBlockProps) => (
      <button
        type={type}
        className="rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
      >
        {label}
      </button>
    ),
  },
  FormLabelBlock: {
    label: 'Label',
    fields: { text: { type: 'text', label: 'Label text' } },
    defaultProps: { text: 'Field label' },
    render: ({ text }: FormLabelBlockProps) => (
      <span className="block text-sm font-medium text-slate-700">{text}</span>
    ),
  },
  FormCheckboxBlock: {
    label: 'Checkbox',
    fields: {
      label: { type: 'text', label: 'Label' },
      checked: {
        type: 'radio',
        label: 'Checked by default',
        options: [
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ],
      },
    },
    defaultProps: { label: 'I agree', checked: false },
    render: ({ label, checked }: FormCheckboxBlockProps) => (
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" defaultChecked={checked} />
        <span>{label}</span>
      </label>
    ),
  },
  FormRadioBlock: {
    label: 'Radio',
    fields: {
      label: { type: 'text', label: 'Label' },
      name: { type: 'text', label: 'Group name' },
      value: { type: 'text', label: 'Value' },
      checked: {
        type: 'radio',
        label: 'Checked by default',
        options: [
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ],
      },
    },
    defaultProps: { label: 'Option', name: 'options', value: 'option', checked: false },
    render: ({ label, name, value, checked }: FormRadioBlockProps) => (
      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="radio" name={name} value={value} defaultChecked={checked} />
        <span>{label}</span>
      </label>
    ),
  },
  NavbarBlock: {
    label: 'Navbar',
    fields: {
      brand: { type: 'text', label: 'Brand' },
      links: { type: 'textarea', label: 'Links (label|URL per line)' },
    },
    defaultProps: { brand: 'Brand', links: 'Home|#home\nAbout|#about\nContact|#contact' },
    render: ({ brand, links }: NavbarBlockProps) => (
      <nav className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 py-3">
        <span className="font-semibold text-slate-900">{brand}</span>
        <div className="flex flex-wrap gap-4">
          {parseLines(links).map((link) => (
            <a
              key={`${link.label}-${link.value}`}
              href={link.value || '#'}
              className="text-sm text-slate-600 hover:text-slate-900"
            >
              {link.label}
            </a>
          ))}
        </div>
      </nav>
    ),
  },
  AccordionBlock: {
    label: 'Accordion',
    fields: {
      title: { type: 'text', label: 'Title' },
      content: { type: 'textarea', label: 'Content' },
    },
    defaultProps: { title: 'Accordion title', content: 'Add details here.' },
    render: ({ title, content }: AccordionBlockProps) => (
      <details className="border-b border-slate-200 py-3">
        <summary className="cursor-pointer font-medium text-slate-900">{title}</summary>
        <p className="pt-3 text-sm text-slate-600">{content}</p>
      </details>
    ),
  },
  AccordionGroupBlock: {
    label: 'Accordion Group',
    fields: { items: { type: 'textarea', label: 'Items (title|content per line)' } },
    defaultProps: { items: 'First question|First answer\nSecond question|Second answer' },
    render: ({ items }: AccordionGroupBlockProps) => (
      <div>
        {parseLines(items).map((item) => (
          <details key={`${item.label}-${item.value}`} className="border-b border-slate-200 py-3">
            <summary className="cursor-pointer font-medium text-slate-900">{item.label}</summary>
            <p className="pt-3 text-sm text-slate-600">{item.value}</p>
          </details>
        ))}
      </div>
    ),
  },
};
