import type { ReactNode } from 'react';
import type { PuckComponent, TextField } from '@puckeditor/core';
import { FieldTabs } from '@/features/editor/components/FieldTabs';
import { StyleGroup } from '@/features/editor/components/StyleGroup';
import { BOOLEAN_RADIO_OPTIONS, DEFAULT_LAYOUT, layoutField } from './field-options.ts';
import { createRepeaterField } from './repeater-field.tsx';
import { fontFamilyField, typographyStyleFields } from './style-fields.ts';
import {
  TAB_SLOT_KEYS,
  type CarouselBlockProps,
  type MarqueeItem,
  type MarqueeBlockProps,
  type OrbitBlockProps,
  type OrbitItem,
  type ProgressBarBlockProps,
  type PuckConfig,
  type TabItem,
  type TabsBlockProps,
} from '../types.ts';
import { CarouselBlock } from '@/editor-kit/blocks/carousel/CarouselBlock';
import { MarqueeBlock } from '@/editor-kit/blocks/marquee/MarqueeBlock';
import { OrbitBlock } from '@/editor-kit/blocks/orbit/OrbitBlock';
import { ProgressBarBlock } from '@/editor-kit/blocks/progress-bar/ProgressBarBlock';
import { TabsBlock } from '@/editor-kit/blocks/tabs/TabsBlock';

function colorField(label: string): TextField {
  return { type: 'text', label, placeholder: 'Blank = theme, e.g. #111827' };
}

function renderTypographyFields(fields: Partial<Record<string, ReactNode>>) {
  return (
    <>
      {fields.fontFamily}
      {fields.fontSizePx}
      {fields.fontWeight}
      {fields.textColor}
      {fields.letterSpacingPx}
      {fields.lineHeight}
    </>
  );
}

const tabsField = createRepeaterField<TabItem>({
  label: 'Tabs',
  defaultItem: { label: 'New tab', description: '' },
  getSummary: (item) => item.label || 'Tab',
  addLabel: 'Add tab',
  fields: [
    { type: 'text', key: 'label', label: 'Label' },
    { type: 'textarea', key: 'description', label: 'Intro (optional)' },
  ],
});

const marqueeItemsField = createRepeaterField<MarqueeItem>({
  label: 'Items',
  defaultItem: { number: '', text: 'New item' },
  getSummary: (item) =>
    [item.number, item.text]
      .filter((part) => typeof part === 'string' && part.trim())
      .join(' · ') || 'Item',
  addLabel: 'Add item',
  fields: [
    { type: 'text', key: 'number', label: 'Number (optional)' },
    { type: 'text', key: 'text', label: 'Text' },
  ],
});

const orbitItemsField = createRepeaterField<OrbitItem>({
  label: 'Items',
  defaultItem: { number: '', label: 'New item', href: '#' },
  getSummary: (item) => [item.number, item.label].filter(Boolean).join(' · ') || 'Item',
  addLabel: 'Add item',
  fields: [
    { type: 'text', key: 'number', label: 'Number' },
    { type: 'text', key: 'label', label: 'Label' },
    { type: 'text', key: 'href', label: 'Link' },
  ],
});

/** Interactive blocks the templates need that have no primitive equivalent. */
export const widgetComponents: PuckConfig['components'] = {
  CarouselBlock: {
    label: 'Carousel',
    fields: {
      items: { type: 'slot', label: 'Cards' },
      perView: {
        type: 'select',
        label: 'Cards per view (desktop)',
        options: [1, 2, 3, 4].map((value) => ({ label: String(value), value })),
      },
      gap: { type: 'number', label: 'Gap (px)', min: 0, max: 64 },
      autoplayMs: { type: 'number', label: 'Autoplay (ms, 0 = off)', min: 0, step: 500 },
      showArrows: { type: 'radio', label: 'Arrows', options: BOOLEAN_RADIO_OPTIONS },
      showDots: { type: 'radio', label: 'Dots', options: BOOLEAN_RADIO_OPTIONS },
      controlsColor: colorField('Controls colour'),
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        appearance={
          <>
            <StyleGroup label="Slides" id="carousel-slides" defaultExpanded>
              {fields.perView}
              {fields.gap}
              {fields.autoplayMs}
            </StyleGroup>
            <StyleGroup label="Controls" id="carousel-controls">
              {fields.showArrows}
              {fields.showDots}
              {fields.controlsColor}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: {
      items: [],
      perView: 3,
      gap: 24,
      autoplayMs: 0,
      showArrows: true,
      showDots: true,
      controlsColor: '',
      layout: DEFAULT_LAYOUT,
    },
    render: ((props) => <CarouselBlock {...props} />) satisfies PuckComponent<CarouselBlockProps>,
  },
  TabsBlock: {
    label: 'Tabs',
    fields: {
      tabs: tabsField,
      ...Object.fromEntries(
        TAB_SLOT_KEYS.map((key, index) => [
          key,
          { type: 'slot' as const, label: `Tab ${String(index + 1)}` },
        ])
      ),
      orientation: {
        type: 'radio',
        label: 'Tab position',
        options: [
          { label: 'Top', value: 'horizontal' },
          { label: 'Side', value: 'vertical' },
        ],
      },
      listHeading: { type: 'text', label: 'List heading (side tabs)' },
      descriptionHeading: { type: 'text', label: 'Description heading (side tabs)' },
      fontFamily: { ...fontFamilyField, label: 'Tab font' },
      activeColor: colorField('Active tab colour'),
      textColor: colorField('Text colour'),
      lineColor: colorField('Line colour'),
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.tabs}
            {fields.listHeading}
            {fields.descriptionHeading}
          </>
        }
        appearance={
          <StyleGroup label="Tabs" id="tabs-style" defaultExpanded>
            {fields.orientation}
            {fields.fontFamily}
            {fields.activeColor}
            {fields.textColor}
            {fields.lineColor}
          </StyleGroup>
        }
      />
    ),
    defaultProps: {
      tabs: [{ label: 'First tab' }, { label: 'Second tab' }],
      ...Object.fromEntries(TAB_SLOT_KEYS.map((key) => [key, []])),
      orientation: 'horizontal',
      listHeading: '',
      descriptionHeading: '',
      fontFamily: '',
      activeColor: '',
      textColor: '',
      lineColor: '',
      layout: DEFAULT_LAYOUT,
    },
    render: ((props) => <TabsBlock {...props} />) satisfies PuckComponent<TabsBlockProps>,
  },
  MarqueeBlock: {
    label: 'Marquee',
    fields: {
      items: marqueeItemsField,
      separator: { type: 'text', label: 'Separator' },
      durationSeconds: { type: 'number', label: 'Loop duration (s)', min: 5, max: 120 },
      textTransform: {
        type: 'radio',
        label: 'Case',
        options: [
          { label: 'As typed', value: 'none' },
          { label: 'Uppercase', value: 'uppercase' },
        ],
      },
      ...typographyStyleFields,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.items}
            {fields.separator}
          </>
        }
        appearance={
          <>
            <StyleGroup label="Motion" id="marquee-motion" defaultExpanded>
              {fields.durationSeconds}
            </StyleGroup>
            <StyleGroup label="Typography" id="marquee-typography">
              {renderTypographyFields(fields)}
              {fields.textTransform}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: {
      items: [{ text: 'First item' }, { text: 'Second item' }, { text: 'Third item' }],
      separator: '·',
      durationSeconds: 38,
      textTransform: 'none',
      layout: DEFAULT_LAYOUT,
    },
    render: ((props) => <MarqueeBlock {...props} />) satisfies PuckComponent<MarqueeBlockProps>,
  },
  ProgressBarBlock: {
    label: 'Progress Bar',
    fields: {
      label: { type: 'text', label: 'Label' },
      percent: { type: 'number', label: 'Value (%)', min: 0, max: 100 },
      showValue: { type: 'radio', label: 'Show value', options: BOOLEAN_RADIO_OPTIONS },
      heightPx: { type: 'number', label: 'Bar height (px)', min: 1, max: 32 },
      barColor: colorField('Bar colour'),
      trackColor: colorField('Track colour'),
      ...typographyStyleFields,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.label}
            {fields.percent}
            {fields.showValue}
          </>
        }
        appearance={
          <>
            <StyleGroup label="Bar" id="progress-bar" defaultExpanded>
              {fields.heightPx}
              {fields.barColor}
              {fields.trackColor}
            </StyleGroup>
            <StyleGroup label="Typography" id="progress-typography">
              {renderTypographyFields(fields)}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: {
      label: 'Skill',
      percent: 80,
      showValue: true,
      heightPx: 6,
      barColor: '',
      trackColor: '',
      layout: DEFAULT_LAYOUT,
    },
    render: ((props) => (
      <ProgressBarBlock {...props} />
    )) satisfies PuckComponent<ProgressBarBlockProps>,
  },
  OrbitBlock: {
    label: 'Orbit',
    fields: {
      centerEyebrow: { type: 'text', label: 'Centre eyebrow' },
      centerLabel: { type: 'textarea', label: 'Centre label' },
      centerHref: { type: 'text', label: 'Centre link' },
      items: orbitItemsField,
      visibleCount: { type: 'number', label: 'Items on ring', min: 3, max: 8 },
      rotateIntervalMs: { type: 'number', label: 'Rotate every (ms, 0 = off)', min: 0, step: 200 },
      fontFamily: { ...fontFamilyField, label: 'Label font' },
      accentColor: colorField('Accent colour'),
      textColor: colorField('Text colour'),
      surfaceColor: colorField('Card colour'),
      lineColor: colorField('Line colour'),
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        layout={fields.layout}
        content={
          <>
            {fields.centerEyebrow}
            {fields.centerLabel}
            {fields.centerHref}
            {fields.items}
          </>
        }
        appearance={
          <>
            <StyleGroup label="Ring" id="orbit-ring" defaultExpanded>
              {fields.visibleCount}
              {fields.rotateIntervalMs}
              {fields.fontFamily}
            </StyleGroup>
            <StyleGroup label="Colours" id="orbit-colours">
              {fields.accentColor}
              {fields.textColor}
              {fields.surfaceColor}
              {fields.lineColor}
            </StyleGroup>
          </>
        }
      />
    ),
    defaultProps: {
      centerEyebrow: 'Our firm',
      centerLabel: 'Practice\nAreas',
      centerHref: '#',
      items: [
        { number: '01', label: 'Corporate', href: '#' },
        { number: '02', label: 'Civil', href: '#' },
        { number: '03', label: 'Criminal', href: '#' },
        { number: '04', label: 'Family', href: '#' },
        { number: '05', label: 'Property', href: '#' },
      ],
      visibleCount: 5,
      rotateIntervalMs: 0,
      fontFamily: '',
      accentColor: '',
      textColor: '',
      surfaceColor: '',
      lineColor: '',
      layout: DEFAULT_LAYOUT,
    },
    render: ((props) => <OrbitBlock {...props} />) satisfies PuckComponent<OrbitBlockProps>,
  },
};
