import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { resolveDropAxis, resolveDropIndex, type DropRect } from '../utils/media-drop.ts';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const panelSource = readFileSync(
  resolve(cmsRootDir, 'src/features/media/components/EditorMediaPanel.tsx'),
  'utf8'
);

const vertical: DropRect[] = [
  { top: 0, bottom: 40, left: 0, right: 200 },
  { top: 40, bottom: 80, left: 0, right: 200 },
];

const horizontal: DropRect[] = [
  { top: 0, bottom: 40, left: 0, right: 100 },
  { top: 0, bottom: 40, left: 100, right: 200 },
];

const grid: DropRect[] = [
  { top: 0, bottom: 40, left: 0, right: 100 },
  { top: 0, bottom: 40, left: 100, right: 200 },
  { top: 40, bottom: 80, left: 0, right: 100 },
  { top: 40, bottom: 80, left: 100, right: 200 },
];

void describe('media drop axis', () => {
  void it('reads the slot direction from its computed style', () => {
    assert.equal(
      resolveDropAxis({ display: 'flex', flexDirection: 'row', flexWrap: 'nowrap' }),
      'horizontal'
    );
    assert.equal(
      resolveDropAxis({ display: 'flex', flexDirection: 'row', flexWrap: 'wrap' }),
      'grid'
    );
    assert.equal(
      resolveDropAxis({ display: 'flex', flexDirection: 'column', flexWrap: 'nowrap' }),
      'vertical'
    );
    assert.equal(
      resolveDropAxis({ display: 'grid', flexDirection: 'row', flexWrap: 'nowrap' }),
      'grid'
    );
    assert.equal(
      resolveDropAxis({ display: 'block', flexDirection: 'row', flexWrap: 'nowrap' }),
      'vertical'
    );
  });
});

void describe('media drop index', () => {
  void it('always targets the first slot when it is empty', () => {
    assert.equal(resolveDropIndex({ axis: 'vertical', pointer: { x: 0, y: 10 }, children: [] }), 0);
  });

  void it('splits a vertical stack on each child midpoint', () => {
    assert.equal(
      resolveDropIndex({ axis: 'vertical', pointer: { x: 10, y: 5 }, children: vertical }),
      0
    );
    assert.equal(
      resolveDropIndex({ axis: 'vertical', pointer: { x: 10, y: 25 }, children: vertical }),
      1
    );
    assert.equal(
      resolveDropIndex({ axis: 'vertical', pointer: { x: 10, y: 120 }, children: vertical }),
      2
    );
  });

  void it('splits a single flex row on the X axis', () => {
    assert.equal(
      resolveDropIndex({ axis: 'horizontal', pointer: { x: 10, y: 5 }, children: horizontal }),
      0
    );
    assert.equal(
      resolveDropIndex({ axis: 'horizontal', pointer: { x: 120, y: 5 }, children: horizontal }),
      1
    );
    assert.equal(
      resolveDropIndex({ axis: 'horizontal', pointer: { x: 500, y: 5 }, children: horizontal }),
      2
    );
  });

  void it('walks rows first in a grid', () => {
    assert.equal(resolveDropIndex({ axis: 'grid', pointer: { x: 10, y: 5 }, children: grid }), 0);
    assert.equal(resolveDropIndex({ axis: 'grid', pointer: { x: 120, y: 5 }, children: grid }), 1);
    assert.equal(resolveDropIndex({ axis: 'grid', pointer: { x: 10, y: 55 }, children: grid }), 2);
    assert.equal(resolveDropIndex({ axis: 'grid', pointer: { x: 120, y: 55 }, children: grid }), 3);
    assert.equal(
      resolveDropIndex({ axis: 'grid', pointer: { x: 150, y: 200 }, children: grid }),
      4
    );
  });
});

void describe('media panel drag source', () => {
  void it('makes media cards draggable with a media payload', () => {
    assert.match(panelSource, /draggable=\{!isBusy\}/);
    assert.match(panelSource, /onDragStart=\{handleDragStart\}/);
    assert.match(panelSource, /writeMediaDragPayload\(/);
  });

  void it('never starts a drag from the delete control', () => {
    assert.match(panelSource, /target\?\.closest\('button'\)/);
  });
});
