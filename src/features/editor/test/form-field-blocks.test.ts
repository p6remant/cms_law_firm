import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { FormBlockView } from '@/features/editor/components/blocks/FormBlockView.tsx';
import { InlineTextEditor } from '@/features/editor/components/InlineTextEditor.tsx';
import { FormInputBlock } from '@/features/editor/components/blocks/FormInputBlock.tsx';
import { FormLabelBlock } from '@/features/editor/components/blocks/FormLabelBlock.tsx';
import { FormSelectBlock } from '@/features/editor/components/blocks/FormSelectBlock.tsx';
import { FormTextareaBlock } from '@/features/editor/components/blocks/FormTextareaBlock.tsx';
import type { LayoutFieldProps } from '@/features/editor/types.ts';
import {
  FORM_FIELD_DEFAULTS,
  FORM_FIELD_STYLE_DEFAULTS,
  FORM_LABEL_STYLE_DEFAULTS,
  parseFormOptions,
  resolveFormBorderPreset,
  resolveFormControlStyle,
  resolveFormFieldTextStyle,
  resolveFormLabelSizePreset,
  resolveFormGap,
  resolveFormLabelStyle,
  resolveFormRadiusPreset,
  resolveFormRingPreset,
  resolveFormSelectOptions,
  resolveLegacyFormStylePatch,
} from '@/features/editor/utils/form-style-utils.ts';

const layout: LayoutFieldProps = { padding: '0px' };
const publicPuck = {
  isEditing: false,
  dragRef: null,
  metadata: {},
  renderDropZone: () => null,
} as unknown as PuckContext;

const fieldProps = {
  ...FORM_FIELD_STYLE_DEFAULTS,
  layout,
};

void describe('form style resolver', () => {
  void it('applies the default label scale and theme colours', () => {
    const style = resolveFormLabelStyle({});

    assert.equal(style.fontSize, '14px');
    assert.equal(style.fontWeight, 500);
    assert.equal(style.color, FORM_FIELD_DEFAULTS.labelColor);
    assert.equal(style.lineHeight, 1.4);
  });

  void it('applies default, zeroed and overridden control chrome', () => {
    const readVars = (value: unknown) => value as Record<string, string | number>;

    const defaults = resolveFormControlStyle({}, 'input');
    assert.equal(defaults.className, 'cms-form-control cms-form-control--input');
    assert.equal(readVars(defaults.style)['--cms-field-border-width'], '1px');
    assert.equal(readVars(defaults.style)['--cms-field-radius'], '8px');
    assert.equal(readVars(defaults.style)['--cms-field-ring-width'], '2px');

    const none = resolveFormControlStyle(
      { surfaceBorderWidth: 0, surfaceRadius: 0, focusRingWidth: 0 },
      'select'
    );
    assert.equal(readVars(none.style)['--cms-field-border-width'], '0px');
    assert.equal(readVars(none.style)['--cms-field-radius'], '0px');
    assert.equal(readVars(none.style)['--cms-field-ring-width'], '0px');

    const styled = resolveFormControlStyle(
      {
        surfaceBorderWidth: 2,
        surfaceBorderStyle: 'dashed',
        surfaceBorderColor: '#111111',
        surfaceRadius: 16,
        focusRingWidth: 3,
        focusRingColor: '#ff0000',
        focusRingOffset: 2,
      },
      'textarea'
    );
    assert.equal(readVars(styled.style)['--cms-field-border-width'], '2px');
    assert.equal(readVars(styled.style)['--cms-field-border-style'], 'dashed');
    assert.equal(readVars(styled.style)['--cms-field-border-color'], '#111111');
    assert.equal(readVars(styled.style)['--cms-field-radius'], '16px');
    assert.equal(readVars(styled.style)['--cms-field-ring-width'], '3px');
    assert.equal(readVars(styled.style)['--cms-field-ring-color'], '#ff0000');
    assert.equal(readVars(styled.style)['--cms-field-ring-offset'], '2px');
  });

  void it('maps legacy typography into both label and field groups', () => {
    const patch = resolveLegacyFormStylePatch({
      fontFamily: 'Georgia, serif',
      fontSizePx: 16,
      fontWeight: 600,
      textColor: '#111111',
      letterSpacingPx: 0.5,
      lineHeight: 1.6,
    });

    assert.deepEqual(patch, {
      labelFontFamily: 'Georgia, serif',
      fieldFontFamily: 'Georgia, serif',
      labelFontSizePx: 16,
      fieldFontSizePx: 16,
      labelFontWeight: 600,
      fieldFontWeight: 600,
      labelColor: '#111111',
      fieldColor: '#111111',
      labelLetterSpacingPx: 0.5,
      fieldLetterSpacingPx: 0.5,
      labelLineHeight: 1.6,
      fieldLineHeight: 1.6,
    });
  });

  void it('keeps explicit split values when migrating legacy props', () => {
    const patch = resolveLegacyFormStylePatch(
      { fontSizePx: 16, labelFontSizePx: 12, fieldFontSizePx: 18 },
      { includeField: false }
    );

    assert.equal('labelFontSizePx' in patch, false);
    assert.equal('fieldFontSizePx' in patch, false);
  });

  void it('resolves the toolbar presets', () => {
    assert.equal(resolveFormBorderPreset({ surfaceBorderWidth: 1 }), 'hairline');
    assert.equal(resolveFormBorderPreset({ surfaceBorderWidth: 0 }), 'none');
    assert.equal(resolveFormBorderPreset({ surfaceBorderWidth: 4 }), 'custom');
    assert.equal(resolveFormRadiusPreset({ surfaceRadius: 8 }), 'medium');
    assert.equal(resolveFormRadiusPreset({ surfaceRadius: 0 }), 'none');
    assert.equal(resolveFormRingPreset({ focusRingWidth: 3 }), 'strong');
    assert.equal(resolveFormRingPreset({ focusRingWidth: 0 }), 'none');
    assert.equal(resolveFormLabelSizePreset(14), 'medium');
    assert.equal(resolveFormLabelSizePreset(20), 'custom');
  });

  void it('parses option lines with optional pipe values', () => {
    assert.deepEqual(parseFormOptions('First\nSecond|second\n\n Third | 3 \nFourth|'), [
      { label: 'First', value: 'First' },
      { label: 'Second', value: 'second' },
      { label: 'Third', value: '3' },
      { label: 'Fourth', value: 'Fourth' },
    ]);
  });

  void it('normalizes select option arrays and legacy line strings', () => {
    assert.deepEqual(resolveFormSelectOptions('General\nSupport|support\nBlank|'), [
      { label: 'General', value: 'General' },
      { label: 'Support', value: 'support' },
      { label: 'Blank', value: 'Blank' },
    ]);

    assert.deepEqual(
      resolveFormSelectOptions([
        { label: ' A ', value: '' },
        { label: '', value: 'b' },
        { label: '', value: '' },
      ]),
      [
        { label: 'A', value: 'A' },
        { label: 'b', value: 'b' },
      ]
    );

    assert.deepEqual(resolveFormSelectOptions(null), []);
  });

  void it('clamps the form field gap', () => {
    assert.equal(resolveFormGap(undefined), 16);
    assert.equal(resolveFormGap(24.4), 24);
    assert.equal(resolveFormGap(-4), 0);
    assert.equal(resolveFormGap(999), 64);
    assert.equal(resolveFormGap('28'), 16);
  });
});

void describe('form primitive rendering', () => {
  void it('renders an associated input, required state and helper text', () => {
    const markup = renderToStaticMarkup(
      createElement(FormInputBlock, {
        ...fieldProps,
        id: 'input-1',
        puck: publicPuck,
        label: 'Email address',
        name: '',
        placeholder: 'you@example.com',
        type: 'email',
        required: true,
        description: 'We reply within one business day.',
      })
    );

    assert.match(markup, /<label[^>]*for="input-1-control"/);
    assert.match(markup, /id="input-1-control"/);
    assert.match(markup, /name="email"/);
    assert.match(markup, /type="email"/);
    assert.match(markup, /required/);
    assert.match(markup, /aria-required="true"/);
    assert.match(markup, /aria-describedby="input-1-description"/);
    assert.match(markup, /We reply within one business day\./);
    assert.match(markup, /cms-form-control--input/);
    assert.match(markup, /--cms-field-ring-width:2px/);
  });

  void it('renders a textarea with rows and a select with placeholder options', () => {
    const textarea = renderToStaticMarkup(
      createElement(FormTextareaBlock, {
        ...fieldProps,
        id: 'message-1',
        puck: publicPuck,
        label: 'Message',
        name: 'message',
        placeholder: 'Enter a message',
        rows: 6,
        required: false,
        description: '',
      })
    );
    assert.match(textarea, /<textarea[^>]*rows="6"/);
    assert.match(textarea, /cms-form-control--textarea/);

    const select = renderToStaticMarkup(
      createElement(FormSelectBlock, {
        ...fieldProps,
        id: 'topic-1',
        puck: publicPuck,
        label: 'Topic',
        name: 'topic',
        placeholder: 'Choose a topic',
        options: [
          { label: 'General', value: 'general' },
          { label: 'Support', value: 'support' },
        ],
        required: true,
        description: '',
      })
    );
    assert.match(select, /cms-form-control--select/);
    assert.match(select, /<option value="" disabled=""(?: selected="")?>Choose a topic<\/option>/);
    assert.match(select, /<option value="general">General<\/option>/);
    assert.match(select, /<option value="support">Support<\/option>/);
  });

  void it('renders the standalone label as a span, not an unbound label', () => {
    const markup = renderToStaticMarkup(
      createElement(FormLabelBlock, {
        ...FORM_LABEL_STYLE_DEFAULTS,
        id: 'label-1',
        puck: publicPuck,
        text: 'Contact details',
        description: 'Tell us how to reach you.',
        required: true,
        align: 'center',
        layout,
      })
    );

    assert.match(markup, /<span[^>]*class="cms-form-label"/);
    assert.doesNotMatch(markup, /<label/);
    assert.match(markup, /Contact details/);
    assert.match(markup, /Tell us how to reach you\./);
    assert.match(markup, /data-align="center"/);
  });

  void it('renders the inline label editor as a plain-text textbox', () => {
    const markup = renderToStaticMarkup(
      createElement(InlineTextEditor, {
        value: 'Email address',
        ariaLabel: 'Field label',
        placeholder: 'Label',
        onCommit: () => undefined,
        onCancel: () => undefined,
      })
    );

    assert.match(markup, /contenteditable="true"/i);
    assert.match(markup, /role="textbox"/);
    assert.match(markup, /aria-label="Field label"/);
    assert.match(markup, /data-placeholder="Label"/);
    assert.match(markup, /cms-inline-label-editor/);
  });

  void it('renders the form slot in published output', () => {
    const markup = renderToStaticMarkup(
      createElement(FormBlockView, {
        items: (() => createElement('span', null, 'form-content')) as unknown as SlotComponent,
        puck: publicPuck,
      })
    );

    assert.match(markup, /<form/);
    assert.match(markup, /form-content/);
  });

  void it('uses the field text scale independently from the label', () => {
    const labelStyle = resolveFormLabelStyle({ labelFontSizePx: 18, labelColor: '#123456' });
    const fieldStyle = resolveFormFieldTextStyle({ fieldFontSizePx: 13, fieldColor: '#654321' });

    assert.equal(labelStyle.fontSize, '18px');
    assert.equal(labelStyle.color, '#123456');
    assert.equal(fieldStyle.fontSize, '13px');
    assert.equal(fieldStyle.color, '#654321');
  });
});
