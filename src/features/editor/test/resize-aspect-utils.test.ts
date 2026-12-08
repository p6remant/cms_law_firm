import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MEDIA_ASPECT_RATIO_BLOCK_TYPES,
  calculateLockedAspectResize,
  isAspectRatioLocked,
  isMediaAspectRatioBlockType,
  parseAspectRatioValue,
  resolveBlockAspectRatio,
  withoutMinHeight,
} from '../utils/resize-aspect-utils.ts';

const SIXTEEN_NINE = 16 / 9;

void describe('resize-aspect-utils', () => {
  void describe('parseAspectRatioValue', () => {
    void it('parses width/height strings into numeric ratios', () => {
      assert.strictEqual(parseAspectRatioValue('16/9'), SIXTEEN_NINE);
      assert.strictEqual(parseAspectRatioValue('1/1'), 1);
      assert.strictEqual(parseAspectRatioValue(' 4 / 3 '), 4 / 3);
    });

    void it('returns null for free form and unparsable values', () => {
      assert.strictEqual(parseAspectRatioValue('auto'), null);
      assert.strictEqual(parseAspectRatioValue('16:9'), null);
      assert.strictEqual(parseAspectRatioValue(''), null);
      assert.strictEqual(parseAspectRatioValue(16 / 9), null);
      assert.strictEqual(parseAspectRatioValue('0/9'), null);
      assert.strictEqual(parseAspectRatioValue(undefined), null);
    });
  });

  void describe('media block detection', () => {
    void it('only treats Image Box, Video, and Map as ratio-aware media blocks', () => {
      assert.deepStrictEqual(
        [...MEDIA_ASPECT_RATIO_BLOCK_TYPES],
        ['ImageBoxBlock', 'VideoUpload', 'Map']
      );
      assert.strictEqual(isMediaAspectRatioBlockType('ImageBoxBlock'), true);
      assert.strictEqual(isMediaAspectRatioBlockType('VideoUpload'), true);
      assert.strictEqual(isMediaAspectRatioBlockType('Map'), true);
      assert.strictEqual(isMediaAspectRatioBlockType('LinkBlock'), false);
      assert.strictEqual(isMediaAspectRatioBlockType('Text'), false);
    });
  });

  void describe('resolveBlockAspectRatio', () => {
    void it('locks Video and Map to 16:9 when a saved node has no ratio', () => {
      assert.strictEqual(resolveBlockAspectRatio('VideoUpload'), SIXTEEN_NINE);
      assert.strictEqual(resolveBlockAspectRatio('Map', {}), SIXTEEN_NINE);
    });

    void it('reads an explicit ratio prop', () => {
      assert.strictEqual(resolveBlockAspectRatio('Map', { aspectRatio: '1/1' }), 1);
      assert.strictEqual(resolveBlockAspectRatio('VideoUpload', { aspectRatio: '21/9' }), 21 / 9);
    });

    void it('keeps Image Box free form by default', () => {
      assert.strictEqual(resolveBlockAspectRatio('ImageBoxBlock'), null);
      assert.strictEqual(resolveBlockAspectRatio('ImageBoxBlock', { aspectRatio: 'auto' }), null);
      assert.strictEqual(resolveBlockAspectRatio('ImageBoxBlock', { aspectRatio: '4/3' }), 4 / 3);
    });

    void it('never locks blocks without a media frame', () => {
      assert.strictEqual(resolveBlockAspectRatio('LinkBlock', { aspectRatio: '1/1' }), null);
      assert.strictEqual(isAspectRatioLocked('Text', { aspectRatio: '16/9' }), false);
    });
  });

  void describe('withoutMinHeight', () => {
    void it('drops a dormant height without mutating the input', () => {
      const layout = { padding: '0px' as const, widthPercent: 50, minHeightPx: 420 };
      const next = withoutMinHeight(layout);

      assert.deepStrictEqual(next, { padding: '0px', widthPercent: 50 });
      assert.strictEqual(layout.minHeightPx, 420);
    });

    void it('returns the original layout when there is nothing to drop', () => {
      const layout = { padding: '0px' as const, widthPercent: 100 };
      assert.strictEqual(withoutMinHeight(layout), layout);
      assert.strictEqual(withoutMinHeight(undefined), undefined);
    });
  });

  void describe('calculateLockedAspectResize', () => {
    const base = {
      startWidthPercent: 100,
      startLeftPercent: 0,
      startRightPercent: 100,
      containerWidth: 1000,
      ratio: SIXTEEN_NINE,
    };

    void it('grows and shrinks from the bottom-right corner while anchoring the left edge', () => {
      const shrunk = calculateLockedAspectResize({
        ...base,
        edge: 'right',
        deltaX: -250,
        deltaY: 0,
      });

      assert.strictEqual(shrunk.widthPercent, 75);
      assert.strictEqual(shrunk.leftPercent, 0);
      assert.strictEqual(shrunk.heightPx, 422);
    });

    void it('projects a mostly vertical drag onto the width', () => {
      const result = calculateLockedAspectResize({
        ...base,
        edge: 'right',
        deltaX: 5,
        deltaY: -100,
      });

      assert.strictEqual(result.widthPercent, 82);
      assert.strictEqual(result.heightPx, 461);
    });

    void it('anchors the right edge when dragging the bottom-left corner', () => {
      const result = calculateLockedAspectResize({
        startWidthPercent: 60,
        startLeftPercent: 20,
        startRightPercent: 80,
        containerWidth: 1000,
        ratio: 1,
        edge: 'left',
        deltaX: 200,
        deltaY: 0,
      });

      assert.strictEqual(result.widthPercent, 40);
      assert.strictEqual(result.leftPercent, 40);
      assert.strictEqual(result.heightPx, 400);
    });

    void it('does not grow past the container or below the minimum width', () => {
      const overflowing = calculateLockedAspectResize({
        startWidthPercent: 70,
        startLeftPercent: 30,
        startRightPercent: 100,
        containerWidth: 1000,
        ratio: SIXTEEN_NINE,
        edge: 'right',
        deltaX: 600,
        deltaY: 0,
      });

      assert.strictEqual(overflowing.widthPercent, 70);

      const tooNarrow = calculateLockedAspectResize({
        ...base,
        edge: 'right',
        deltaX: -2000,
        deltaY: 0,
      });
      assert.strictEqual(tooNarrow.widthPercent, 10);
    });

    void it('falls back to the starting size without a measurable container', () => {
      const result = calculateLockedAspectResize({
        ...base,
        containerWidth: 0,
        edge: 'right',
        deltaX: 250,
        deltaY: 0,
      });

      assert.strictEqual(result.widthPercent, 100);
      assert.strictEqual(result.leftPercent, 0);
      assert.strictEqual(result.heightPx, 0);
    });
  });
});
