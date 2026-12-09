import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const source = readFileSync(
  resolve(cmsRootDir, 'src/editor-kit/blocks/column/ColumnBoxControls.tsx'),
  'utf8'
);

/**
 * The cell menu used to build its own `createPortal` + bare `z-50` popover,
 * which the editor's canvas chrome and pointer rules could swallow. Every other
 * block menu in the editor goes through the shared floating toolbar, so the cell
 * must too.
 */
void describe('cell controls', () => {
  void it('opens the shared floating toolbar instead of a bespoke portal', () => {
    assert.match(source, /<FloatingBlockToolbar/);
    assert.doesNotMatch(source, /createPortal/);
  });

  void it('keeps the grip and the menu pinned in opposite corners', () => {
    assert.match(source, /data-puck-drag-handle=""/);
    assert.match(source, /'left-1'/);
    assert.match(source, /'right-1'/);
  });
});
