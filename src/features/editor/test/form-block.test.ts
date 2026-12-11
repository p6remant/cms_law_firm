import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type CSSProperties } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { FORM_DEFAULT_ITEMS } from '@/features/editor/config/form-preset.ts';
import { FormBlockView } from '@/features/editor/components/blocks/FormBlockView.tsx';
import type { LayoutFieldProps } from '@/features/editor/types.ts';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const blockComponents = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/config/block-components.tsx'),
  'utf8'
);
const formTypes = readFileSync(resolve(cmsRootDir, 'src/features/editor/types.ts'), 'utf8');
const formBlockView = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/components/blocks/FormBlockView.tsx'),
  'utf8'
);

type SlotNode = {
  type?: string;
  props?: Record<string, unknown>;
};

const nodes = FORM_DEFAULT_ITEMS as unknown as SlotNode[];

const publicPuck = {
  isEditing: false,
  dragRef: null,
  metadata: {},
  renderDropZone: () => null,
} as unknown as PuckContext;

function TestSlot({ className, style }: { className?: string; style?: CSSProperties }) {
  return createElement('div', { className, style }, 'form-content');
}

void describe('default form preset', () => {
  void it('starts with a complete contact form in order', () => {
    assert.deepEqual(
      nodes.map((node) => node.type),
      [
        'FormInputBlock',
        'FormInputBlock',
        'FormSelectBlock',
        'FormTextareaBlock',
        'FormButtonBlock',
      ]
    );

    const [name, email, topic, message, submit] = nodes.map((node) => node.props ?? {});
    assert.ok(name);
    assert.ok(email);
    assert.ok(topic);
    assert.ok(message);
    assert.ok(submit);

    assert.equal(name.label, 'Name');
    assert.equal(name.name, 'name');
    assert.equal(name.type, 'text');
    assert.equal(name.required, true);

    assert.equal(email.label, 'Email');
    assert.equal(email.name, 'email');
    assert.equal(email.type, 'email');
    assert.equal(email.required, true);

    assert.equal(topic.label, 'Topic');
    assert.equal(topic.name, 'topic');
    assert.deepEqual(topic.options, [
      { label: 'General enquiry', value: 'general-enquiry' },
      { label: 'Support', value: 'support' },
    ]);

    assert.equal(message.label, 'Message');
    assert.equal(message.name, 'message');
    assert.equal(message.rows, 4);
    assert.equal(message.required, true);

    assert.equal(submit.label, 'Submit');
    assert.equal(submit.actionType, 'contact');
    assert.equal(submit.submitMode, 'action');

    for (const node of nodes) {
      assert.ok(node.props?.layout, `${node.type ?? 'block'} should have a layout`);
    }
  });

  void it('wires the preset into the Form block without an anchor', () => {
    assert.match(blockComponents, /const formFields = \{[\s\S]*?\.\.\.formBaseFields/);
    assert.match(
      blockComponents,
      /const formBaseFields = Object\.fromEntries\([\s\S]*?key !== 'contentWidth'/
    );
    assert.match(blockComponents, /FormBlock: \{[\s\S]*?fields: formFields/);
    assert.match(blockComponents, /items: FORM_DEFAULT_ITEMS/);
    assert.match(blockComponents, /gap: 16/);
    assert.match(blockComponents, /label: 'Field spacing \(px\)'/);
    assert.match(blockComponents, /renderSectionStyleFields\(fields, \{ includeAnchor: false \}\)/);
    assert.match(blockComponents, /resolveSectionStyleFieldVisibility\(data\.props, fields\)/);
    assert.match(formTypes, /FormBlockProps[\s\S]*?Omit<SectionBlockProps,[^>]*'anchorId'/);
  });

  void it('reuses the Section toolbar without the anchor control', () => {
    assert.match(formBlockView, /SectionBlockToolbar/);
    assert.match(formBlockView, /showAnchor=\{false\}/);
    assert.match(formBlockView, /showContentAlign=\{false\}/);
    assert.match(formBlockView, /label="Form"/);
  });
});

void describe('published form surface', () => {
  void it('renders the card background, padding, border and alignment', () => {
    const markup = renderToStaticMarkup(
      createElement(FormBlockView, {
        items: TestSlot as unknown as SlotComponent,
        puck: publicPuck,
        background: 'surface',
        borderWidth: 1,
        borderStyle: 'solid',
        borderColor: '#d4d4d8',
        borderRadius: 8,
        boxShadow: 'sm',
        gap: 24,
        widthMode: 'fill',
        heightMode: 'auto',
        layout: {
          paddingBox: { mode: 'all' as const, top: 24, right: 24, bottom: 24, left: 24 },
        } satisfies LayoutFieldProps,
      })
    );

    assert.match(markup, /<form/);
    assert.match(markup, /aria-label="Form"/);
    assert.match(markup, /bg-surface/);
    assert.match(markup, /cms-form-shell/);
    assert.doesNotMatch(markup, /space-y-4/);
    assert.match(markup, /cms-form-fields/);
    assert.match(markup, /gap:24px/);
    assert.match(markup, /form-content/);
    assert.match(markup, /padding-top:24px/);
    assert.match(markup, /padding-left:24px/);
    assert.match(markup, /border-width:1px/);
    assert.match(markup, /border-radius:8px/);
    assert.match(markup, /box-shadow:/);
    assert.doesNotMatch(markup, /anchor/i);
  });
});
