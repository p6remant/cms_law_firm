import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BLOCK_CLICK_INTERACTIVE_SELECTOR,
  INLINE_EDITABLE_SELECTOR,
  isBlockSurfaceClick,
  shouldActivateBlockOnClick,
} from '../utils/block-click-selection.ts';

const testDir = dirname(fileURLToPath(import.meta.url));

function stubTarget(matchedSelector: string | null) {
  return {
    closest: (selector: string) => (matchedSelector !== null ? { selector } : null),
  };
}

function stubMatching(matchedSelectors: string[]) {
  return {
    closest: (selector: string) => (matchedSelectors.includes(selector) ? { selector } : null),
  };
}

void describe('isBlockSurfaceClick', () => {
  void it('treats a plain surface target as a block click', () => {
    assert.strictEqual(isBlockSurfaceClick(stubTarget(null)), true);
  });

  void it('leaves presses on block controls to the control itself', () => {
    assert.strictEqual(isBlockSurfaceClick(stubTarget(BLOCK_CLICK_INTERACTIVE_SELECTOR)), false);
  });

  void it('treats a missing or non-element target as a block click', () => {
    assert.strictEqual(isBlockSurfaceClick(null), true);
    assert.strictEqual(isBlockSurfaceClick(undefined), true);
    assert.strictEqual(isBlockSurfaceClick({}), true);
  });

  void it('covers buttons, inputs, links, and editable regions', () => {
    const selectors = BLOCK_CLICK_INTERACTIVE_SELECTOR.split(',').map((part) => part.trim());

    assert.ok(selectors.includes('button'));
    assert.ok(selectors.includes('input'));
    assert.ok(selectors.includes('a[href]'));
    assert.ok(selectors.includes('[contenteditable="true"]'));
    assert.ok(selectors.includes('[role="button"]'));
  });
});

void describe('shouldActivateBlockOnClick', () => {
  void it('activates on a plain surface press', () => {
    assert.strictEqual(shouldActivateBlockOnClick(stubMatching([])), true);
  });

  void it('leaves inner controls alone by default', () => {
    assert.strictEqual(
      shouldActivateBlockOnClick(stubMatching([BLOCK_CLICK_INTERACTIVE_SELECTOR])),
      false
    );
  });

  void it('activates on inner controls when the block opts in', () => {
    assert.strictEqual(
      shouldActivateBlockOnClick(stubMatching([BLOCK_CLICK_INTERACTIVE_SELECTOR]), {
        activateOnInteractive: true,
      }),
      true
    );
  });

  void it('never activates from inside the inline label editor', () => {
    assert.strictEqual(
      shouldActivateBlockOnClick(stubMatching([INLINE_EDITABLE_SELECTOR]), {
        activateOnInteractive: true,
      }),
      false
    );
    assert.strictEqual(
      shouldActivateBlockOnClick(
        stubMatching([INLINE_EDITABLE_SELECTOR, BLOCK_CLICK_INTERACTIVE_SELECTOR]),
        { activateOnInteractive: true }
      ),
      false
    );
  });
});

void describe('media block click selection wiring', () => {
  const blockPaths = [
    '../components/blocks/ImageBoxBlock.tsx',
    '../components/blocks/VideoBlock.tsx',
    '../components/MapBlock.tsx',
  ];

  for (const path of blockPaths) {
    const name = path.split('/').pop() ?? path;
    void it(`keeps ${name} selected on repeat clicks`, () => {
      const source = readFileSync(resolve(testDir, path), 'utf8');

      assert.match(source, /useBlockClickSelection/);
      assert.match(source, /useBlockClickSelection\(\{ rootRef, onActivate: activateBlock \}\)/);
    });
  }
});
