import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { BlockWidthWrapper } from '@/features/editor/components/BlockWidthWrapper';
import {
  INLINE_EDITING_ANCESTOR_ATTR,
  syncInlineEditingAncestors,
} from '@/features/editor/components/InlineTextBlock';
import { insertMediaBlock } from '@/features/editor/components/MediaDropLayer';
import {
  applyBlockPreviewStyles,
  captureBlockPreviewStyles,
  restoreBlockPreviewStyles,
  type StyleTargetElement,
} from '@/features/editor/utils/resize-preview-utils';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');

function extractFunctionBody(source: string, signatureRegex: RegExp): string | null {
  const match = signatureRegex.exec(source);
  if (!match) {
    return null;
  }

  const startIdx = match.index + match[0].length;
  const openBraceIdx = source.indexOf('{', startIdx);
  if (openBraceIdx === -1) {
    return null;
  }

  let depth = 0;
  for (let i = openBraceIdx; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(openBraceIdx, i + 1);
      }
    }
  }

  return null;
}

function createMockStyleTarget(initial: Record<string, string> = {}): {
  element: StyleTargetElement;
  styles: Map<string, string>;
} {
  const styles = new Map<string, string>(Object.entries(initial));
  const element: StyleTargetElement = {
    style: {
      getPropertyValue(prop: string): string {
        return styles.get(prop) ?? '';
      },
      setProperty(prop: string, value: string | null): void {
        if (value === null || value === '') {
          styles.delete(prop);
        } else {
          styles.set(prop, value);
        }
      },
      removeProperty(prop: string): string {
        const previous = styles.get(prop) ?? '';
        styles.delete(prop);
        return previous;
      },
    },
  };

  return { element, styles };
}

function createMockAttrElement(): {
  attrs: Map<string, string>;
  element: Element;
} {
  const attrs = new Map<string, string>();
  const element = {
    setAttribute(name: string, value: string): void {
      attrs.set(name, value);
    },
    removeAttribute(name: string): void {
      attrs.delete(name);
    },
    getAttribute(name: string): string | null {
      return attrs.get(name) ?? null;
    },
  } as unknown as Element;

  return { attrs, element };
}

void describe('Phase 3 DOM-preview resize, CSS :has() removal, memoization & MediaDropLayer', () => {
  void describe('DOM-preview resize utilities and BlockResizeOverlay static guard', () => {
    void it('captures, applies, and restores inline preview styles for a standard block', () => {
      const { element, styles } = createMockStyleTarget({
        width: '100%',
        'max-width': '640px',
        flex: '1 1 auto',
      });

      const saved = captureBlockPreviewStyles(element);
      assert.deepEqual(saved, {
        width: '100%',
        'max-width': '640px',
        'min-height': '',
        'margin-left': '',
        'margin-right': '',
        flex: '1 1 auto',
      });

      applyBlockPreviewStyles(element, {
        widthPercent: 60,
        minHeightPx: 240,
        marginLeftPercent: 15,
        heightLocked: false,
        applyMargins: true,
      });

      assert.equal(styles.has('flex'), false);
      assert.equal(styles.has('max-width'), false);
      assert.equal(styles.get('width'), '60%');
      assert.equal(styles.get('margin-left'), '15%');
      assert.equal(styles.get('margin-right'), 'auto');
      assert.equal(styles.get('min-height'), '240px');

      restoreBlockPreviewStyles(element, saved);

      assert.equal(styles.get('width'), '100%');
      assert.equal(styles.get('max-width'), '640px');
      assert.equal(styles.get('flex'), '1 1 auto');
      assert.equal(styles.has('min-height'), false);
      assert.equal(styles.has('margin-left'), false);
      assert.equal(styles.has('margin-right'), false);
    });

    void it('skips margin writes for ColumnBlock (applyMargins: false) and min-height when heightLocked is true', () => {
      const { element, styles } = createMockStyleTarget({
        width: '50%',
        'min-height': '120px',
      });

      applyBlockPreviewStyles(element, {
        widthPercent: 75,
        minHeightPx: 300,
        marginLeftPercent: 10,
        heightLocked: true,
        applyMargins: false,
      });

      assert.equal(styles.get('width'), '75%');
      assert.equal(styles.has('margin-left'), false);
      assert.equal(styles.has('margin-right'), false);
      assert.equal(styles.get('min-height'), '120px');
    });

    void it('has zero .dispatch( calls inside BlockResizeOverlay handlePointerMove and commits with recordHistory: true in finishResize', () => {
      const overlayPath = resolve(
        cmsRootDir,
        'src/features/editor/components/BlockResizeOverlay.tsx'
      );
      const source = readFileSync(overlayPath, 'utf8');

      const moveBody = extractFunctionBody(
        source,
        /const\s+handlePointerMove\s*=\s*\([^)]*\)\s*=>/
      );
      assert.ok(moveBody, 'Expected to find handlePointerMove in BlockResizeOverlay.tsx');

      const moveDispatches = moveBody.match(/\.dispatch\s*\(/g) ?? [];
      assert.equal(
        moveDispatches.length,
        0,
        `Expected 0 .dispatch( calls in handlePointerMove, found ${String(moveDispatches.length)}`
      );

      const finishBody = extractFunctionBody(source, /const\s+finishResize\s*=\s*\([^)]*\)\s*=>/);
      assert.ok(finishBody, 'Expected to find finishResize in BlockResizeOverlay.tsx');
      assert.ok(
        /\brecordHistory:\s*true\b/.test(finishBody),
        'Expected finishResize to commit with recordHistory: true'
      );
    });
  });

  void describe('Canvas CSS :has() elimination and InlineTextBlock ancestor attribute sync', () => {
    void it('syncInlineEditingAncestors sets data-cms-inline-editing="true" on both ancestors and cleans up on unmount', () => {
      const puckComponent = createMockAttrElement();
      const draggableComponent = createMockAttrElement();

      const mockRootEl: Pick<Element, 'closest'> = {
        closest(selector: string): Element | null {
          if (selector === '[data-puck-component]') {
            return puckComponent.element;
          }
          if (selector === '[class*="_DraggableComponent_"]') {
            return draggableComponent.element;
          }
          return null;
        },
      };

      const cleanup = syncInlineEditingAncestors(mockRootEl, true);

      assert.equal(puckComponent.attrs.get(INLINE_EDITING_ANCESTOR_ATTR), 'true');
      assert.equal(draggableComponent.attrs.get(INLINE_EDITING_ANCESTOR_ATTR), 'true');

      cleanup();

      assert.equal(puckComponent.attrs.has(INLINE_EDITING_ANCESTOR_ATTR), false);
      assert.equal(draggableComponent.attrs.has(INLINE_EDITING_ANCESTOR_ATTR), false);
    });

    void it('removes all drag-hot :has() selectors from cms/src/index.css and keeps [data-cms-inline-editing="true"] rules', () => {
      const cssPath = resolve(cmsRootDir, 'src/index.css');
      const css = readFileSync(cssPath, 'utf8');

      assert.equal(
        /\[data-puck-component\]:has\(/.test(css),
        false,
        'Found forbidden [data-puck-component]:has( selector in cms/src/index.css'
      );
      assert.equal(
        /\[class\*='_DraggableComponent_'\]:has\(/.test(css),
        false,
        "Found forbidden [class*='_DraggableComponent_']:has( selector in cms/src/index.css"
      );
      assert.equal(
        /\[data-puck-dropzone[^\]]*\]:has\(/.test(css),
        false,
        'Found forbidden [data-puck-dropzone...]:has( selector in cms/src/index.css'
      );
      assert.ok(
        css.includes("[data-cms-inline-editing='true']"),
        "Expected [data-cms-inline-editing='true'] attribute selector rules in cms/src/index.css"
      );
    });
  });

  void describe('Hot block wrapper memoization', () => {
    void it('wraps BlockWidthWrapper and BlockLayout in React.memo', () => {
      assert.equal(
        (BlockWidthWrapper as { $$typeof?: symbol }).$$typeof,
        Symbol.for('react.memo'),
        'Expected BlockWidthWrapper to be wrapped in React.memo'
      );
      assert.equal(
        (BlockLayout as { $$typeof?: symbol }).$$typeof,
        Symbol.for('react.memo'),
        'Expected BlockLayout to be wrapped in React.memo'
      );
    });
  });

  void describe('MediaDropLayer dispatch batching', () => {
    type DispatchedAction = {
      type: string;
      componentType?: string;
      destinationZone?: string;
      destinationIndex?: number;
      id?: string;
      data?: { type: string; props: Record<string, unknown> };
      ui?: { itemSelector?: { zone: string; index: number } };
      recordHistory?: boolean;
    };

    function createStubGetPuck(): {
      dispatches: DispatchedAction[];
      getPuck: Parameters<typeof insertMediaBlock>[0];
    } {
      const dispatches: DispatchedAction[] = [];
      const stubPuck = {
        config: {
          components: {
            ImageBoxBlock: { defaultProps: { rounded: true } },
            VideoUpload: { defaultProps: { muted: true } },
          },
        },
        dispatch(action: DispatchedAction): void {
          dispatches.push(action);
        },
      };

      return {
        dispatches,
        getPuck: (() => stubPuck) as unknown as Parameters<typeof insertMediaBlock>[0],
      };
    }

    void it('dispatches exactly 2 actions (insert + replace with ui.itemSelector) for kind: image', () => {
      const { dispatches, getPuck } = createStubGetPuck();

      insertMediaBlock(
        getPuck,
        { kind: 'image', url: 'https://cdn.example.com/hero.jpg', name: 'Hero image' },
        'root:default-zone',
        3
      );

      assert.equal(dispatches.length, 2);
      assert.equal(
        dispatches.some((action) => action.type === 'setUi'),
        false
      );

      const [insertAction, replaceAction] = dispatches;
      assert.ok(insertAction);
      assert.ok(replaceAction);
      assert.equal(insertAction.type, 'insert');
      assert.equal(insertAction.componentType, 'ImageBoxBlock');
      assert.equal(insertAction.destinationZone, 'root:default-zone');
      assert.equal(insertAction.destinationIndex, 3);
      assert.ok(insertAction.id?.startsWith('ImageBoxBlock-'));

      assert.equal(replaceAction.type, 'replace');
      assert.equal(replaceAction.destinationZone, 'root:default-zone');
      assert.equal(replaceAction.destinationIndex, 3);
      assert.equal(replaceAction.recordHistory, false);
      assert.deepEqual(replaceAction.ui, {
        itemSelector: { zone: 'root:default-zone', index: 3 },
      });
      assert.deepEqual(replaceAction.data, {
        type: 'ImageBoxBlock',
        props: {
          rounded: true,
          imageUrl: 'https://cdn.example.com/hero.jpg',
          alt: 'Hero image',
          id: insertAction.id,
        },
      });
    });

    void it('dispatches exactly 2 actions (insert + replace with ui.itemSelector) for kind: video', () => {
      const { dispatches, getPuck } = createStubGetPuck();

      insertMediaBlock(
        getPuck,
        { kind: 'video', url: 'https://cdn.example.com/demo.mp4', name: 'Demo clip' },
        'section-1:content',
        1
      );

      assert.equal(dispatches.length, 2);
      assert.equal(
        dispatches.some((action) => action.type === 'setUi'),
        false
      );

      const [insertAction, replaceAction] = dispatches;
      assert.ok(insertAction);
      assert.ok(replaceAction);
      assert.equal(insertAction.type, 'insert');
      assert.equal(insertAction.componentType, 'VideoUpload');
      assert.equal(insertAction.destinationZone, 'section-1:content');
      assert.equal(insertAction.destinationIndex, 1);
      assert.ok(insertAction.id?.startsWith('VideoUpload-'));

      assert.equal(replaceAction.type, 'replace');
      assert.equal(replaceAction.destinationZone, 'section-1:content');
      assert.equal(replaceAction.destinationIndex, 1);
      assert.equal(replaceAction.recordHistory, false);
      assert.deepEqual(replaceAction.ui, {
        itemSelector: { zone: 'section-1:content', index: 1 },
      });
      assert.deepEqual(replaceAction.data, {
        type: 'VideoUpload',
        props: {
          muted: true,
          videoUrl: 'https://cdn.example.com/demo.mp4',
          id: insertAction.id,
        },
      });
    });
  });
});
