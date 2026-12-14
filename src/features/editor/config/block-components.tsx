import {
  ArrowRight,
  Check,
  Clock,
  Mail,
  MapPin,
  Phone,
  Quote,
  Scale,
  ShieldCheck,
  Star,
  type LucideIcon,
} from 'lucide-react';
import { memo, type ReactNode } from 'react';
import { FieldGroup, FieldTab, type ObjectField } from '@puckeditor/core';
import type { PuckComponent } from '@puckeditor/core';
import { shouldSkipMigrationResolve } from '@/features/editor/utils/resolve-data-gate';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { ColumnsBlock } from '@/features/editor/components/ColumnsBlock';
import { FieldTabs } from '@/features/editor/components/FieldTabs';
import { StyleGroup } from '@/features/editor/components/StyleGroup';
import { InlineTextBlock } from '@/features/editor/components/InlineTextBlock';
import { SectionLayoutField } from '@/features/editor/components/SectionLayoutField';
import {
  ALIGN_OPTIONS,
  BOOLEAN_RADIO_OPTIONS,
  DEFAULT_LAYOUT,
  DEFAULT_MEDIA_BLOCK_LAYOUT,
  createResponsiveField,
  fitContentLayoutField,
  layoutField,
  paddingBoxField,
  widthPercentField,
} from '@/features/editor/config/field-options';
import { DIVIDER_STYLE_OPTIONS } from '@/features/editor/utils/divider-utils';
import {
  letterSpacingField,
  lineHeightField,
  fontFamilyField,
  fontSizePxField,
  fontWeightField,
  textColorField,
  surfaceColorField,
  surfaceStyleFields,
  typographyStyleFields,
  formLabelStyleFields,
  formFieldTextStyleFields,
  formFocusRingFields,
  formDescriptionStyleFields,
} from '@/features/editor/config/style-fields';
import { resolveTypographyStyle } from '@/features/editor/utils/style-utils';
import { MAX_BLOCK_HEIGHT_PX, MIN_BLOCK_HEIGHT_PX } from '@/features/editor/utils/layout-utils';
import {
  MAX_SECTION_BORDER_RADIUS,
  MAX_SECTION_BORDER_WIDTH,
  SECTION_BACKGROUND_OPTIONS,
  SECTION_BORDER_SIDE_OPTIONS,
  SECTION_BORDER_STYLE_OPTIONS,
  SECTION_CONTENT_WIDTH_OPTIONS,
  SECTION_HEIGHT_MODE_OPTIONS,
  clampSectionBorderWidth,
  normalizeSectionBackground,
} from '@/features/editor/utils/section-utils';
import {
  LEGACY_COLUMN_KEYS,
  MAX_ROW_COUNT,
  MIN_ROW_COUNT,
  equalColumnRatios,
  normalizeColumnsData,
} from '@/features/editor/utils/columns-utils';
import { COLUMNS_ROW_SLOT_KEYS } from '@/features/editor/types';
import type {
  AccordionBlockProps,
  AccordionItem,
  ButtonProps,
  ColumnBlockProps,
  ColumnGroupBlockProps,
  ColumnsProps,
  FeatureCardsProps,
  FeatureCardProps,
  FeatureHighlightListProps,
  FeatureHighlightProps,
  GridBlockProps,
  TeamMemberProps,
  TeamRosterProps,
  NavLinkItem,
  NavLinksBlockProps,
  FormButtonBlockProps,
  FormCheckboxBlockProps,
  FormInputBlockProps,
  FormLabelBlockProps,
  FormRadioBlockProps,
  FormSelectBlockProps,
  FormSelectOption,
  FormTextareaBlockProps,
  IconBlockProps,
  LayoutFieldProps,
  LogoBlockProps,
  NavbarBlockProps,
  PuckConfig,
} from '@/features/editor/types';
import {
  ColumnBlock,
  DividerBlock,
  ImageBoxBlock,
  SectionBlock,
} from '@/features/editor/components/blocks';
import { AccordionBlock } from '@/editor-kit/blocks/accordion/AccordionBlock';
import { ColumnGroupBlock } from '@/editor-kit/blocks/column-group/ColumnGroupBlock';
import { GridBlock } from '@/editor-kit/blocks/grid/GridBlock';
import { LogoBlock } from '@/editor-kit/blocks/logo/LogoBlock';
import {
  GROWING_BOX_LAYOUT,
  COLUMN_BOX_DEFAULT_ITEMS,
} from '@/editor-kit/blocks/column/box-defaults';
import { NAVBAR_DEFAULT_PROPS } from '@/editor-kit/blocks/navbar/navbar-preset';
import { FEATURE_CARD_DEFAULT_PROPS } from '@/editor-kit/blocks/feature/feature-card-preset';
import { FEATURE_HIGHLIGHT_DEFAULT_PROPS } from '@/editor-kit/blocks/feature/feature2-preset';
import { TEAM_MEMBER_DEFAULT_PROPS } from '@/editor-kit/blocks/team/team-member-preset';
import {
  FeatureCard,
  FeatureCards,
  FeatureHighlight,
  FeatureHighlightList,
} from '@/features/editor/components/feature';
import { TeamMember, TeamRoster } from '@/features/editor/components/team';
import { SlotBlockListField } from '@/features/editor/components/SlotBlockListField';
import { FEATURE_ICON_OPTIONS } from '@/features/editor/config/feature-fields';
import { NavLinksBlock } from '@/editor-kit/blocks/nav-links/NavLinksBlock';
import { createRepeaterField } from '@/features/editor/config/repeater-field';
import { createMediaUploadField } from '@/features/editor/config/media-field';
import {
  BACKGROUND_LAYER_KEYS,
  backgroundLayerFields,
  hiddenBackgroundLayerKeys,
  opacityField,
  overlayColorField,
} from '@/features/editor/config/background-fields';
import { FORM_DEFAULT_ITEMS } from '@/features/editor/config/form-preset';
import { ButtonBlock } from '@/features/editor/components/blocks/ButtonBlock';
import { FormBlockView } from '@/features/editor/components/blocks/FormBlockView';
import { FormInputBlock } from '@/features/editor/components/blocks/FormInputBlock';
import { FormLabelBlock } from '@/features/editor/components/blocks/FormLabelBlock';
import { FormSelectBlock } from '@/features/editor/components/blocks/FormSelectBlock';
import { FormTextareaBlock } from '@/features/editor/components/blocks/FormTextareaBlock';
import { SubmitButtonBlock } from '@/features/editor/components/blocks/SubmitButtonBlock';
import {
  BUTTON_ACTION_OPTIONS,
  BUTTON_COLOR_OPTIONS,
  BUTTON_ICON_OPTIONS,
  BUTTON_ICON_POSITION_OPTIONS,
  BUTTON_RADIUS_OPTIONS,
  BUTTON_SIZE_OPTIONS,
  BUTTON_VARIANT_OPTIONS,
} from '@/features/editor/config/button-styles';
import {
  createFormButtonActionFields,
  resolveFormButtonActionFields,
} from '@/features/editor/config/form-action-fields';
import {
  normalizeButtonProps,
  normalizeSubmitButtonProps,
} from '@/features/editor/utils/button-utils';
import { resolveFieldName } from '@/features/editor/utils/form-payload';
import {
  FORM_FIELD_STYLE_DEFAULTS,
  FORM_FIELD_TYPE_OPTIONS,
  FORM_LABEL_STYLE_DEFAULTS,
  resolveFormSelectOptions,
  resolveLegacyFormStylePatch,
  resolveMissingFormStylePatch,
} from '@/features/editor/utils/form-style-utils';

const iconComponents: Record<IconBlockProps['icon'], LucideIcon> = {
  star: Star,
  shield: ShieldCheck,
  check: Check,
  phone: Phone,
  mail: Mail,
  arrow: ArrowRight,
  scale: Scale,
  'map-pin': MapPin,
  clock: Clock,
  quote: Quote,
};

const IconBlockView = memo(function IconBlockView({
  icon,
  label,
  size,
  layout,
  ...styleProps
}: IconBlockProps) {
  const Icon = iconComponents[icon];
  return (
    <BlockLayout layout={layout}>
      <div
        className="flex items-center gap-2 text-slate-700"
        style={resolveTypographyStyle(styleProps)}
      >
        <Icon aria-hidden="true" size={size} />
        {label ? <span>{label}</span> : null}
      </div>
    </BlockLayout>
  );
});

const COLUMN_COUNT_OPTIONS = [
  { label: '1 column', value: 1 },
  { label: '2 columns', value: 2 },
  { label: '3 columns', value: 3 },
  { label: '4 columns', value: 4 },
  { label: '5 columns', value: 5 },
];

const COLUMNS_ALIGN_OPTIONS = [
  { label: 'Top', value: 'start' },
  { label: 'Center', value: 'center' },
  { label: 'Bottom', value: 'end' },
  { label: 'Stretch', value: 'stretch' },
  { label: 'Space between', value: 'between' },
];

const DEFAULT_SECTION_LAYOUT = {
  ...DEFAULT_LAYOUT,
  paddingBox: { mode: 'all' as const, top: 8, right: 8, bottom: 8, left: 8 },
};

const DEFAULT_FORM_LAYOUT = {
  ...DEFAULT_LAYOUT,
  paddingBox: { mode: 'all' as const, top: 24, right: 24, bottom: 24, left: 24 },
};

const BOX_SHADOW_OPTIONS = [
  { label: 'None', value: 'none' },
  { label: 'Small', value: 'sm' },
  { label: 'Medium', value: 'md' },
  { label: 'Large', value: 'lg' },
  { label: 'Extra large', value: 'xl' },
];

/**
 * One slot field per row. Slot fields render nothing in the fields panel, so
 * only the `Rows` number control is visible; the extra fields just register the
 * drop zones for each band.
 */
const COLUMNS_ROW_FIELDS = COLUMNS_ROW_SLOT_KEYS.reduce<
  Record<string, { type: 'slot'; label: string }>
>((fields, key, index) => {
  fields[key] = { type: 'slot', label: `Row ${String(index + 1)}` };
  return fields;
}, {});

const COLUMNS_ROW_DEFAULTS = COLUMNS_ROW_SLOT_KEYS.reduce<Record<string, unknown[]>>(
  (defaults, key) => {
    defaults[key] = [];
    return defaults;
  },
  {}
);

const navLinksItemsField = createRepeaterField<NavLinkItem>({
  label: 'Links',
  defaultItem: { label: 'New link', href: '#section', target: '_self' },
  getSummary: (item) => item.label || 'Link',
  addLabel: 'Add link',
  fields: [
    { type: 'text', key: 'label', label: 'Label' },
    { type: 'text', key: 'href', label: 'URL / Anchor' },
    {
      type: 'select',
      key: 'target',
      label: 'Open link',
      options: [
        { label: 'Same tab', value: '_self' },
        { label: 'New tab', value: '_blank' },
      ],
    },
  ],
});

const accordionItemsField = createRepeaterField<AccordionItem>({
  label: 'Accordion items',
  defaultItem: { number: '', label: 'New item', description: 'Add the answer or supporting copy.' },
  getSummary: (item) =>
    [item.number, item.label]
      .filter((part) => typeof part === 'string' && part.trim())
      .join(' · ') || 'Accordion item',
  addLabel: 'Add item',
  fields: [
    { type: 'text', key: 'number', label: 'Number (optional)' },
    { type: 'text', key: 'label', label: 'Label' },
    { type: 'textarea', key: 'description', label: 'Description' },
  ],
});

const selectOptionsField = createRepeaterField<FormSelectOption>({
  label: 'Options',
  defaultItem: { label: 'New option', value: '' },
  getSummary: (item) => item.label || item.value || 'Option',
  addLabel: 'Add option',
  fields: [
    { type: 'text', key: 'label', label: 'Label' },
    { type: 'text', key: 'value', label: 'Value', placeholder: 'Blank = label' },
  ],
});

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

const REQUIRED_FIELD_OPTIONS = [
  { label: 'Yes', value: true },
  { label: 'No', value: false },
];

const DESCRIPTION_FIELD = {
  type: 'textarea' as const,
  label: 'Description (optional)',
  placeholder: 'Short helper text shown under the field',
};

/**
 * Seeds missing style/content props on read. Existing pages keep their legacy
 * typography while gaining the inspector-visible defaults the renderer uses.
 */
function resolveFormMigrationPatch(
  props: Record<string, unknown>,
  styleDefaults: Record<string, unknown>,
  contentDefaults: Record<string, unknown>,
  options: { includeField?: boolean } = {}
): Record<string, unknown> {
  const contentPatch = Object.fromEntries(
    Object.entries(contentDefaults).filter(([key]) => props[key] === undefined)
  );

  return {
    ...contentPatch,
    ...resolveMissingFormStylePatch(props, styleDefaults),
    ...resolveLegacyFormStylePatch(props, options),
  };
}

/**
 * Shared inspector groups for Input, Select and Textarea. Keeping them together
 * means the three blocks expose the same style controls under the same labels.
 */
function renderFormControlStyleGroups(
  prefix: string,
  fields: Record<string, ReactNode>
): ReactNode {
  return (
    <>
      <StyleGroup label="Label" id={`${prefix}-label`}>
        {fields.labelFontFamily}
        {fields.labelFontSizePx}
        {fields.labelFontWeight}
        {fields.labelColor}
        {fields.labelLetterSpacingPx}
        {fields.labelLineHeight}
      </StyleGroup>
      <StyleGroup label="Field text" id={`${prefix}-text`}>
        {fields.fieldFontFamily}
        {fields.fieldFontSizePx}
        {fields.fieldFontWeight}
        {fields.fieldColor}
        {fields.fieldLetterSpacingPx}
        {fields.fieldLineHeight}
        {fields.placeholderColor}
      </StyleGroup>
      <StyleGroup label="Border & focus" id={`${prefix}-border`}>
        {fields.surfaceColor}
        {fields.surfaceBorderWidth}
        {fields.surfaceBorderStyle}
        {fields.surfaceBorderColor}
        {fields.surfaceRadius}
        {fields.surfaceShadow}
        {fields.focusRingWidth}
        {fields.focusRingColor}
        {fields.focusRingOffset}
      </StyleGroup>
      <StyleGroup label="Description" id={`${prefix}-description`}>
        {fields.descriptionColor}
        {fields.descriptionFontSizePx}
      </StyleGroup>
    </>
  );
}

function renderFormLabelStyleGroups(prefix: string, fields: Record<string, ReactNode>): ReactNode {
  return (
    <>
      <StyleGroup label="Label" id={`${prefix}-label`}>
        {fields.labelFontFamily}
        {fields.labelFontSizePx}
        {fields.labelFontWeight}
        {fields.labelColor}
        {fields.labelLetterSpacingPx}
        {fields.labelLineHeight}
      </StyleGroup>
      <StyleGroup label="Description" id={`${prefix}-description`}>
        {fields.descriptionColor}
        {fields.descriptionFontSizePx}
      </StyleGroup>
    </>
  );
}

/**
 * Section-specific layout field. Kept in `fields` (though not rendered) because
 * the resize overlay enables handles for any block whose layout object exposes
 * `widthPercent`. The visible controls come from `sectionLayoutControl`.
 *
 * Horizontal width comes from `widthMode` plus the percentage the resize handles
 * write, so the shared `layoutField`'s alignment control would fight the page
 * column and is omitted here.
 */
const sectionLayoutField: ObjectField<LayoutFieldProps> = {
  type: 'object',
  label: 'Layout',
  collapsible: false,
  variant: 'flush',
  objectFields: {
    paddingBox: paddingBoxField,
    widthPercent: widthPercentField,
    minHeightPx: {
      type: 'number',
      label: 'Height (px)',
      min: MIN_BLOCK_HEIGHT_PX,
      max: MAX_BLOCK_HEIGHT_PX,
      step: 10,
    },
  },
};

function renderBackgroundLayerFields(fields: Partial<Record<string, ReactNode>>) {
  return (
    <>
      {fields.backgroundImage}
      {fields.backgroundImageOpacity}
      {fields.backgroundPosition}
      {fields.overlayColor}
      {fields.overlayOpacity}
    </>
  );
}

/**
 * Shared Style panel for Section and Navbar. Groups follow how editors think
 * about a box (size, colour, border, placement) rather than CSS property names.
 * Layout comes first because padding, width and height are the controls people
 * reach for most often.
 */
function renderSectionStyleFields(
  fields: Partial<Record<string, ReactNode>>,
  options: { includeAnchor?: boolean } = {}
) {
  return (
    <FieldTab label="Style">
      <FieldGroup label="Layout" id="section-layout" collapsible defaultExpanded>
        <SectionLayoutField />
        {fields.contentWidth}
        {fields.gap}
      </FieldGroup>
      <FieldGroup label="Colours" id="section-colours" collapsible defaultExpanded={false}>
        {fields.background}
        {fields.backgroundColor}
      </FieldGroup>
      <FieldGroup
        label="Background image & overlay"
        id="section-background-layers"
        collapsible
        defaultExpanded={false}
      >
        {renderBackgroundLayerFields(fields)}
      </FieldGroup>
      <FieldGroup label="Border & shadow" id="section-border" collapsible defaultExpanded={false}>
        {fields.borderWidth}
        {fields.borderSides}
        {fields.borderStyle}
        {fields.borderColor}
        {fields.borderRadius}
        {fields.borderRadiusFull}
        {fields.boxShadow}
      </FieldGroup>
      <FieldGroup label="Placement" id="section-placement" collapsible defaultExpanded={false}>
        {fields.position}
        {fields.insetTop}
        {fields.insetRight}
        {fields.insetBottom}
        {fields.insetLeft}
        {fields.zIndex}
      </FieldGroup>
      <FieldGroup label="Responsive" id="section-responsive" collapsible defaultExpanded={false}>
        {fields.responsive}
      </FieldGroup>
      <FieldGroup label="Advanced" id="section-advanced" collapsible defaultExpanded={false}>
        {fields.overflow}
        {options.includeAnchor ? fields.anchorId : null}
      </FieldGroup>
    </FieldTab>
  );
}

/**
 * Shared visibility rules for the Section-style groups. Section and Form use the
 * same fields, so custom colour, border and placement controls hide identically.
 */
function resolveSectionStyleFieldVisibility<TFields extends Record<string, unknown>>(
  props: unknown,
  fields: TFields
): TFields {
  const rawProps = (props ?? {}) as Record<string, unknown>;
  const background = normalizeSectionBackground(rawProps.background);
  const borderWidth = clampSectionBorderWidth(rawProps.borderWidth);
  const position = rawProps.position;
  const hiddenFieldKeys = new Set<string>(hiddenBackgroundLayerKeys(rawProps));

  if (background !== 'custom') hiddenFieldKeys.add('backgroundColor');
  if (borderWidth <= 0) {
    hiddenFieldKeys.add('borderSides');
    hiddenFieldKeys.add('borderStyle');
    hiddenFieldKeys.add('borderColor');
  }
  // Offsets and stacking only do something once the section leaves normal flow.
  if (!position || position === 'static') {
    hiddenFieldKeys.add('insetTop');
    hiddenFieldKeys.add('insetRight');
    hiddenFieldKeys.add('insetBottom');
    hiddenFieldKeys.add('insetLeft');
    hiddenFieldKeys.add('zIndex');
  }

  return Object.fromEntries(
    Object.entries(fields).filter(([key]) => !hiddenFieldKeys.has(key))
  ) as TFields;
}

/**
 * Shared Section styling config, exported so other registered components
 * (Navbar, Features Grid) inherit exactly the same inspector controls.
 */
export const sectionComponentConfig: NonNullable<PuckConfig['components']['SectionBlock']> = {
  label: 'Section',
  fields: {
    anchorId: { type: 'text', label: 'Link target' },
    background: { type: 'select', label: 'Background colour', options: SECTION_BACKGROUND_OPTIONS },
    backgroundColor: { type: 'text', label: 'Custom colour' },
    ...backgroundLayerFields,
    heightMode: { type: 'select', label: 'Height mode', options: SECTION_HEIGHT_MODE_OPTIONS },
    contentWidth: {
      type: 'radio',
      label: 'Content width',
      options: SECTION_CONTENT_WIDTH_OPTIONS,
    },
    borderWidth: {
      type: 'number',
      label: 'Border thickness (px)',
      min: 0,
      max: MAX_SECTION_BORDER_WIDTH,
      step: 1,
    },
    borderStyle: { type: 'select', label: 'Border line', options: SECTION_BORDER_STYLE_OPTIONS },
    borderSides: { type: 'radio', label: 'Border side', options: SECTION_BORDER_SIDE_OPTIONS },
    borderColor: { type: 'text', label: 'Border colour' },
    borderRadius: {
      type: 'number',
      label: 'Corner roundness (px)',
      min: 0,
      max: MAX_SECTION_BORDER_RADIUS,
      step: 1,
    },
    borderRadiusFull: {
      type: 'radio',
      label: 'Make it a pill',
      options: [
        { label: 'No', value: false },
        { label: 'Yes', value: true },
      ],
    },
    boxShadow: { type: 'select', label: 'Shadow', options: BOX_SHADOW_OPTIONS },
    widthMode: {
      type: 'radio',
      label: 'Width',
      options: [
        { label: 'Full width', value: 'fill' },
        { label: 'Fit to content', value: 'fit' },
      ],
    },
    position: {
      type: 'select',
      label: 'Placement',
      options: [
        { label: 'In normal flow', value: 'static' },
        { label: 'Offset from its spot', value: 'relative' },
        { label: 'Sticks while scrolling', value: 'sticky' },
        { label: 'Fixed to the screen', value: 'fixed' },
        { label: 'Free position', value: 'absolute' },
      ],
    },
    insetTop: { type: 'number', label: 'Distance from top (px)' },
    insetRight: { type: 'number', label: 'Distance from right (px)' },
    insetBottom: { type: 'number', label: 'Distance from bottom (px)' },
    insetLeft: { type: 'number', label: 'Distance from left (px)' },
    zIndex: { type: 'number', label: 'Stack order' },
    overflow: {
      type: 'radio',
      label: 'Cut off overflowing content',
      options: [
        { label: 'No', value: 'visible' },
        { label: 'Yes', value: 'hidden' },
      ],
    },
    items: { type: 'slot', label: 'Content' },
    responsive: createResponsiveField({ hide: true, paddingBox: true }),
    layout: sectionLayoutField,
  },
  resolveFields: (data, { fields }) => resolveSectionStyleFieldVisibility(data.props, fields),
  renderFields: ({ fields }) => renderSectionStyleFields(fields, { includeAnchor: true }),
  defaultProps: {
    anchorId: '',
    background: 'none',
    backgroundColor: '',
    backgroundImage: '',
    backgroundImageOpacity: 100,
    backgroundPosition: 'center',
    overlayColor: '',
    overlayOpacity: 50,
    heightMode: 'auto',
    borderWidth: 0,
    borderStyle: 'solid',
    borderSides: 'all',
    borderColor: '',
    borderRadius: 0,
    borderRadiusFull: false,
    boxShadow: 'none',
    contentWidth: 'full',
    widthMode: 'fill',
    position: 'static',
    insetTop: undefined,
    insetRight: undefined,
    insetBottom: undefined,
    insetLeft: undefined,
    zIndex: undefined,
    overflow: 'visible',
    items: [],
    layout: DEFAULT_SECTION_LAYOUT,
  },
  render: (props) => <SectionBlock {...props} />,
};

/**
 * The Navbar reuses the Section styling controls but is a page landmark only:
 * it has no anchor input, so nothing can deep-link to it or clash with another
 * anchor on the page.
 */
const sectionFields = sectionComponentConfig.fields ?? {};
const navbarFields = Object.fromEntries(
  Object.entries(sectionFields).filter(([key]) => key !== 'anchorId')
) as NonNullable<typeof sectionComponentConfig.fields>;

/**
 * Form uses the Section surface fields without the anchor. The slot label is
 * form-specific, but every visual control is the same as Section. The content
 * column is excluded because a form is a panel, not a page band, so the control
 * would have nothing to act on.
 */
const formBaseFields = Object.fromEntries(
  Object.entries(navbarFields).filter(
    ([key]) => key !== 'contentWidth' && !BACKGROUND_LAYER_KEYS.includes(key)
  )
) as typeof navbarFields;

const formFields = {
  ...formBaseFields,
  items: { type: 'slot' as const, label: 'Form fields' },
  gap: {
    type: 'number' as const,
    label: 'Field spacing (px)',
    min: 0,
    max: 64,
    step: 1,
  },
  layout: sectionLayoutField,
};

export const blockComponents: PuckConfig['components'] = {
  Columns: {
    label: 'Columns',
    fields: {
      columnCount: { type: 'select', label: 'Columns', options: COLUMN_COUNT_OPTIONS },
      rows: { type: 'number', label: 'Rows', min: MIN_ROW_COUNT, max: MAX_ROW_COUNT },
      gap: { type: 'number', label: 'Gap (px)', min: 0, max: 64 },
      alignItems: { type: 'select', label: 'Vertical alignment', options: COLUMNS_ALIGN_OPTIONS },
      ...COLUMNS_ROW_FIELDS,
      layout: layoutField,
    },
    defaultProps: {
      columnCount: 2,
      columnRatios: equalColumnRatios(2),
      gap: 16,
      alignItems: 'stretch',
      rows: 1,
      ...COLUMNS_ROW_DEFAULTS,
      layout: DEFAULT_LAYOUT,
    },
    // Migrates the old fixed `col1…col5` layout and the single `items` slot
    // into explicit row bands.
    resolveData: (data, { trigger, changed }) => {
      if (
        shouldSkipMigrationResolve(trigger, changed, [
          'columnCount',
          'columnRatios',
          'items',
          'rows',
          'stackAt',
          ...LEGACY_COLUMN_KEYS,
        ])
      ) {
        return data;
      }
      const rawProps = data.props as unknown as Record<string, unknown>;
      const patch = normalizeColumnsData(rawProps);
      if (!patch) return data;

      const legacyKeys = new Set<string>([...LEGACY_COLUMN_KEYS, 'stackAt']);
      const nextProps: Record<string, unknown> = Object.fromEntries(
        Object.entries(rawProps).filter(([key]) => !legacyKeys.has(key))
      );

      return {
        ...data,
        props: { ...nextProps, ...patch } as unknown as ColumnsProps,
      };
    },
    render: ((props) => <ColumnsBlock {...props} />) satisfies PuckComponent<ColumnsProps>,
  },
  GridBlock: {
    label: 'Grid',
    fields: {
      items: { type: 'slot', label: 'Cards' },
      columns: {
        type: 'select',
        label: 'Cards per row',
        options: [
          { label: '1', value: 1 },
          { label: '2', value: 2 },
          { label: '3', value: 3 },
          { label: '4', value: 4 },
          { label: '5', value: 5 },
        ],
      },
      gap: { type: 'number', label: 'Gap (px)', min: 0, max: 64 },
      responsive: createResponsiveField({ hide: true, columns: true, gap: true }),
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTab label="Style">
        {fields.layout}
        <StyleGroup label="Flow" id="grid-flow">
          {fields.columns}
          {fields.gap}
        </StyleGroup>
        <StyleGroup label="Responsive" id="grid-responsive">
          {fields.responsive}
        </StyleGroup>
      </FieldTab>
    ),
    defaultProps: {
      items: [],
      columns: 3,
      gap: 16,
      layout: DEFAULT_LAYOUT,
    },
    render: ((props) => <GridBlock {...props} />) satisfies PuckComponent<GridBlockProps>,
  },
  NavLinksBlock: {
    label: 'Nav Links',
    fields: {
      items: navLinksItemsField,
      ariaLabel: {
        type: 'text',
        label: 'Accessible name',
        placeholder: 'Navigation',
      },
      direction: {
        type: 'radio',
        label: 'Direction',
        options: [
          { label: 'Horizontal', value: 'row' },
          { label: 'Vertical', value: 'column' },
        ],
      },
      gap: { type: 'number', label: 'Gap (px)', min: 0, max: 64 },
      align: {
        type: 'select',
        label: 'Alignment',
        options: [
          { label: 'Left', value: 'start' },
          { label: 'Center', value: 'center' },
          { label: 'Right', value: 'end' },
        ],
      },
      wrap: {
        type: 'radio',
        label: 'Wrap links',
        options: [
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ],
      },
      size: {
        type: 'select',
        label: 'Size',
        options: [
          { label: 'Small', value: 'sm' },
          { label: 'Medium', value: 'base' },
          { label: 'Large', value: 'lg' },
        ],
      },
      fontFamily: fontFamilyField,
      fontSizePx: fontSizePxField,
      fontWeight: fontWeightField,
      color: textColorField,
      hoverColor: {
        type: 'text',
        label: 'Hover colour',
        placeholder: 'Blank = theme hover',
      },
      letterSpacingPx: letterSpacingField,
      lineHeight: lineHeightField,
      mobileMenu: {
        type: 'radio',
        label: 'Mobile Menu',
        options: [
          { label: 'Off', value: false },
          { label: 'Hamburger', value: true },
        ],
      },
      mobileCtaLabel: {
        type: 'text',
        label: 'Drawer CTA Label',
        placeholder: 'e.g. CONTACT THE FIRM',
      },
      mobileCtaHref: {
        type: 'text',
        label: 'Drawer CTA Link',
        placeholder: '#contact',
      },
      responsive: createResponsiveField({ hide: true, direction: true, gap: true, align: true }),
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        responsive={
          <StyleGroup label="Responsive" id="navlinks-responsive">
            {fields.responsive}
          </StyleGroup>
        }
        content={
          <>
            {fields.items}
            {fields.ariaLabel}
            {fields.mobileMenu}
            {fields.mobileCtaLabel}
            {fields.mobileCtaHref}
          </>
        }
        appearance={
          <>
            <StyleGroup label="Typography" id="navlinks-typography">
              {fields.fontFamily}
              {fields.fontSizePx}
              {fields.fontWeight}
              {fields.color}
              {fields.hoverColor}
              {fields.letterSpacingPx}
              {fields.lineHeight}
            </StyleGroup>
            <StyleGroup label="Flow" id="navlinks-flow">
              {fields.direction}
              {fields.gap}
              {fields.align}
              {fields.wrap}
              {fields.size}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: {
      items: [
        { label: 'Home', href: '#home', target: '_self' },
        { label: 'About', href: '#about', target: '_self' },
        { label: 'Contact', href: '#contact', target: '_self' },
      ],
      direction: 'row',
      gap: 24,
      align: 'start',
      wrap: true,
      size: 'base',
      ariaLabel: 'Navigation',
      color: '',
      hoverColor: '',
      layout: { ...DEFAULT_LAYOUT, fitContent: true },
    },
    render: ((props) => <NavLinksBlock {...props} />) satisfies PuckComponent<NavLinksBlockProps>,
  },
  ColumnBlock: {
    label: 'Box',
    fields: {
      items: { type: 'slot', label: 'Content' },
      gap: { type: 'number', label: 'Gap (px)', min: 0, max: 64 },
      horizontalAlign: {
        type: 'select',
        label: 'Horizontal alignment',
        options: COLUMNS_ALIGN_OPTIONS,
      },
      verticalAlign: {
        type: 'select',
        label: 'Vertical alignment',
        options: COLUMNS_ALIGN_OPTIONS,
      },
      backgroundColor: { type: 'text', label: 'Background colour' },
      borderWidth: { type: 'number', label: 'Border width (px)', min: 0, max: 8 },
      borderColor: { type: 'text', label: 'Border colour' },
      borderRadius: { type: 'number', label: 'Corner radius (px)', min: 0, max: 32 },
      boxShadow: { type: 'select', label: 'Shadow', options: BOX_SHADOW_OPTIONS },
      ...backgroundLayerFields,
      responsive: createResponsiveField({ hide: true, widthPercent: true, gap: true }),
      layout: layoutField,
    },
    resolveFields: (data, { fields }) => {
      const hidden = hiddenBackgroundLayerKeys(data.props);
      return Object.fromEntries(
        Object.entries(fields).filter(([key]) => !hidden.includes(key))
      ) as typeof fields;
    },
    renderFields: ({ fields }) => (
      <FieldTab label="Style">
        {fields.layout}
        <StyleGroup label="Box" id="box-style">
          {fields.gap}
          {fields.horizontalAlign}
          {fields.verticalAlign}
          {fields.backgroundColor}
          {fields.borderWidth}
          {fields.borderColor}
          {fields.borderRadius}
          {fields.boxShadow}
        </StyleGroup>
        <StyleGroup label="Background image & overlay" id="box-background-layers">
          {renderBackgroundLayerFields(fields)}
        </StyleGroup>
        <StyleGroup label="Responsive" id="box-responsive">
          {fields.responsive}
        </StyleGroup>
      </FieldTab>
    ),
    defaultProps: {
      items: [],
      gap: 0,
      horizontalAlign: 'stretch',
      verticalAlign: 'start',
      backgroundColor: '',
      borderWidth: 0,
      borderColor: '',
      borderRadius: 0,
      boxShadow: 'none',
      // New boxes share their Column's row until the collection switches to
      // Custom widths.
      layout: { ...GROWING_BOX_LAYOUT },
    },
    render: ((props) => <ColumnBlock {...props} />) satisfies PuckComponent<ColumnBlockProps>,
  },
  ColumnGroupBlock: {
    label: 'Column',
    fields: {
      items: { type: 'slot', label: 'Boxes' },
      direction: {
        type: 'radio',
        label: 'Direction',
        options: [
          { label: 'Row', value: 'row' },
          { label: 'Column', value: 'column' },
        ],
      },
      justify: {
        type: 'select',
        label: 'Justify',
        options: [
          { label: 'Start', value: 'start' },
          { label: 'Center', value: 'center' },
          { label: 'End', value: 'end' },
          { label: 'Space between', value: 'between' },
        ],
      },
      alignItems: {
        type: 'select',
        label: 'Cross-axis alignment',
        options: COLUMNS_ALIGN_OPTIONS,
      },
      gap: { type: 'number', label: 'Gap (px)', min: 0, max: 64 },
      stackOnMobile: { type: 'radio', label: 'Stack on mobile', options: BOOLEAN_RADIO_OPTIONS },
      responsive: createResponsiveField({ hide: true, direction: true, justify: true, gap: true }),
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTab label="Style">
        {fields.layout}
        <StyleGroup label="Flow" id="column-flow">
          {fields.direction}
          {fields.justify}
          {fields.alignItems}
          {fields.gap}
          {fields.stackOnMobile}
        </StyleGroup>
        <StyleGroup label="Responsive" id="column-responsive">
          {fields.responsive}
        </StyleGroup>
      </FieldTab>
    ),
    defaultProps: {
      // A Column always drops in with one Box so the block is usable straight
      // away and the collection toolbar has something to distribute.
      items: COLUMN_BOX_DEFAULT_ITEMS,
      direction: 'row',
      justify: 'start',
      alignItems: 'stretch',
      gap: 16,
      layout: DEFAULT_LAYOUT,
    },
    render: ((props) => (
      <ColumnGroupBlock {...props} />
    )) satisfies PuckComponent<ColumnGroupBlockProps>,
  },
  SectionBlock: sectionComponentConfig,
  Navbar: {
    ...sectionComponentConfig,
    label: 'Navbar',
    fields: navbarFields,
    renderFields: ({ fields }) => renderSectionStyleFields(fields),
    defaultProps: NAVBAR_DEFAULT_PROPS,
    render: (props) => <SectionBlock {...props} toolbarLabel="Navbar" />,
  },
  DividerBlock: {
    label: 'Divider',
    fields: {
      style: { type: 'select', label: 'Style', options: DIVIDER_STYLE_OPTIONS },
      thicknessPx: { type: 'number', label: 'Thickness (px)', min: 1, max: 8, step: 1 },
      color: { type: 'text', label: 'Colour (blank = theme)' },
      spaceAbovePx: { type: 'number', label: 'Space above (px)', min: 0, max: 120, step: 4 },
      spaceBelowPx: { type: 'number', label: 'Space below (px)', min: 0, max: 120, step: 4 },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        appearance={
          <>
            <StyleGroup label="Line" id="divider-line">
              {fields.style}
              {fields.thicknessPx}
              {fields.color}
            </StyleGroup>
            <StyleGroup label="Spacing" id="divider-spacing">
              {fields.spaceAbovePx}
              {fields.spaceBelowPx}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: { style: 'solid', thicknessPx: 1, color: '', layout: DEFAULT_LAYOUT },
    render: (props) => <DividerBlock {...props} />,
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
      color: textColorField,
      fontFamily: fontFamilyField,
      fontSizePx: fontSizePxField,
      fontWeight: fontWeightField,
      letterSpacingPx: letterSpacingField,
      lineHeight: lineHeightField,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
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
            <StyleGroup label="Typography" id="link-typography">
              {fields.fontFamily}
              {fields.fontSizePx}
              {fields.fontWeight}
              {fields.color}
              {fields.letterSpacingPx}
              {fields.lineHeight}
              {fields.size}
              {fields.align}
            </StyleGroup>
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
  Button: {
    label: 'Button',
    fields: {
      label: { type: 'text', label: 'Label' },
      icon: { type: 'select', label: 'Icon', options: BUTTON_ICON_OPTIONS },
      iconPosition: {
        type: 'radio',
        label: 'Icon position',
        options: BUTTON_ICON_POSITION_OPTIONS,
      },
      action: { type: 'radio', label: 'Action', options: BUTTON_ACTION_OPTIONS },
      href: { type: 'text', label: 'URL', placeholder: 'https://example.com or /page' },
      target: {
        type: 'radio',
        label: 'Open link',
        options: [
          { label: 'Same tab', value: '_self' },
          { label: 'New tab', value: '_blank' },
        ],
      },
      anchorId: { type: 'text', label: 'Anchor ID' },
      variant: { type: 'radio', label: 'Variant', options: BUTTON_VARIANT_OPTIONS },
      color: { type: 'select', label: 'Color', options: BUTTON_COLOR_OPTIONS },
      size: { type: 'radio', label: 'Size', options: BUTTON_SIZE_OPTIONS },
      borderRadius: { type: 'select', label: 'Border radius', options: BUTTON_RADIUS_OPTIONS },
      fullWidth: {
        type: 'radio',
        label: 'Width',
        options: [
          { label: 'Hug content', value: false },
          { label: 'Full width', value: true },
        ],
      },
      align: { type: 'radio', label: 'Alignment', options: ALIGN_OPTIONS },
      fontSizePx: fontSizePxField,
      fontWeight: fontWeightField,
      letterSpacingPx: letterSpacingField,
      textColor: textColorField,
      backgroundColor: surfaceColorField,
      layout: fitContentLayoutField,
    },
    resolveFields: (data, { fields }) => {
      const action = data.props.action;
      const hiddenFieldKeys =
        action === 'link'
          ? ['anchorId']
          : action === 'anchor'
            ? ['href', 'target']
            : ['href', 'target', 'anchorId'];

      return Object.fromEntries(
        Object.entries(fields).filter(([key]) => !hiddenFieldKeys.includes(key))
      ) as typeof fields;
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.label}
            {fields.icon}
            {fields.iconPosition}
            {fields.action}
            {fields.href}
            {fields.target}
            {fields.anchorId}
          </>
        }
        appearance={
          <>
            <StyleGroup label="Typography" id="button-typography">
              {fields.fontSizePx}
              {fields.fontWeight}
              {fields.letterSpacingPx}
              {fields.textColor}
            </StyleGroup>
            <StyleGroup label="Appearance" id="button-appearance">
              {fields.variant}
              {fields.color}
              {fields.size}
              {fields.borderRadius}
              {fields.fullWidth}
              {fields.backgroundColor}
              {fields.align}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: {
      label: 'Button',
      icon: '',
      iconPosition: 'end',
      variant: 'solid',
      color: 'primary',
      size: 'md',
      borderRadius: 'md',
      fullWidth: false,
      align: 'left',
      action: 'none',
      href: '',
      target: '_self',
      anchorId: '',
      // Fit blocks hug their content and are not width-resizable.
      layout: { ...DEFAULT_LAYOUT, fitContent: true },
    },
    resolveData: (data, { trigger, changed }) => {
      if (
        shouldSkipMigrationResolve(trigger, changed, [
          'variant',
          'color',
          'size',
          'borderRadius',
          'icon',
          'iconPosition',
          'fullWidth',
          'action',
          'href',
          'target',
        ])
      ) {
        return data;
      }
      const rawProps = data.props as unknown as Record<string, unknown>;
      const patch = normalizeButtonProps(rawProps);
      if (Object.keys(patch).length === 0) return data;

      return {
        ...data,
        props: { ...rawProps, ...patch } as unknown as ButtonProps,
      };
    },
    render: (props) => <ButtonBlock {...props} />,
  },
  ImageBoxBlock: {
    label: 'Image Box',
    fields: {
      imageUrl: { type: 'text', label: 'Image URL' },
      alt: { type: 'text', label: 'Alt text' },
      imageOpacity: opacityField('Image opacity (%)'),
      overlayColor: overlayColorField,
      overlayOpacity: opacityField('Overlay opacity (%)'),
      ...surfaceStyleFields,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.imageUrl}
            {fields.alt}
          </>
        }
        appearance={
          <>
            <StyleGroup label="Opacity & overlay" id="imagebox-tint">
              {fields.imageOpacity}
              {fields.overlayColor}
              {fields.overlayOpacity}
            </StyleGroup>
            <StyleGroup label="Frame" id="imagebox-frame">
              {fields.surfaceColor}
              {fields.surfaceBorderWidth}
              {fields.surfaceBorderStyle}
              {fields.surfaceBorderColor}
              {fields.surfaceRadius}
              {fields.surfaceShadow}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: {
      imageUrl: '',
      alt: '',
      aspectRatio: '1/1',
      layout: DEFAULT_MEDIA_BLOCK_LAYOUT,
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
          { label: 'Scale', value: 'scale' },
          { label: 'Map pin', value: 'map-pin' },
          { label: 'Clock', value: 'clock' },
          { label: 'Quote', value: 'quote' },
        ],
      },
      label: { type: 'text', label: 'Label' },
      size: { type: 'number', label: 'Size (px)', min: 12, max: 128 },
      ...typographyStyleFields,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.icon}
            {fields.label}
          </>
        }
        appearance={
          <>
            <StyleGroup label="Size" id="icon-size">
              {fields.size}
            </StyleGroup>
            <StyleGroup label="Typography" id="icon-typography">
              {fields.fontFamily}
              {fields.fontSizePx}
              {fields.fontWeight}
              {fields.textColor}
              {fields.letterSpacingPx}
              {fields.lineHeight}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: { icon: 'star', label: 'Icon label', size: 32, layout: DEFAULT_LAYOUT },
    render: (props: IconBlockProps) => <IconBlockView {...props} />,
  },
  FormBlock: {
    label: 'Form',
    fields: formFields,
    resolveFields: (data, { fields }) => resolveSectionStyleFieldVisibility(data.props, fields),
    renderFields: ({ fields }) => renderSectionStyleFields(fields, { includeAnchor: false }),
    defaultProps: {
      background: 'surface',
      backgroundColor: '',
      heightMode: 'auto',
      borderWidth: 1,
      borderStyle: 'solid',
      borderColor: 'var(--color-line, #d4d4d8)',
      borderRadius: 8,
      borderRadiusFull: false,
      boxShadow: 'sm',
      widthMode: 'fill',
      position: 'static',
      insetTop: undefined,
      insetRight: undefined,
      insetBottom: undefined,
      insetLeft: undefined,
      zIndex: undefined,
      overflow: 'visible',
      gap: 16,
      items: FORM_DEFAULT_ITEMS,
      layout: DEFAULT_FORM_LAYOUT,
    },
    render: (props) => <FormBlockView {...props} />,
  },
  FormInputBlock: {
    label: 'Input',
    fields: {
      label: { type: 'text', label: 'Label' },
      name: {
        type: 'text',
        label: 'Field name',
        placeholder: 'Auto from the label, e.g. email',
      },
      placeholder: { type: 'text', label: 'Placeholder' },
      type: { type: 'select', label: 'Field type', options: FORM_FIELD_TYPE_OPTIONS },
      required: { type: 'radio', label: 'Required', options: REQUIRED_FIELD_OPTIONS },
      description: DESCRIPTION_FIELD,
      ...formLabelStyleFields,
      ...formFieldTextStyleFields,
      ...surfaceStyleFields,
      ...formFocusRingFields,
      ...formDescriptionStyleFields,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.label}
            {fields.name}
            {fields.placeholder}
            {fields.type}
            {fields.required}
            {fields.description}
          </>
        }
        appearance={renderFormControlStyleGroups('form-input', fields)}
      />
    ),
    defaultProps: {
      label: 'Name',
      name: '',
      placeholder: 'Enter a value',
      type: 'text',
      required: false,
      description: '',
      ...FORM_FIELD_STYLE_DEFAULTS,
      layout: DEFAULT_LAYOUT,
    },
    resolveData: (data, { trigger, changed }) => {
      if (
        shouldSkipMigrationResolve(trigger, changed, [
          ...Object.keys(FORM_FIELD_STYLE_DEFAULTS),
          'description',
          'required',
          'type',
          'name',
          'label',
          'placeholder',
        ])
      ) {
        return data;
      }
      const rawProps = data.props as unknown as Record<string, unknown>;
      const patch = resolveFormMigrationPatch(rawProps, FORM_FIELD_STYLE_DEFAULTS, {
        description: '',
        required: false,
      });
      if (Object.keys(patch).length === 0) return data;
      return {
        ...data,
        props: { ...rawProps, ...patch } as unknown as FormInputBlockProps,
      };
    },
    render: (props) => <FormInputBlock {...props} />,
  },
  FormTextareaBlock: {
    label: 'Textarea',
    fields: {
      label: { type: 'text', label: 'Label' },
      name: {
        type: 'text',
        label: 'Field name',
        placeholder: 'Auto from the label, e.g. message',
      },
      placeholder: { type: 'text', label: 'Placeholder' },
      rows: { type: 'number', label: 'Rows', min: 2, max: 12 },
      required: { type: 'radio', label: 'Required', options: REQUIRED_FIELD_OPTIONS },
      description: DESCRIPTION_FIELD,
      ...formLabelStyleFields,
      ...formFieldTextStyleFields,
      ...surfaceStyleFields,
      ...formFocusRingFields,
      ...formDescriptionStyleFields,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.label}
            {fields.name}
            {fields.placeholder}
            {fields.rows}
            {fields.required}
            {fields.description}
          </>
        }
        appearance={renderFormControlStyleGroups('form-textarea', fields)}
      />
    ),
    defaultProps: {
      label: 'Message',
      name: '',
      placeholder: 'Enter a message',
      rows: 4,
      required: false,
      description: '',
      ...FORM_FIELD_STYLE_DEFAULTS,
      layout: DEFAULT_LAYOUT,
    },
    resolveData: (data, { trigger, changed }) => {
      if (
        shouldSkipMigrationResolve(trigger, changed, [
          ...Object.keys(FORM_FIELD_STYLE_DEFAULTS),
          'description',
          'required',
          'name',
          'label',
          'placeholder',
          'rows',
        ])
      ) {
        return data;
      }
      const rawProps = data.props as unknown as Record<string, unknown>;
      const patch = resolveFormMigrationPatch(rawProps, FORM_FIELD_STYLE_DEFAULTS, {
        description: '',
        required: false,
      });
      if (Object.keys(patch).length === 0) return data;
      return {
        ...data,
        props: { ...rawProps, ...patch } as unknown as FormTextareaBlockProps,
      };
    },
    render: (props) => <FormTextareaBlock {...props} />,
  },
  FormSelectBlock: {
    label: 'Select',
    fields: {
      label: { type: 'text', label: 'Label' },
      name: {
        type: 'text',
        label: 'Field name',
        placeholder: 'Auto from the label, e.g. subject',
      },
      placeholder: { type: 'text', label: 'Placeholder' },
      options: selectOptionsField,
      required: { type: 'radio', label: 'Required', options: REQUIRED_FIELD_OPTIONS },
      description: DESCRIPTION_FIELD,
      ...formLabelStyleFields,
      ...formFieldTextStyleFields,
      ...surfaceStyleFields,
      ...formFocusRingFields,
      ...formDescriptionStyleFields,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.label}
            {fields.name}
            {fields.placeholder}
            {fields.options}
            {fields.required}
            {fields.description}
          </>
        }
        appearance={renderFormControlStyleGroups('form-select', fields)}
      />
    ),
    defaultProps: {
      label: 'Choose an option',
      name: '',
      placeholder: 'Select an option',
      options: [
        { label: 'First option', value: 'first-option' },
        { label: 'Second option', value: 'second-option' },
      ],
      required: false,
      description: '',
      ...FORM_FIELD_STYLE_DEFAULTS,
      layout: DEFAULT_LAYOUT,
    },
    resolveData: (data, { trigger, changed }) => {
      if (
        shouldSkipMigrationResolve(trigger, changed, [
          ...Object.keys(FORM_FIELD_STYLE_DEFAULTS),
          'description',
          'required',
          'options',
          'name',
          'label',
          'placeholder',
        ])
      ) {
        return data;
      }
      const rawProps = data.props as unknown as Record<string, unknown>;
      const normalizedOptions = resolveFormSelectOptions(rawProps.options);
      const optionsPatch =
        normalizedOptions === rawProps.options ||
        JSON.stringify(normalizedOptions) === JSON.stringify(rawProps.options)
          ? {}
          : { options: normalizedOptions };
      const patch = {
        ...resolveFormMigrationPatch(rawProps, FORM_FIELD_STYLE_DEFAULTS, {
          description: '',
          required: false,
        }),
        ...optionsPatch,
      };
      if (Object.keys(patch).length === 0) return data;
      return {
        ...data,
        props: { ...rawProps, ...patch } as unknown as FormSelectBlockProps,
      };
    },
    render: (props) => <FormSelectBlock {...props} />,
  },
  FormButtonBlock: {
    label: 'Submit button',
    fields: {
      label: { type: 'text', label: 'Label' },
      icon: { type: 'select', label: 'Icon', options: BUTTON_ICON_OPTIONS },
      iconPosition: {
        type: 'radio',
        label: 'Icon position',
        options: BUTTON_ICON_POSITION_OPTIONS,
      },
      variant: { type: 'radio', label: 'Variant', options: BUTTON_VARIANT_OPTIONS },
      color: { type: 'select', label: 'Color', options: BUTTON_COLOR_OPTIONS },
      size: { type: 'radio', label: 'Size', options: BUTTON_SIZE_OPTIONS },
      borderRadius: { type: 'select', label: 'Border radius', options: BUTTON_RADIUS_OPTIONS },
      fullWidth: {
        type: 'radio',
        label: 'Width',
        options: [
          { label: 'Hug content', value: false },
          { label: 'Full width', value: true },
        ],
      },
      align: { type: 'radio', label: 'Alignment', options: ALIGN_OPTIONS },
      fontSizePx: fontSizePxField,
      fontWeight: fontWeightField,
      letterSpacingPx: letterSpacingField,
      textColor: textColorField,
      backgroundColor: surfaceColorField,
      ...createFormButtonActionFields(),
      successMessage: {
        type: 'text',
        label: 'Success message',
        placeholder: 'Thank you for your submission.',
      },
      errorMessage: {
        type: 'text',
        label: 'Error message',
        placeholder: 'Unable to submit form. Please try again.',
      },
      layout: fitContentLayoutField,
    },
    resolveFields: (data, { fields }) =>
      resolveFormButtonActionFields(fields, data.props.submitMode),
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.label}
            {fields.icon}
            {fields.iconPosition}
            {fields.submitMode}
            {fields.actionType}
            {fields.redirectUrl}
            {fields.successMessage}
            {fields.errorMessage}
          </>
        }
        appearance={
          <>
            <StyleGroup label="Typography" id="submit-typography">
              {fields.fontSizePx}
              {fields.fontWeight}
              {fields.letterSpacingPx}
              {fields.textColor}
            </StyleGroup>
            <StyleGroup label="Appearance" id="submit-appearance">
              {fields.variant}
              {fields.color}
              {fields.size}
              {fields.borderRadius}
              {fields.fullWidth}
              {fields.backgroundColor}
              {fields.align}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: {
      label: 'Submit',
      icon: '',
      iconPosition: 'end',
      variant: 'solid',
      color: 'primary',
      size: 'md',
      borderRadius: 'md',
      fullWidth: false,
      align: 'left',
      submitMode: 'action',
      actionType: 'contact',
      redirectUrl: '',
      successMessage: '',
      errorMessage: '',
      layout: { ...DEFAULT_LAYOUT, fitContent: true },
    },
    // Dropping the old `type` dropdown turns every saved node into a real submit.
    resolveData: (data, { trigger, changed }) => {
      if (
        shouldSkipMigrationResolve(trigger, changed, [
          'type',
          'variant',
          'color',
          'size',
          'borderRadius',
          'icon',
          'iconPosition',
          'fullWidth',
          'submitMode',
          'actionType',
          'redirectUrl',
        ])
      ) {
        return data;
      }
      const rawProps = data.props as unknown as Record<string, unknown>;
      const patch = normalizeSubmitButtonProps(rawProps);
      const hasLegacyType = 'type' in rawProps;
      if (Object.keys(patch).length === 0 && !hasLegacyType) return data;
      const nextProps = Object.fromEntries(
        Object.entries(rawProps).filter(([key]) => key !== 'type')
      );
      return {
        ...data,
        props: { ...nextProps, ...patch } as unknown as FormButtonBlockProps,
      };
    },
    render: (props) => <SubmitButtonBlock {...props} />,
  },
  FormLabelBlock: {
    label: 'Label',
    fields: {
      text: { type: 'text', label: 'Label text' },
      description: DESCRIPTION_FIELD,
      required: { type: 'radio', label: 'Required marker', options: REQUIRED_FIELD_OPTIONS },
      align: { type: 'radio', label: 'Alignment', options: ALIGN_OPTIONS },
      ...formLabelStyleFields,
      ...formDescriptionStyleFields,
      layout: fitContentLayoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.text}
            {fields.description}
            {fields.required}
            {fields.align}
          </>
        }
        appearance={renderFormLabelStyleGroups('form-label', fields)}
      />
    ),
    defaultProps: {
      text: 'Field label',
      description: '',
      required: false,
      align: 'left',
      ...FORM_LABEL_STYLE_DEFAULTS,
      layout: { ...DEFAULT_LAYOUT, fitContent: true, align: 'left' },
    },
    resolveData: (data, { trigger, changed }) => {
      if (
        shouldSkipMigrationResolve(trigger, changed, [
          ...Object.keys(FORM_LABEL_STYLE_DEFAULTS),
          'description',
          'required',
          'align',
          'text',
        ])
      ) {
        return data;
      }
      const rawProps = data.props as unknown as Record<string, unknown>;
      const patch = resolveFormMigrationPatch(
        rawProps,
        FORM_LABEL_STYLE_DEFAULTS,
        { description: '', required: false, align: 'left' },
        { includeField: false }
      );
      if (Object.keys(patch).length === 0) return data;
      return {
        ...data,
        props: { ...rawProps, ...patch } as unknown as FormLabelBlockProps,
      };
    },
    render: (props) => <FormLabelBlock {...props} />,
  },
  FormCheckboxBlock: {
    label: 'Checkbox (legacy)',
    fields: {
      label: { type: 'text', label: 'Label' },
      name: {
        type: 'text',
        label: 'Field name',
        placeholder: 'Auto from the label, e.g. consent',
      },
      checked: {
        type: 'radio',
        label: 'Checked by default',
        options: [
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ],
      },
      ...typographyStyleFields,
      layout: fitContentLayoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.label}
            {fields.name}
            {fields.checked}
          </>
        }
        appearance={
          <StyleGroup label="Typography" id="checkbox-typography">
            {fields.fontFamily}
            {fields.fontSizePx}
            {fields.fontWeight}
            {fields.textColor}
            {fields.letterSpacingPx}
            {fields.lineHeight}
          </StyleGroup>
        }
      />
    ),
    defaultProps: {
      label: 'I agree',
      name: '',
      checked: false,
      layout: { ...DEFAULT_LAYOUT, fitContent: true },
    },
    render: ({ label, name, checked, layout, ...styleProps }: FormCheckboxBlockProps) => (
      <BlockLayout layout={layout}>
        <label
          className="flex items-center gap-2 text-sm text-slate-700"
          style={resolveTypographyStyle(styleProps)}
        >
          <input
            name={resolveFieldName(name, label, 'consent')}
            type="checkbox"
            defaultChecked={checked}
          />
          <span>{label}</span>
        </label>
      </BlockLayout>
    ),
  },
  FormRadioBlock: {
    label: 'Radio (legacy)',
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
      ...typographyStyleFields,
      layout: fitContentLayoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.label}
            {fields.name}
            {fields.value}
            {fields.checked}
          </>
        }
        appearance={
          <StyleGroup label="Typography" id="radio-typography">
            {fields.fontFamily}
            {fields.fontSizePx}
            {fields.fontWeight}
            {fields.textColor}
            {fields.letterSpacingPx}
            {fields.lineHeight}
          </StyleGroup>
        }
      />
    ),
    defaultProps: {
      label: 'Option',
      name: 'options',
      value: 'option',
      checked: false,
      layout: { ...DEFAULT_LAYOUT, fitContent: true },
    },
    render: ({ label, name, value, checked, layout, ...styleProps }: FormRadioBlockProps) => (
      <BlockLayout layout={layout}>
        <label
          className="flex items-center gap-2 text-sm text-slate-700"
          style={resolveTypographyStyle(styleProps)}
        >
          <input type="radio" name={name} value={value} defaultChecked={checked} />
          <span>{label}</span>
        </label>
      </BlockLayout>
    ),
  },
  LogoBlock: {
    label: 'Logo',
    fields: {
      text: { type: 'text', label: 'Text' },
      textColor: textColorField,
      imageUrl: createMediaUploadField({ label: 'Logo image', mediaType: 'image' }),
      alt: { type: 'text', label: 'Image alt text' },
      href: { type: 'text', label: 'Link URL / Anchor', placeholder: '/, #home, https://...' },
      target: {
        type: 'radio',
        label: 'Open link',
        options: [
          { label: 'Same tab', value: '_self' },
          { label: 'New tab', value: '_blank' },
        ],
      },
      heightPx: { type: 'number', label: 'Image height (px)', min: 8, max: 96, step: 1 },
      layout: fitContentLayoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.text}
            {fields.imageUrl}
            {fields.alt}
            {fields.href}
            {fields.target}
          </>
        }
        appearance={
          <StyleGroup label="Style" id="logo-style">
            {fields.textColor}
            {fields.heightPx}
          </StyleGroup>
        }
      />
    ),
    defaultProps: {
      text: 'Brand',
      imageUrl: '',
      alt: '',
      href: '/',
      target: '_self',
      heightPx: 32,
      layout: { ...DEFAULT_LAYOUT, fitContent: true },
    },
    render: ((props) => <LogoBlock {...props} />) satisfies PuckComponent<LogoBlockProps>,
  },
  NavbarBlock: {
    // Legacy monolithic navbar kept registered so pages created before the
    // primitive-based Navbar preset still render. Hidden from the palette.
    label: 'Navbar (legacy)',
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
    label: 'Accordion Item',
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
    label: 'Accordion',
    fields: {
      items: accordionItemsField,
      allowMultipleOpen: {
        type: 'radio',
        label: 'Open mode',
        options: [
          { label: 'Single', value: false },
          { label: 'Multiple', value: true },
        ],
      },
      expandIcon: {
        type: 'select',
        label: 'Expand icon',
        options: [
          { label: 'Chevron', value: 'chevron' },
          { label: 'Plus / minus', value: 'plus-minus' },
          { label: 'Arrow', value: 'arrow' },
        ],
      },
      defaultOpenIndex: { type: 'number', label: 'Default open index', min: -1 },
      titleColor: { type: 'text', label: 'Title colour', placeholder: 'Blank = slate' },
      bodyColor: { type: 'text', label: 'Body colour', placeholder: 'Blank = muted slate' },
      iconColor: { type: 'text', label: 'Icon colour', placeholder: 'Blank = title colour' },
      numberColor: { type: 'text', label: 'Number colour', placeholder: 'Blank = icon colour' },
      dividerColor: { type: 'text', label: 'Divider colour', placeholder: 'Blank = slate line' },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.items}
            {fields.defaultOpenIndex}
          </>
        }
        appearance={
          <>
            <StyleGroup label="Appearance" id="accordion-appearance">
              {fields.allowMultipleOpen}
              {fields.expandIcon}
            </StyleGroup>
            <StyleGroup label="Colours" id="accordion-colours" defaultExpanded={false}>
              {fields.titleColor}
              {fields.bodyColor}
              {fields.iconColor}
              {fields.numberColor}
              {fields.dividerColor}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: {
      items: [
        { number: '', label: 'First question', description: 'First answer.' },
        { number: '', label: 'Second question', description: 'Second answer.' },
      ],
      allowMultipleOpen: false,
      expandIcon: 'chevron',
      defaultOpenIndex: -1,
      titleColor: '',
      bodyColor: '',
      iconColor: '',
      numberColor: '',
      dividerColor: '',
      layout: DEFAULT_LAYOUT,
    },
    render: (props) => <AccordionBlock {...props} />,
  },
  /**
   * Internal preset blocks of the feature presets: the card grid and one card
   * for Features Grid, the row list and one row for Features Split. All four
   * stay out of the palettes and are only composed inside their preset.
   */
  FeatureCards: {
    label: 'Feature cards',
    fields: {
      items: { type: 'slot', label: 'Cards', allow: ['FeatureCard'] },
    },
    // The slot has no inspector UI of its own, so the panel lists the cards and
    // dispatches add / duplicate / reorder / delete against the live tree.
    renderFields: () => (
      <SlotBlockListField
        label="Cards"
        componentType="FeatureCard"
        itemNoun="card"
        itemLabel="Card"
      />
    ),
    defaultProps: {
      items: [],
    },
    render: ((props) => <FeatureCards {...props} />) satisfies PuckComponent<FeatureCardsProps>,
  },
  FeatureCard: {
    label: 'Feature card',
    fields: {
      icon: {
        type: 'select',
        label: 'Icon',
        options: FEATURE_ICON_OPTIONS,
      },
      items: { type: 'slot', label: 'Card text', allow: ['Text'] },
    },
    defaultProps: FEATURE_CARD_DEFAULT_PROPS,
    render: ((props) => <FeatureCard {...props} />) satisfies PuckComponent<FeatureCardProps>,
  },
  FeatureHighlightList: {
    label: 'Feature rows',
    fields: {
      items: { type: 'slot', label: 'Rows', allow: ['FeatureHighlight'] },
      variant: {
        type: 'radio',
        label: 'Row style',
        options: [
          { label: 'Framed', value: 'framed' },
          { label: 'Inline check', value: 'inline' },
        ],
      },
    },
    renderFields: () => (
      <SlotBlockListField
        label="Rows"
        componentType="FeatureHighlight"
        itemNoun="row"
        itemLabel="Row"
      />
    ),
    defaultProps: {
      items: [],
      variant: 'framed',
    },
    render: ((props) => (
      <FeatureHighlightList {...props} />
    )) satisfies PuckComponent<FeatureHighlightListProps>,
  },
  FeatureHighlight: {
    label: 'Feature row',
    fields: {
      icon: {
        type: 'select',
        label: 'Icon',
        options: FEATURE_ICON_OPTIONS,
      },
      items: { type: 'slot', label: 'Row text', allow: ['Text'] },
    },
    defaultProps: FEATURE_HIGHLIGHT_DEFAULT_PROPS,
    render: ((props) => (
      <FeatureHighlight {...props} />
    )) satisfies PuckComponent<FeatureHighlightProps>,
  },
  /**
   * Internal preset blocks of the Team preset: the carousel track and one card.
   * Both stay out of the palettes and are only composed inside Team.
   */
  TeamRoster: {
    label: 'Team carousel',
    // Inline so the roster is the section's direct child. Puck otherwise wraps
    // it in a plain `div`, which shrinks to content inside a centred section
    // and collapses the scroll track.
    inline: true,
    fields: {
      items: { type: 'slot', label: 'Members', allow: ['TeamMember'] },
    },
    // The slot has no inspector UI of its own, so the panel lists the members and
    // dispatches add / duplicate / reorder / delete against the live tree.
    renderFields: () => (
      <SlotBlockListField
        label="Members"
        componentType="TeamMember"
        itemNoun="member"
        itemLabel="Member"
        summarySlot="name"
      />
    ),
    defaultProps: {
      items: [],
    },
    render: ((props) => <TeamRoster {...props} />) satisfies PuckComponent<TeamRosterProps>,
  },
  TeamMember: {
    label: 'Team member',
    // The card is the carousel's flex item. Without `inline` Puck wraps it in
    // its own `div`, and that wrapper — not the card — becomes the flex item,
    // so the per-view width classes on the card never apply and every card is
    // squeezed to a quarter of the track.
    inline: true,
    fields: {
      imageUrl: createMediaUploadField({ label: 'Portrait', mediaType: 'image' }),
      alt: { type: 'text', label: 'Alt text' },
      name: { type: 'slot', label: 'Name', allow: ['Text'] },
      role: { type: 'slot', label: 'Role', allow: ['Text'] },
      bio: { type: 'slot', label: 'Bio', allow: ['Text'] },
    },
    defaultProps: TEAM_MEMBER_DEFAULT_PROPS,
    render: ((props) => <TeamMember {...props} />) satisfies PuckComponent<TeamMemberProps>,
  },
};
