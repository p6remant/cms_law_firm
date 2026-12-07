import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BLOCK_FORMAT_OPTIONS,
  COLOR_SWATCHES,
  commitFontSizeDraft,
  detectActiveFormats,
  normalizeColorToHex,
  stepFontSizePreset,
  type QueryCommandDocumentLike,
  type SelectionLike,
  type StyleLike,
  type ToolbarNodeLike,
} from '../utils/inline-toolbar-utils.ts';

interface MockNodeOptions {
  nodeType?: number;
  parentElement?: MockNode | null;
  parentNode?: MockNode | null;
  style?: StyleLike;
  attributes?: Record<string, string>;
}

class MockNode implements ToolbarNodeLike {
  readonly nodeType: number;
  readonly tagName?: string;
  readonly nodeName: string;
  parentElement: MockNode | null;
  parentNode: MockNode | null;
  style?: StyleLike;
  private readonly attributes = new Map<string, string>();

  constructor(name: string, options: MockNodeOptions = {}) {
    this.nodeType = options.nodeType ?? (name === '#text' ? 3 : 1);
    this.nodeName = name === '#text' ? '#text' : name.toUpperCase();
    if (this.nodeType === 1) {
      this.tagName = name.toUpperCase();
    }
    this.parentElement = options.parentElement ?? null;
    this.parentNode = options.parentNode ?? this.parentElement;
    this.style = options.style;

    if (options.attributes) {
      for (const [key, value] of Object.entries(options.attributes)) {
        this.attributes.set(key, value);
      }
    }
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }
}

void describe('inline-toolbar-utils', () => {
  void describe('constants', () => {
    void it('exports expected block format options and color swatches', () => {
      assert.deepEqual(
        BLOCK_FORMAT_OPTIONS.map((o) => [o.value, o.tag, o.defaultPx]),
        [
          ['header', 'h1', 28],
          ['subheader', 'h2', 22],
          ['body', 'p', 16],
        ]
      );
      assert.ok(COLOR_SWATCHES.includes('#0f172a'));
      assert.ok(COLOR_SWATCHES.includes('#2563eb'));
    });
  });

  void describe('normalizeColorToHex', () => {
    void it('normalizes 3-digit and 6-digit hex strings to lowercase #rrggbb', () => {
      assert.equal(normalizeColorToHex('#abc'), '#aabbcc');
      assert.equal(normalizeColorToHex(' #FFF '), '#ffffff');
      assert.equal(normalizeColorToHex('#2563EB'), '#2563eb');
      assert.equal(normalizeColorToHex('#0f172a'), '#0f172a');
    });

    void it('normalizes rgb() and rgba() strings to lowercase #rrggbb', () => {
      assert.equal(normalizeColorToHex('rgb(37, 99, 235)'), '#2563eb');
      assert.equal(normalizeColorToHex('rgba(15, 23, 42, 1)'), '#0f172a');
      assert.equal(normalizeColorToHex('rgba(220, 38, 38, 0.5)'), '#dc2626');
    });

    void it('returns null for transparent, inherit, empty, and invalid inputs', () => {
      assert.equal(normalizeColorToHex(''), null);
      assert.equal(normalizeColorToHex('   '), null);
      assert.equal(normalizeColorToHex('inherit'), null);
      assert.equal(normalizeColorToHex('transparent'), null);
      assert.equal(normalizeColorToHex('rgba(0, 0, 0, 0)'), null);
      assert.equal(normalizeColorToHex('not-a-color'), null);
      assert.equal(normalizeColorToHex(null), null);
      assert.equal(normalizeColorToHex(undefined), null);
    });
  });

  void describe('detectActiveFormats', () => {
    void it('detects nested bold, italic, underline, strikeThrough, and link href from selection ancestors', () => {
      const editable = new MockNode('div');
      const p = new MockNode('p', { parentElement: editable });
      const strong = new MockNode('strong', { parentElement: p });
      const em = new MockNode('em', { parentElement: strong });
      const u = new MockNode('u', { parentElement: em });
      const s = new MockNode('s', { parentElement: u });
      const a = new MockNode('a', {
        parentElement: s,
        attributes: { href: 'https://example.com', target: '_blank' },
      });
      const text = new MockNode('#text', { parentElement: a });

      const selection: SelectionLike = {
        anchorNode: text,
        focusNode: text,
      };

      const formats = detectActiveFormats({
        editableEl: editable,
        selection,
        fallbackFontSizePx: 16,
        fallbackColor: '#0f172a',
      });

      assert.deepEqual(formats, {
        bold: true,
        italic: true,
        underline: true,
        strikeThrough: true,
        link: true,
        linkHref: 'https://example.com',
        linkTarget: '_blank',
        unorderedList: false,
        orderedList: false,
        color: '#0f172a',
        styleVariant: 'body',
      });
    });

    void it('prefers innermost inline color over block fallbackColor and falls back when absent', () => {
      const editable = new MockNode('div');
      const p = new MockNode('p', { parentElement: editable });
      const coloredSpan = new MockNode('span', {
        parentElement: p,
        style: { color: 'rgb(220, 38, 38)' },
      });
      const coloredText = new MockNode('#text', { parentElement: coloredSpan });

      const withInlineColor = detectActiveFormats({
        editableEl: editable,
        selection: { anchorNode: coloredText },
        fallbackFontSizePx: 16,
        fallbackColor: 'rgb(15, 23, 42)',
      });
      assert.equal(withInlineColor.color, '#dc2626');

      const plainText = new MockNode('#text', { parentElement: p });
      const withoutInlineColor = detectActiveFormats({
        editableEl: editable,
        selection: { anchorNode: plainText },
        fallbackFontSizePx: 16,
        fallbackColor: 'rgb(15, 23, 42)',
      });
      assert.equal(withoutInlineColor.color, '#0f172a');
    });

    void it('reports only the innermost list type for nested <ul> and <ol> lists', () => {
      const editable = new MockNode('div');
      const ol = new MockNode('ol', { parentElement: editable });
      const outerLi = new MockNode('li', { parentElement: ol });
      const ul = new MockNode('ul', { parentElement: outerLi });
      const innerLi = new MockNode('li', { parentElement: ul });
      const textInUl = new MockNode('#text', { parentElement: innerLi });

      const nestedUl = detectActiveFormats({
        editableEl: editable,
        selection: { anchorNode: textInUl },
        fallbackFontSizePx: 16,
      });
      assert.equal(nestedUl.unorderedList, true);
      assert.equal(nestedUl.orderedList, false);

      const ulOuter = new MockNode('ul', { parentElement: editable });
      const olInner = new MockNode('ol', { parentElement: ulOuter });
      const liInner = new MockNode('li', { parentElement: olInner });
      const textInOl = new MockNode('#text', { parentElement: liInner });

      const nestedOl = detectActiveFormats({
        editableEl: editable,
        selection: { anchorNode: textInOl },
        fallbackFontSizePx: 16,
      });
      assert.equal(nestedOl.unorderedList, false);
      assert.equal(nestedOl.orderedList, true);
    });

    void it('resolves styleVariant for h1, h2, and p regardless of fallback size', () => {
      const editable = new MockNode('div');

      const h1 = new MockNode('h1', { parentElement: editable });
      assert.equal(
        detectActiveFormats({
          editableEl: editable,
          selection: { anchorNode: new MockNode('#text', { parentElement: h1 }) },
          fallbackFontSizePx: 28,
        }).styleVariant,
        'header'
      );

      const h2 = new MockNode('h2', { parentElement: editable });
      assert.equal(
        detectActiveFormats({
          editableEl: editable,
          selection: { anchorNode: new MockNode('#text', { parentElement: h2 }) },
          fallbackFontSizePx: 22,
        }).styleVariant,
        'subheader'
      );

      const p = new MockNode('p', { parentElement: editable });
      assert.equal(
        detectActiveFormats({
          editableEl: editable,
          selection: { anchorNode: new MockNode('#text', { parentElement: p }) },
          fallbackFontSizePx: 14,
        }).styleVariant,
        'body'
      );

      assert.equal(
        detectActiveFormats({
          editableEl: editable,
          selection: { anchorNode: new MockNode('#text', { parentElement: p }) },
          fallbackFontSizePx: 16,
        }).styleVariant,
        'body'
      );
    });

    void it('uses queryCommandState fallback and handles queryCommandState exceptions safely', () => {
      const editable = new MockNode('div');
      const text = new MockNode('#text', { parentElement: editable });

      const docWithState: QueryCommandDocumentLike = {
        queryCommandState(cmd: string) {
          return cmd === 'bold' || cmd === 'italic' || cmd === 'insertOrderedList';
        },
      };

      const withFallback = detectActiveFormats({
        doc: docWithState,
        editableEl: editable,
        selection: { anchorNode: text },
        fallbackFontSizePx: 16,
      });

      assert.equal(withFallback.bold, true);
      assert.equal(withFallback.italic, true);
      assert.equal(withFallback.underline, false);
      assert.equal(withFallback.orderedList, true);
      assert.equal(withFallback.unorderedList, false);

      const throwingDoc: QueryCommandDocumentLike = {
        queryCommandState() {
          throw new Error('Selection not in document');
        },
      };

      const safeResult = detectActiveFormats({
        doc: throwingDoc,
        editableEl: editable,
        selection: { anchorNode: text },
        fallbackFontSizePx: 16,
      });

      assert.equal(safeResult.bold, false);
      assert.equal(safeResult.italic, false);
      assert.equal(safeResult.orderedList, false);
    });

    void it('detects inline CSS styles without wrapper tags', () => {
      const editable = new MockNode('div');
      const span = new MockNode('span', {
        parentElement: editable,
        style: {
          fontWeight: '700',
          fontStyle: 'italic',
          textDecoration: 'underline line-through',
        },
      });
      const text = new MockNode('#text', { parentElement: span });

      const formats = detectActiveFormats({
        editableEl: editable,
        selection: { anchorNode: text },
        fallbackFontSizePx: 16,
      });

      assert.equal(formats.bold, true);
      assert.equal(formats.italic, true);
      assert.equal(formats.underline, true);
      assert.equal(formats.strikeThrough, true);
    });
  });

  void describe('stepFontSizePreset', () => {
    void it('steps up and down from exact presets and intermediate values', () => {
      assert.equal(stepFontSizePreset(16, 'up'), 18);
      assert.equal(stepFontSizePreset(16, 'down'), 14);
      assert.equal(stepFontSizePreset(15, 'up'), 16);
      assert.equal(stepFontSizePreset(15, 'down'), 14);
    });

    void it('clamps to min and max preset boundaries', () => {
      assert.equal(stepFontSizePreset(8, 'down'), 8);
      assert.equal(stepFontSizePreset(4, 'down'), 8);
      assert.equal(stepFontSizePreset(72, 'up'), 72);
      assert.equal(stepFontSizePreset(100, 'up'), 72);
    });
  });

  void describe('commitFontSizeDraft', () => {
    void it('parses valid numeric drafts and clamps to [MIN_FONT_SIZE_PX, MAX_FONT_SIZE_PX]', () => {
      assert.equal(commitFontSizeDraft('24', 16), 24);
      assert.equal(commitFontSizeDraft(' 18.6 ', 16), 19);
      assert.equal(commitFontSizeDraft('2', 16), 8);
      assert.equal(commitFontSizeDraft('999', 16), 200);
    });

    void it('falls back to fallbackPx for empty or non-numeric drafts', () => {
      assert.equal(commitFontSizeDraft('', 18), 18);
      assert.equal(commitFontSizeDraft('   ', 18), 18);
      assert.equal(commitFontSizeDraft('abc', 18), 18);
      assert.equal(commitFontSizeDraft('12px', 18), 18);
    });
  });
});
