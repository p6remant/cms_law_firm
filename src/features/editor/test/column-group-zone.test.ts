import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { findNodeById, findSlotIds } from '@/editor-kit/blocks/column-group/column-group-zone';
import type { PuckPageData } from '../types.ts';

/**
 * Puck strips `indexes` from the public app state, so the Column reads its cell
 * ids from the stored data tree instead. These fixtures pin that walk, including
 * the nested slot and the plain (non-node) arrays it must ignore.
 */
const page = {
  root: { props: { title: 'Page' } },
  content: [
    {
      type: 'SectionBlock',
      props: {
        id: 'section-1',
        anchorId: '',
        layout: { padding: '0px' },
        items: [
          {
            type: 'ColumnGroupBlock',
            props: {
              id: 'column-1',
              justify: 'start',
              items: [
                {
                  type: 'ColumnBlock',
                  props: {
                    id: 'box-1',
                    layout: { grow: true },
                    items: [],
                  },
                },
                {
                  type: 'ColumnBlock',
                  props: {
                    id: 'box-2',
                    layout: { grow: true },
                    items: [
                      {
                        type: 'NavLinksBlock',
                        props: {
                          id: 'links-1',
                          // A data array that is not slot content.
                          items: [{ label: 'Home', href: '#home' }],
                        },
                      },
                    ],
                  },
                },
              ],
            },
          },
        ],
      },
    },
  ],
} as unknown as PuckPageData;

void describe('column group slot lookup', () => {
  void it('lists the cell ids of a collection', () => {
    assert.deepEqual(findSlotIds(page, 'column-1', 'items'), ['box-1', 'box-2']);
  });

  void it('finds a collection nested inside another block slot', () => {
    assert.ok(findNodeById(page.content, 'column-1'));
    assert.deepEqual(findSlotIds(page, 'box-2', 'items'), ['links-1']);
  });

  void it('ignores plain data arrays that are not slot content', () => {
    assert.deepEqual(findSlotIds(page, 'links-1', 'items'), []);
  });

  void it('returns nothing for unknown or malformed input', () => {
    assert.deepEqual(findSlotIds(page, 'missing', 'items'), []);
    assert.deepEqual(findSlotIds(null, 'column-1', 'items'), []);
    assert.deepEqual(findSlotIds({}, 'column-1', 'items'), []);
    assert.equal(findNodeById(undefined, 'column-1'), null);
  });
});
