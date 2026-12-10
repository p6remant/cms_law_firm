import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isLayoutResizableComponent } from '../utils/layout-utils.ts';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const read = (relativePath: string) => readFileSync(resolve(cmsRootDir, relativePath), 'utf8');

const blockComponents = read('src/features/editor/config/block-components.tsx');
const layoutFieldSource = read('src/features/editor/components/SectionLayoutField.tsx');
const inspectorCss = read('src/features/editor/styles/inspector.css');
const indexCss = read('src/index.css');

void describe('section layout field', () => {
  void it('exposes a width percentage so the resize handles mount', () => {
    assert.match(blockComponents, /widthPercent: widthPercentField/);
    assert.match(blockComponents, /paddingBox: paddingBoxField/);
    assert.match(blockComponents, /minHeightPx: \{/);
  });

  void it('is reported as resizable by the shared layout check', () => {
    const fields = {
      layout: {
        type: 'object',
        objectFields: {
          paddingBox: { type: 'custom' },
          widthPercent: { type: 'number' },
          minHeightPx: { type: 'number' },
        },
      },
    };

    assert.equal(
      isLayoutResizableComponent(fields as unknown as Record<string, unknown>, {
        type: 'SectionBlock',
        props: { id: 'section-1', layout: {} },
      }),
      true
    );
  });

  void it('puts the Layout group before every other group', () => {
    const layoutIndex = blockComponents.indexOf('<FieldGroup label="Layout"');
    const coloursIndex = blockComponents.indexOf('<FieldGroup label="Colours"');

    assert.ok(layoutIndex > -1, 'expected a Layout group');
    assert.ok(coloursIndex > -1, 'expected a Colours group');
    assert.ok(layoutIndex < coloursIndex, 'Layout must render before Colours');
    assert.match(blockComponents, /<FieldGroup label="Layout"[\s\S]*?<SectionLayoutField \/>/);
  });

  void it('edits padding, width and height together', () => {
    assert.match(layoutFieldSource, /<PaddingBoxEditor/);
    assert.match(layoutFieldSource, /Width \(%\)/);
    assert.match(layoutFieldSource, /Height \(px\)/);
    assert.match(layoutFieldSource, /update\(\{ widthMode:/);
    assert.match(layoutFieldSource, /updateLayout\(\{ paddingBox:/);
    assert.match(layoutFieldSource, /updateLayout\(\{ widthPercent:/);
  });

  void it('seeds or clears the pixel height when the mode changes', () => {
    assert.match(layoutFieldSource, /DEFAULT_SECTION_MIN_HEIGHT_PX/);
    assert.match(layoutFieldSource, /withoutMinHeight/);
  });
});

void describe('inspector accordion styling', () => {
  void it('renders collapsible groups as full-width headers', () => {
    assert.match(inspectorCss, /_FieldGroup-toggle_/);
    assert.match(inspectorCss, /min-height: 36px/);
    assert.match(inspectorCss, /border-bottom: 1px solid #e2e8f0/);
    assert.match(inspectorCss, /background-color: #f8fafc/);
  });

  void it('zeroes the inherited header insets so a collapsed label stays centred', () => {
    // Puck pads the toggle from `--_puck-field-group-inset-*` (16px in a rows
    // list) and `--_puck-field-group-collapsed-flush-inset-bottom`, which pushed
    // a collapsed label to the top of its 36px row.
    assert.match(inspectorCss, /--_puck-field-group-inset-top: 0px/);
    assert.match(inspectorCss, /--_puck-field-group-inset-bottom: 0px/);
    assert.match(inspectorCss, /--_puck-field-group-collapsed-flush-inset-bottom: 0px/);
    assert.match(
      inspectorCss,
      /_FieldGroup--collapsed_'\]\s*>\s*\[class\*='_FieldGroup-toggle_'\][\s\S]*?padding-bottom: 0/
    );
  });

  void it('pins the chevron to the far right of the header', () => {
    assert.match(inspectorCss, /_Input-labelEndIcon_/);
    assert.match(inspectorCss, /margin-inline-start: auto/);
    assert.match(inspectorCss, /margin-inline-end: 0/);
    assert.doesNotMatch(inspectorCss, /order: -1/);
    // The flex header shrink-wraps Puck's unstyled label wrapper, so the chevron
    // would sit beside the text instead of at the edge.
    assert.match(inspectorCss, /_FieldGroup-toggle_'\] > div:has\(> \[class\*='_Input-label_'\]\)/);
    assert.match(inspectorCss, /flex: 1 1 auto/);
  });

  void it('hides the field-type label icons but keeps the disclosure chevron', () => {
    // Puck's per-type icons (Type, Hash, ChevronDown, EllipsisVertical) all live
    // in `_Input-labelIcon_`; the accordion chevron is a separate element.
    assert.match(inspectorCss, /_Input-labelIcon_'\] \{\s*display: none;/);
    assert.match(inspectorCss, /_Input-labelEndIcon_/);
  });
});

void describe('cell height alignment', () => {
  void it('lets a cell with a stored height centre its content', () => {
    assert.match(indexCss, /\.cms-cell-frame \{\s*display: flex;\s*flex-direction: column;/);
    assert.match(indexCss, /\.cms-cell-frame > \.cms-cell-content \{\s*flex: 1 1 auto;/);
  });
});

void describe('section drop placeholder', () => {
  void it('keeps only a dotted outline', () => {
    assert.match(indexCss, /\.cms-section-slot:empty \{[\s\S]*?background: transparent !important/);
    assert.match(indexCss, /\.cms-section-slot:empty \{[\s\S]*?outline-style: dotted !important/);
  });
});
