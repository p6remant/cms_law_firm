import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { migrateLegacyFaqData } from '@/features/editor/utils/faq-utils';
import { normalizeWebsiteContent } from '@/features/editor/utils/website-upsert';
import type { PuckPageData } from '@/features/editor/types';

type UnknownRecord = Record<string, unknown>;

function record(value: unknown): UnknownRecord {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value));
  return value as UnknownRecord;
}

function node(value: unknown): { type: string; props: UnknownRecord } {
  const candidate = record(value);
  assert.equal(typeof candidate.type, 'string');
  return { type: candidate.type as string, props: record(candidate.props) };
}

/** The first accordion/list inside the first section of a page. */
function listOf(data: PuckPageData): { type: string; props: UnknownRecord } {
  const section = record(data.content[0]);
  const items = record(section.props).items;
  assert.ok(Array.isArray(items), 'the section should hold its children');
  return node(items[0]);
}

function legacyRow(id: string, question: string, answer: string): UnknownRecord {
  return {
    type: 'FaqItem',
    props: {
      id,
      question: [{ type: 'Text', props: { id: `${id}-q`, content: question } }],
      answer: [{ type: 'Text', props: { id: `${id}-a`, content: answer } }],
    },
  };
}

function legacyListData(separated: boolean): PuckPageData {
  return {
    root: { props: { title: 'Firm' } },
    content: [
      {
        type: 'FAQ1',
        props: {
          items: [
            {
              type: 'FaqList',
              props: {
                id: 'faq-list-1',
                separated,
                items: [
                  legacyRow('row-1', 'How do we get started?', 'Reach out through the form.'),
                  legacyRow('row-2', 'What are the timelines?', 'Shared at kickoff.'),
                ],
              },
            },
          ],
        },
      },
    ],
  } as unknown as PuckPageData;
}

void describe('legacy faq migration', () => {
  void it('replaces the list with an Accordion block and lifts the copy', () => {
    const list = listOf(migrateLegacyFaqData(legacyListData(false)));

    assert.equal(list.type, 'AccordionGroupBlock');
    assert.equal(list.props.id, 'faq-list-1');
    assert.deepEqual(list.props.items, [
      { label: 'How do we get started?', description: 'Reach out through the form.' },
      { label: 'What are the timelines?', description: 'Shared at kickoff.' },
    ]);
    assert.equal(list.props.allowMultipleOpen, false);
    assert.equal(list.props.expandIcon, 'chevron');
    assert.equal(list.props.defaultOpenIndex, -1);
  });

  void it('keeps the centered preset gap as accordion padding', () => {
    const separated = listOf(migrateLegacyFaqData(legacyListData(true)));
    assert.deepEqual(record(separated.props.layout).paddingBox, {
      mode: 'all',
      top: 40,
      right: 0,
      bottom: 0,
      left: 0,
    });

    const flush = listOf(migrateLegacyFaqData(legacyListData(false)));
    assert.equal(record(record(flush.props.layout).paddingBox).top, 0);
  });

  void it('does not mutate the saved content it was given', () => {
    const data = legacyListData(true);
    migrateLegacyFaqData(data);

    assert.equal(listOf(data).type, 'FaqList');
  });

  void it('returns the input untouched when no legacy list exists', () => {
    const data: PuckPageData = {
      root: { props: { title: 'Plain' } },
      content: [
        {
          type: 'Text',
          props: {
            id: 'text-1',
            content: 'Hello',
            align: 'left',
            size: 'base',
            layout: { padding: '0px' },
          },
        },
      ],
    };

    assert.strictEqual(migrateLegacyFaqData(data), data);
  });

  void it('falls back to empty copy when a row lost its slots', () => {
    const data = {
      root: { props: {} },
      content: [
        {
          type: 'FAQ1',
          props: {
            items: [
              {
                type: 'FaqList',
                props: { items: [{ type: 'FaqItem', props: { id: 'orphan' } }] },
              },
            ],
          },
        },
      ],
    } as unknown as PuckPageData;

    assert.deepEqual(listOf(migrateLegacyFaqData(data)).props.items, [
      { label: '', description: '' },
    ]);
  });
});

void describe('website content normalization', () => {
  void it('converts FAQ sections before the editor or preview sees them', () => {
    const list = listOf(normalizeWebsiteContent(legacyListData(true)));

    assert.equal(list.type, 'AccordionGroupBlock');
    assert.equal(record(record(list.props.layout).paddingBox).top, 40);
  });
});
