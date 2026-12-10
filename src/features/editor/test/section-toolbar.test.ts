import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const source = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/components/blocks/SectionBlockToolbar.tsx'),
  'utf8'
);

void describe('section toolbar', () => {
  void it('offers left, centre and right content alignment', () => {
    assert.match(source, /aria-label="Content alignment"/);
    assert.match(source, /value: 'start', label: 'Left'/);
    assert.match(source, /value: 'center', label: 'Center'/);
    assert.match(source, /value: 'end', label: 'Right'/);
    assert.match(source, /onChange\(\{ contentAlign:/);
  });

  void it('no longer ships the float preset', () => {
    assert.doesNotMatch(source, /Make this section a floating bottom-right container/);
    assert.doesNotMatch(source, />\s*Float\s*</);
    assert.doesNotMatch(source, /position: 'fixed'/);
  });

  void it('can hide the anchor control for blocks that are landmarks only', () => {
    assert.match(source, /showAnchor\?: boolean/);
    assert.match(source, /showAnchor = true/);
    assert.match(source, /\{showAnchor \? \(/);
  });

  void it('can hide content alignment where full-width fields own the layout', () => {
    assert.match(source, /showContentAlign\?: boolean/);
    assert.match(source, /showContentAlign = true/);
    assert.match(source, /\{showContentAlign \? \(/);
  });

  void it('keeps style and height controls in the inspector, not the toolbar', () => {
    // The Style shortcut and the height select moved into the right sidebar.
    assert.doesNotMatch(source, /Open section style panel/);
    assert.doesNotMatch(source, /SlidersHorizontal/);
    assert.doesNotMatch(source, /aria-label="Section height"/);
    assert.doesNotMatch(source, /SECTION_HEIGHT_MODE_OPTIONS/);
    assert.doesNotMatch(source, /heightMode/);
  });
});
