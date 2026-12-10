import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveSurfaceStyle, resolveTypographyStyle } from '../utils/style-utils.ts';
import { surfaceStyleFields, typographyStyleFields } from '../config/style-fields.ts';
import { StyleGroup } from '../components/StyleGroup.tsx';

const currentDir = dirname(fileURLToPath(import.meta.url));
const read = (path: string) => readFileSync(resolve(currentDir, '../../../../', path), 'utf8');

const fieldTabs = read('src/features/editor/components/FieldTabs.tsx');
const blockComponents = read('src/features/editor/config/block-components.tsx');
const puckConfig = read('src/features/editor/config/puck-config.tsx');

void describe('typography style', () => {
  void it('returns nothing when no control is set', () => {
    assert.deepEqual(resolveTypographyStyle({}), {});
    assert.deepEqual(resolveTypographyStyle({ fontFamily: '  ', color: ' ' }), {});
  });

  void it('maps every control to inline CSS', () => {
    const style = resolveTypographyStyle({
      fontFamily: ' Georgia, serif ',
      fontSizePx: 22.4,
      fontWeight: 650,
      textColor: ' #123456 ',
      letterSpacingPx: 1.5,
      lineHeight: 1.4,
    });

    assert.equal(style.fontFamily, 'Georgia, serif');
    assert.equal(style.fontSize, '22px');
    assert.equal(style.fontWeight, 700);
    assert.equal(style.color, '#123456');
    assert.equal(style.letterSpacing, '1.5px');
    assert.equal(style.lineHeight, 1.4);
  });

  void it('prefers textColor over the legacy color prop', () => {
    assert.equal(
      resolveTypographyStyle({ color: '#111111', textColor: '#222222' }).color,
      '#222222'
    );
    assert.equal(resolveTypographyStyle({ color: '#111111' }).color, '#111111');
  });

  void it('clamps out-of-range values instead of dropping them', () => {
    const style = resolveTypographyStyle({
      fontSizePx: 9999,
      fontWeight: 100,
      letterSpacingPx: 99,
      lineHeight: 9,
    });

    assert.equal(style.fontSize, '200px');
    assert.equal(style.fontWeight, 300);
    assert.equal(style.letterSpacing, '12px');
    assert.equal(style.lineHeight, 3);
  });
});

void describe('surface style', () => {
  void it('returns nothing when no control is set', () => {
    assert.deepEqual(resolveSurfaceStyle({}), {});
  });

  void it('only paints a border when a width is set', () => {
    assert.deepEqual(resolveSurfaceStyle({ surfaceBorderColor: '#000000' }), {});

    const style = resolveSurfaceStyle({
      surfaceBorderWidth: 2,
      surfaceBorderStyle: 'dashed',
      surfaceBorderColor: '#334155',
    });

    assert.equal(style.borderWidth, '2px');
    assert.equal(style.borderStyle, 'dashed');
    assert.equal(style.borderColor, '#334155');
  });

  void it('falls back to currentColor for a blank border colour', () => {
    const style = resolveSurfaceStyle({ surfaceBorderWidth: 1 });
    assert.equal(style.borderColor, 'currentColor');
    assert.equal(style.borderStyle, 'solid');
  });

  void it('clamps the radius and resolves the shadow token', () => {
    const style = resolveSurfaceStyle({ surfaceRadius: 400, surfaceShadow: 'lg' });
    assert.equal(style.borderRadius, '64px');
    assert.equal(style.boxShadow, '0 18px 48px rgb(15 23 42 / 0.18)');

    assert.deepEqual(resolveSurfaceStyle({ surfaceShadow: 'nope' }), {});
  });
});

void describe('shared style fields', () => {
  void it('exposes the six typography controls', () => {
    assert.deepEqual(Object.keys(typographyStyleFields).sort(), [
      'fontFamily',
      'fontSizePx',
      'fontWeight',
      'letterSpacingPx',
      'lineHeight',
      'textColor',
    ]);
  });

  void it('exposes the six frame controls', () => {
    assert.deepEqual(Object.keys(surfaceStyleFields).sort(), [
      'surfaceBorderColor',
      'surfaceBorderStyle',
      'surfaceBorderWidth',
      'surfaceColor',
      'surfaceRadius',
      'surfaceShadow',
    ]);
  });
});

void describe('style tab layout order', () => {
  void it('renders the layout group before the appearance fields', () => {
    const layoutIndex = fieldTabs.indexOf('{layout}');
    const appearanceIndex = fieldTabs.indexOf('{appearance}');

    assert.ok(layoutIndex > 0);
    assert.ok(appearanceIndex > layoutIndex);
  });

  void it('opens only the layout group by default', () => {
    // Every other Style group starts collapsed, so a block with six groups does
    // not open as a wall of controls.
    const styleGroup = read('src/features/editor/components/StyleGroup.tsx');
    assert.match(styleGroup, /defaultExpanded = false/);
    assert.match(blockComponents, /label="Colours"[\s\S]*?defaultExpanded=\{false\}/);
    assert.match(blockComponents, /label="Border & shadow"[\s\S]*?defaultExpanded=\{false\}/);
    // The layout object field is the one group that starts open.
    assert.match(read('src/features/editor/config/field-options.ts'), /defaultExpanded: true/);
  });

  void it('renders a style group collapsed on first paint', () => {
    const markup = renderToStaticMarkup(
      createElement(
        StyleGroup,
        { label: 'Media', id: 'probe-media' },
        createElement('span', null, 'content')
      )
    );

    assert.match(markup, /aria-expanded="false"/);
    assert.match(markup, /_FieldGroup--collapsed_/);
  });

  void it('passes layout to FieldTabs for every block that has one', () => {
    const calls = [...blockComponents.matchAll(/<FieldTabs[\s\S]*?(?:\/>|<\/FieldTabs>)/g)].map(
      ([match]) => match
    );
    assert.ok(calls.length > 0);

    for (const call of calls) {
      assert.match(call, /layout=\{fields\.layout\}/);
    }
  });
});

void describe('palette style coverage', () => {
  const paletteBlocks = [
    'DividerBlock',
    'Space',
    'Text',
    'LinkBlock',
    'NavLinksBlock',
    'Button',
    'ImageBoxBlock',
    'VideoUpload',
    'Map',
    'IconBlock',
    'FormBlock',
    'FormInputBlock',
    'FormTextareaBlock',
    'FormSelectBlock',
    'FormButtonBlock',
    'FormLabelBlock',
    'Navbar',
    'AccordionGroupBlock',
    'Flex',
    'ColumnGroupBlock',
  ];

  void it('gives every palette block a layout field', () => {
    for (const block of paletteBlocks) {
      const pattern = new RegExp(`\\n  ${block}: \\{[\\s\\S]*?\\n    fields: \\{[\\s\\S]*?layout:`);
      assert.match(blockComponents + puckConfig, pattern, `${block} has no layout field`);
    }
  });

  void it('wires inline label editing and the select options shortcut', () => {
    const fieldShell = read('src/features/editor/components/blocks/FormFieldShell.tsx');
    const selectBlock = read('src/features/editor/components/blocks/FormSelectBlock.tsx');

    assert.match(fieldShell, /InlineTextEditor/);
    assert.match(fieldShell, /useBlockDoubleClick\(rootRef, beginLabelEdit\)/);
    assert.match(fieldShell, /labelPropKey/);
    assert.match(selectBlock, /FormSelectOptionsButton/);
    assert.match(selectBlock, /resolveFormSelectOptions\(options\)/);
  });

  void it('gives the text and media blocks their style controls', () => {
    assert.match(blockComponents, /FormInputBlock: \{[\s\S]*?\.\.\.formLabelStyleFields/);
    assert.match(blockComponents, /FormInputBlock: \{[\s\S]*?\.\.\.formFieldTextStyleFields/);
    assert.match(blockComponents, /FormInputBlock: \{[\s\S]*?\.\.\.surfaceStyleFields/);
    assert.match(blockComponents, /FormInputBlock: \{[\s\S]*?\.\.\.formFocusRingFields/);
    assert.match(blockComponents, /const selectOptionsField = createRepeaterField/);
    assert.match(blockComponents, /FormSelectBlock: \{[\s\S]*?options: selectOptionsField/);
    assert.match(blockComponents, /NavLinksBlock: \{[\s\S]*?fontWeight: fontWeightField/);
    assert.match(blockComponents, /ImageBoxBlock: \{[\s\S]*?\.\.\.surfaceStyleFields/);
    assert.match(puckConfig, /VideoUpload: \{[\s\S]*?\.\.\.surfaceStyleFields/);
    assert.match(puckConfig, /Map: \{[\s\S]*?\.\.\.surfaceStyleFields/);
    assert.match(puckConfig, /Text: \{[\s\S]*?fontWeight: fontWeightField/);
  });
});
