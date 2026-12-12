import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type ReactElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BlockResizeOverlay } from '@/features/editor/components/BlockResizeOverlay';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import {
  selectAnchorIdConflictCount,
  type AnchorConflictSelectorState,
} from '@/features/editor/hooks/useAnchorIdConflict';
import { selectBlockToolbarMode } from '@/features/editor/hooks/useSelectedBlockToolbar';
import { ANCHOR_DESTINATION_ONLY_BLOCK_TYPES } from '@/features/editor/utils/anchor-utils';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const cmsSrcDir = resolve(cmsRootDir, 'src');

function walkSourceFiles(dirPath: string, collected: string[] = []): string[] {
  const entries = readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'test' || entry.name === '__tests__') {
        continue;
      }
      walkSourceFiles(fullPath, collected);
    } else if (
      entry.isFile() &&
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.test\.(ts|tsx)$/.test(entry.name)
    ) {
      collected.push(fullPath);
    }
  }
  return collected;
}

void describe('Phase 2 per-block store selector gating', () => {
  void describe('BlockResizeOverlay unselected shell', () => {
    void it('renders children without a Puck provider when isSelected is false', () => {
      const html = renderToStaticMarkup(
        createElement(BlockResizeOverlay, {
          hover: false,
          isSelected: false,
          componentId: 'block-1',
          componentType: 'SectionBlock',
          children: createElement('div', null, 'child-content'),
        })
      );

      assert.equal(html, '<div>child-content</div>');
    });
  });

  void describe('FloatingBlockToolbar closed shell', () => {
    void it('returns empty markup without a Puck provider and never mounts children when open is false', () => {
      function ThrowingChild(): ReactElement {
        throw new Error('Closed toolbar must not mount children');
      }

      const html = renderToStaticMarkup(
        createElement(FloatingBlockToolbar, {
          anchorRef: { current: null },
          open: false,
          onClose: () => {},
          ariaLabel: 'Test toolbar',
          componentId: 'block-1',
          children: createElement(ThrowingChild),
        })
      );

      assert.equal(html, '');
    });
  });

  void describe('selectBlockToolbarMode', () => {
    const ownSelector = { index: 2, zone: 'root:default-zone' };
    const otherSelector = { index: 0, zone: 'root:default-zone' };

    void it('returns 0 for an unselected block both at rest and while dragging', () => {
      const idleMode = selectBlockToolbarMode(
        {
          appState: { ui: { itemSelector: otherSelector, isDragging: false } },
          getSelectorForId: () => ownSelector,
        },
        'block-2'
      );
      const draggingMode = selectBlockToolbarMode(
        {
          appState: { ui: { itemSelector: otherSelector, isDragging: true } },
          getSelectorForId: () => ownSelector,
        },
        'block-2'
      );

      assert.equal(idleMode, 0);
      assert.equal(draggingMode, 0);
      assert.equal(Object.is(idleMode, draggingMode), true);
    });

    void it('returns 1 when selected and dragging, and 2 when selected and idle', () => {
      const draggingMode = selectBlockToolbarMode(
        {
          appState: { ui: { itemSelector: ownSelector, isDragging: true } },
          getSelectorForId: () => ownSelector,
        },
        'block-2'
      );
      const idleMode = selectBlockToolbarMode(
        {
          appState: { ui: { itemSelector: ownSelector, isDragging: false } },
          getSelectorForId: () => ownSelector,
        },
        'block-2'
      );

      assert.equal(draggingMode, 1);
      assert.equal(idleMode, 2);
    });

    void it('returns 0 when getSelectorForId resolves to null or undefined', () => {
      const missingMode = selectBlockToolbarMode(
        {
          appState: { ui: { itemSelector: ownSelector, isDragging: false } },
          getSelectorForId: () => null,
        },
        'missing-block'
      );

      assert.equal(missingMode, 0);
    });
  });

  void describe('selectAnchorIdConflictCount', () => {
    function createThrowingDataState(isDragging: boolean): AnchorConflictSelectorState {
      const appState: AnchorConflictSelectorState['appState'] = {
        data: undefined,
        ui: { isDragging },
      };

      Object.defineProperty(appState, 'data', {
        enumerable: true,
        get(): unknown {
          throw new Error('selectAnchorIdConflictCount must not read state.appState.data');
        },
      });

      return { appState };
    }

    void it('short-circuits to 0 without reading state.appState.data when sanitizedAnchorId is empty', () => {
      const state = createThrowingDataState(false);

      assert.equal(selectAnchorIdConflictCount(state, 'sec-1', ''), 0);
    });

    void it('short-circuits to 0 without reading state.appState.data while dragging', () => {
      const state = createThrowingDataState(true);

      assert.equal(selectAnchorIdConflictCount(state, 'sec-1', 'pricing'), 0);
    });

    void it('counts other claiming blocks, excludes self, and ignores destination-only block types', () => {
      assert.equal(ANCHOR_DESTINATION_ONLY_BLOCK_TYPES.has('Button'), true);
      assert.equal(ANCHOR_DESTINATION_ONLY_BLOCK_TYPES.has('FormButtonBlock'), true);

      const singleOwnerState: AnchorConflictSelectorState = {
        appState: {
          ui: { isDragging: false },
          data: {
            content: [
              { type: 'SectionBlock', props: { id: 'sec-1', anchorId: 'pricing' } },
              { type: 'Button', props: { id: 'btn-1', anchorId: 'pricing' } },
              { type: 'FormButtonBlock', props: { id: 'submit-1', anchorId: 'pricing' } },
            ],
          },
        },
      };

      assert.equal(selectAnchorIdConflictCount(singleOwnerState, 'sec-1', 'pricing'), 0);

      const duplicateOwnerState: AnchorConflictSelectorState = {
        appState: {
          ui: { isDragging: false },
          data: {
            content: [
              { type: 'SectionBlock', props: { id: 'sec-1', anchorId: 'pricing' } },
              { type: 'SectionBlock', props: { id: 'sec-2', anchorId: 'pricing' } },
              { type: 'Button', props: { id: 'btn-1', anchorId: 'pricing' } },
              { type: 'FormButtonBlock', props: { id: 'submit-1', anchorId: 'pricing' } },
            ],
          },
        },
      };

      assert.equal(selectAnchorIdConflictCount(duplicateOwnerState, 'sec-1', 'pricing'), 1);
    });
  });

  void describe('repository-wide selector fan-out regression guards', () => {
    void it('forbids calling useBlockToolbarActions outside FloatingBlockToolbar.tsx and useBlockToolbarActions.ts', () => {
      const allowedFiles = new Set([
        'src/features/editor/components/FloatingBlockToolbar.tsx',
        'src/features/editor/hooks/useBlockToolbarActions.ts',
      ]);

      const offendingFiles: string[] = [];
      for (const fullPath of walkSourceFiles(cmsSrcDir)) {
        const relPath = relative(cmsRootDir, fullPath).replace(/\\/g, '/');
        if (allowedFiles.has(relPath)) {
          continue;
        }
        const source = readFileSync(fullPath, 'utf8');
        if (/\buseBlockToolbarActions\s*\(/.test(source)) {
          offendingFiles.push(relPath);
        }
      }

      assert.deepEqual(
        offendingFiles,
        [],
        `Unexpected direct useBlockToolbarActions( callers: ${offendingFiles.join(', ')}`
      );
    });

    void it('keeps InlineTextBlock.tsx on useSelectBlock without importing or calling useSelectedBlockToolbar', () => {
      const inlineTextPath = resolve(
        cmsRootDir,
        'src/features/editor/components/InlineTextBlock.tsx'
      );
      const source = readFileSync(inlineTextPath, 'utf8');

      assert.ok(
        /\buseSelectBlock\s*\(/.test(source),
        'Expected InlineTextBlock.tsx to call useSelectBlock('
      );
      assert.equal(
        /\buseSelectedBlockToolbar\s*\(/.test(source),
        false,
        'InlineTextBlock.tsx must not call useSelectedBlockToolbar('
      );
      assert.equal(
        /import\s*\{[^}]*\buseSelectedBlockToolbar\b[^}]*\}/.test(source),
        false,
        'InlineTextBlock.tsx must not import useSelectedBlockToolbar'
      );
    });
  });
});
