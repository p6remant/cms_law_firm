import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ANCHOR_DESTINATION_ONLY_BLOCK_TYPES,
  collectAnchorIdCounts,
} from '../utils/anchor-utils.ts';

const section = (id: string, anchorId: string) => ({
  type: 'SectionBlock',
  props: { id, anchorId },
});

const button = (id: string, anchorId: string) => ({
  type: 'Button',
  props: { id, anchorId },
});

void describe('collectAnchorIdCounts', () => {
  void it('counts two sections claiming the same id', () => {
    const counts = collectAnchorIdCounts({
      content: [section('a', 'pricing'), section('b', 'pricing')],
    });

    assert.equal(counts.get('pricing'), 2);
  });

  void it('walks nested slot zones', () => {
    const counts = collectAnchorIdCounts({
      content: [section('a', 'pricing')],
      zones: { 'a:items': [section('nested', 'pricing')] },
    });

    assert.equal(counts.get('pricing'), 2);
  });

  void it('walks slot content stored inline in a prop array', () => {
    const counts = collectAnchorIdCounts({
      content: [
        {
          type: 'Columns',
          props: { id: 'cols', row1: [section('inner', 'pricing')] },
        },
      ],
    });

    assert.equal(counts.get('pricing'), 1);
  });

  void it('ignores blocks whose anchorId is a link destination', () => {
    assert.equal(ANCHOR_DESTINATION_ONLY_BLOCK_TYPES.has('Button'), true);
    assert.equal(ANCHOR_DESTINATION_ONLY_BLOCK_TYPES.has('FormButtonBlock'), true);

    const counts = collectAnchorIdCounts({
      content: [
        section('a', 'pricing'),
        button('cta', 'pricing'),
        { type: 'FormButtonBlock', props: { id: 'submit', anchorId: 'pricing' } },
      ],
    });

    // One section owns the id; the buttons only point at it.
    assert.equal(counts.get('pricing'), 1);
  });

  void it('counts text blocks because they render the id too', () => {
    const counts = collectAnchorIdCounts({
      content: [
        section('a', 'pricing'),
        { type: 'Text', props: { id: 'text', anchorId: 'pricing' } },
      ],
    });

    assert.equal(counts.get('pricing'), 2);
  });

  void it('excludes the component asking the question', () => {
    const data = { content: [section('a', 'pricing'), section('b', 'pricing')] };

    assert.equal(collectAnchorIdCounts(data, { excludeComponentId: 'a' }).get('pricing'), 1);
    assert.equal(collectAnchorIdCounts(data, { excludeComponentId: 'b' }).get('pricing'), 1);
    assert.equal(collectAnchorIdCounts(data, { excludeComponentId: 'zzz' }).get('pricing'), 2);
  });

  void it('compares sanitized ids, so casing and hashes do not matter', () => {
    const counts = collectAnchorIdCounts({
      content: [section('a', 'Pricing'), section('b', '#pricing'), section('c', ' pricing ')],
    });

    assert.equal(counts.get('pricing'), 3);
  });

  void it('ignores blocks without an anchor id', () => {
    const counts = collectAnchorIdCounts({
      content: [section('a', ''), section('b', '   '), { type: 'Text', props: { id: 't' } }],
    });

    assert.equal(counts.size, 0);
  });

  void it('survives malformed data', () => {
    assert.equal(collectAnchorIdCounts(null).size, 0);
    assert.equal(collectAnchorIdCounts({ content: 'nope' }).size, 0);
    assert.equal(collectAnchorIdCounts({ content: [null, 42, { props: {} }] }).size, 0);
  });
});
