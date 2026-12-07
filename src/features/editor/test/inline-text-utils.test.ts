import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  FONT_SIZE_PX_PRESETS,
  MAX_FONT_SIZE_PX,
  MIN_FONT_SIZE_PX,
  clampFontSizePx,
  computeToolbarPosition,
  getListeningDocuments,
  hasInlineHtmlChanged,
  isEventInsideRoot,
  isHtmlContent,
  normalizeLinkUrl,
  resolveDblClickTarget,
  resolveFontSizeNumber,
  sanitizeInlineHtml,
  sanitizePastedHtml,
  shouldActivateInlineEditOnEvent,
  stripInlineAnchorTags,
  type DocumentLike,
  type ElementLike,
} from '../utils/inline-text-utils.ts';

interface MockElementOptions {
  className?: string;
  attributes?: Record<string, string>;
  parentElement?: MockElement | null;
  ownerDocument?: MockDocument | null;
  children?: MockElement[];
}

class MockDocument implements DocumentLike {
  defaultView: { parent?: { document?: DocumentLike | null } | null } | null;

  constructor(parentDoc?: DocumentLike | null) {
    this.defaultView = parentDoc ? { parent: { document: parentDoc } } : null;
  }

  addEventListener(): void {}
  removeEventListener(): void {}
}

class MockElement implements ElementLike {
  readonly tagName: string;
  readonly className: string;
  parentElement: MockElement | null;
  ownerDocument: MockDocument | null;
  private readonly attributes = new Map<string, string>();
  private readonly descendants = new Set<unknown>();

  constructor(tagName: string, options: MockElementOptions = {}) {
    this.tagName = tagName.toLowerCase();
    this.className = options.className ?? '';
    this.parentElement = options.parentElement ?? null;
    this.ownerDocument = options.ownerDocument ?? null;

    if (options.attributes) {
      for (const [key, value] of Object.entries(options.attributes)) {
        this.attributes.set(key, value);
      }
    }

    if (options.children) {
      for (const child of options.children) {
        this.descendants.add(child);
      }
    }

    let ancestor = this.parentElement;
    while (ancestor) {
      ancestor.descendants.add(this);
      ancestor = ancestor.parentElement;
    }
  }

  getAttribute(name: string): string | null {
    return this.attributes.get(name) ?? null;
  }

  contains(other: unknown): boolean {
    return other === this || this.descendants.has(other);
  }

  closest(selector: string): MockElement | null {
    const parts = selector
      .split(',')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    return findClosestMockElement(this, parts);
  }
}

function findClosestMockElement(start: MockElement, parts: string[]): MockElement | null {
  let current: MockElement | null = start;
  while (current) {
    for (const part of parts) {
      if (matchesMockSelector(current, part)) {
        return current;
      }
    }
    current = current.parentElement;
  }
  return null;
}

function matchesMockSelector(el: MockElement, selector: string): boolean {
  if (selector === "[class*='_DraggableComponent_']") {
    return el.className.includes('_DraggableComponent_');
  }

  const attrValueMatch = /^\[([^=\]]+)="([^"]*)"\]$/.exec(selector);
  if (attrValueMatch) {
    const [, attrName, expectedValue] = attrValueMatch;
    return attrName ? el.getAttribute(attrName) === expectedValue : false;
  }

  const bareAttrMatch = /^\[([^=\]]+)\]$/.exec(selector);
  if (bareAttrMatch) {
    const [, attrName] = bareAttrMatch;
    return attrName ? el.getAttribute(attrName) !== null : false;
  }

  return el.tagName === selector.toLowerCase();
}

void describe('inline-text-utils', () => {
  void describe('sanitizeInlineHtml', () => {
    void it('strips script, style, iframe, object, embed tags, inline event handlers, and dangerous URIs', () => {
      const dirty = [
        '<p onclick="alert(1)" onmouseover=steal()>',
        'Hello ',
        '<script>alert("xss")</script>',
        '<style>body { display: none; }</style>',
        '<iframe src="https://evil.example"></iframe>',
        '<object data="evil.swf"></object>',
        '<embed src="evil.swf">',
        '<a href="javascript:alert(1)" onerror=boom()>Bad Link</a>',
        '<a href="data:text/html,<script>alert(1)</script>">Data Link</a>',
        '</p>',
      ].join('');

      const clean = sanitizeInlineHtml(dirty);

      assert.strictEqual(clean.includes('<script'), false);
      assert.strictEqual(clean.includes('<style'), false);
      assert.strictEqual(clean.includes('<iframe'), false);
      assert.strictEqual(clean.includes('<object'), false);
      assert.strictEqual(clean.includes('<embed'), false);
      assert.strictEqual(clean.includes('onclick'), false);
      assert.strictEqual(clean.includes('onmouseover'), false);
      assert.strictEqual(clean.includes('onerror'), false);
      assert.strictEqual(clean.toLowerCase().includes('javascript:'), false);
      assert.strictEqual(clean.toLowerCase().includes('data:text/html'), false);
      assert.strictEqual(clean.includes('Hello '), true);
    });

    void it('preserves safe inline rich text formatting tags and attributes', () => {
      const safe =
        '<h1>Title</h1><p><strong>Bold</strong> <em>Italic</em> <u>Under</u> <s>Strike</s> <span style="color: #dc2626">Red</span> <a href="https://example.com">Link</a></p><ul><li>Item 1</li></ul><ol><li>Item 2</li></ol><br>';

      assert.strictEqual(sanitizeInlineHtml(safe), safe);
      assert.strictEqual(sanitizeInlineHtml(''), '');
    });
  });

  void describe('sanitizePastedHtml', () => {
    void it('strips Word/Google Docs noise while keeping inline formatting', () => {
      const wordHtml = [
        '<html xmlns:o="urn:schemas-microsoft-com:office:office"><head>',
        '<meta name="Generator" content="Microsoft Word 15">',
        '<style>p.MsoNormal{mso-style-name:Normal;}</style>',
        '</head><body>',
        '<p class="MsoNormal" style="margin:0;mso-margin-top-alt:auto">',
        '<b>Hello</b> <span style="color:red;mso-bidi-font-weight:bold">world</span>',
        '</p>',
        '<o:p></o:p>',
        '</body></html>',
      ].join('');

      const clean = sanitizePastedHtml(wordHtml);

      assert.strictEqual(clean.includes('<html'), false);
      assert.strictEqual(clean.includes('<head'), false);
      assert.strictEqual(clean.includes('<body'), false);
      assert.strictEqual(clean.includes('<meta'), false);
      assert.strictEqual(clean.includes('<style'), false);
      assert.strictEqual(clean.includes('class='), false);
      assert.strictEqual(clean.toLowerCase().includes('mso-'), false);
      assert.strictEqual(clean.includes('<b>Hello</b>'), true);
      assert.strictEqual(clean.includes('color:red'), true);
    });

    void it('removes comments, presentational attributes, and executable markup', () => {
      const dirty = [
        '<!-- google docs junk -->',
        '<p id="docs-internal-guid-1" align="center" style="font-size:11pt">',
        '<a href="javascript:alert(1)" onclick="steal()">Bad</a>',
        '<script>alert(1)</script>Safe',
        '</p>',
      ].join('');

      const clean = sanitizePastedHtml(dirty);

      assert.strictEqual(clean.includes('<!--'), false);
      assert.strictEqual(clean.includes('id='), false);
      assert.strictEqual(clean.includes('align='), false);
      assert.strictEqual(clean.includes('onclick'), false);
      assert.strictEqual(clean.toLowerCase().includes('javascript:'), false);
      assert.strictEqual(clean.includes('<script'), false);
      assert.strictEqual(clean.includes('Safe'), true);
    });

    void it('returns an empty string for empty input', () => {
      assert.strictEqual(sanitizePastedHtml(''), '');
      assert.strictEqual(sanitizePastedHtml(undefined as unknown as string), '');
    });
  });

  void describe('stripInlineAnchorTags', () => {
    void it('removes anchor tags while keeping their contents', () => {
      assert.strictEqual(
        stripInlineAnchorTags('<a href="/plans" target="_blank">See plans</a> now'),
        'See plans now'
      );
    });

    void it('removes nested and unclosed anchor tags', () => {
      assert.strictEqual(stripInlineAnchorTags('a<a b>c</a>d<a e>f'), 'acdf');
    });

    void it('leaves non-anchor markup untouched', () => {
      assert.strictEqual(stripInlineAnchorTags('<strong>Hi</strong>'), '<strong>Hi</strong>');
    });

    void it('returns an empty string for empty input', () => {
      assert.strictEqual(stripInlineAnchorTags(''), '');
      assert.strictEqual(stripInlineAnchorTags(undefined as unknown as string), '');
    });
  });

  void describe('computeToolbarPosition', () => {
    const base = {
      anchorTop: 300,
      anchorBottom: 340,
      anchorLeft: 400,
      anchorWidth: 200,
      toolbarWidth: 300,
      toolbarHeight: 40,
      viewportWidth: 1000,
      viewportHeight: 800,
    };

    void it('centers above the block and reports viewport-relative offsets', () => {
      const position = computeToolbarPosition(base);
      assert.deepEqual(position, { top: 252, left: 350, placement: 'above' });
    });

    void it('flips below the block when there is no room above', () => {
      const position = computeToolbarPosition({ ...base, anchorTop: 20, anchorBottom: 60 });
      assert.deepEqual(position, { top: 68, left: 350, placement: 'below' });
    });

    void it('clamps horizontally inside the viewport on both edges', () => {
      const nearLeft = computeToolbarPosition({ ...base, anchorLeft: 0, anchorWidth: 100 });
      assert.equal(nearLeft.left, 8);

      const nearRight = computeToolbarPosition({ ...base, anchorLeft: 900, anchorWidth: 100 });
      assert.equal(nearRight.left, 692);
    });

    void it('keeps the toolbar visible when neither side has enough room', () => {
      const position = computeToolbarPosition({
        ...base,
        anchorTop: 4,
        anchorBottom: 24,
        viewportHeight: 60,
      });
      assert.equal(position.placement, 'below');
      assert.equal(position.top, 12);
    });
  });

  void describe('isHtmlContent', () => {
    void it('detects HTML tags while returning false for plain text', () => {
      assert.strictEqual(isHtmlContent('<p>Hello</p>'), true);
      assert.strictEqual(isHtmlContent('Plain text <strong>bold</strong>'), true);
      assert.strictEqual(isHtmlContent('Plain text only'), false);
      assert.strictEqual(isHtmlContent('3 < 5 and 7 > 2'), false);
    });
  });

  void describe('clampFontSizePx and resolveFontSizeNumber', () => {
    void it('exposes expected font size bounds and presets', () => {
      assert.strictEqual(MIN_FONT_SIZE_PX, 8);
      assert.strictEqual(MAX_FONT_SIZE_PX, 200);
      assert.deepEqual(
        FONT_SIZE_PX_PRESETS,
        [8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72]
      );
    });

    void it('clamps finite numbers to [8, 200] and falls back to 16 for non-finite values', () => {
      assert.strictEqual(clampFontSizePx(4), 8);
      assert.strictEqual(clampFontSizePx(250), 200);
      assert.strictEqual(clampFontSizePx(18.6), 19);
      assert.strictEqual(clampFontSizePx(Number.NaN), 16);
      assert.strictEqual(clampFontSizePx(Number.POSITIVE_INFINITY), 16);
      assert.strictEqual(clampFontSizePx(Number.NEGATIVE_INFINITY), 16);
    });

    void it('resolves font size in priority order: fontSizePx > fontSizeRem > size', () => {
      assert.strictEqual(resolveFontSizeNumber('sm', 24, '2rem'), 24);
      assert.strictEqual(resolveFontSizeNumber('sm', 260, '2rem'), 200);
      assert.strictEqual(resolveFontSizeNumber('sm', 4, '1.5rem'), 24);
      assert.strictEqual(resolveFontSizeNumber('sm', undefined, '2rem'), 32);
      assert.strictEqual(resolveFontSizeNumber('sm', undefined, undefined), 14);
      assert.strictEqual(resolveFontSizeNumber('lg', undefined, undefined), 18);
      assert.strictEqual(resolveFontSizeNumber('base', undefined, undefined), 16);
      assert.strictEqual(resolveFontSizeNumber(undefined, undefined, undefined), 16);
    });
  });

  void describe('normalizeLinkUrl', () => {
    void it('normalizes domains without scheme, preserves allowed schemes, and rejects dangerous schemes', () => {
      assert.strictEqual(normalizeLinkUrl('  example.com/about  '), 'https://example.com/about');
      assert.strictEqual(normalizeLinkUrl('https://example.com'), 'https://example.com');
      assert.strictEqual(normalizeLinkUrl('http://example.com'), 'http://example.com');
      assert.strictEqual(normalizeLinkUrl('mailto:team@example.com'), 'mailto:team@example.com');
      assert.strictEqual(normalizeLinkUrl('tel:+15551234567'), 'tel:+15551234567');
      assert.strictEqual(normalizeLinkUrl('/practice-areas'), '/practice-areas');
      assert.strictEqual(normalizeLinkUrl('#contact'), '#contact');
      assert.strictEqual(normalizeLinkUrl(''), '');
      assert.strictEqual(normalizeLinkUrl('   '), '');
      assert.strictEqual(normalizeLinkUrl('javascript:alert(1)'), '');
      assert.strictEqual(normalizeLinkUrl('  JAVASCRIPT :void(0) '), '');
      assert.strictEqual(normalizeLinkUrl('data:text/html,<script>alert(1)</script>'), '');
    });
  });

  void describe('hasInlineHtmlChanged', () => {
    void it('detects meaningful HTML changes while ignoring whitespace and stripped scripts', () => {
      assert.strictEqual(hasInlineHtmlChanged('  <p>Hello</p>  ', '<p>Hello</p>'), false);
      assert.strictEqual(
        hasInlineHtmlChanged('<p>Hello</p><script>evil()</script>', '<p>Hello</p>'),
        false
      );
      assert.strictEqual(
        hasInlineHtmlChanged('<p><strong>Hello</strong></p>', '<p>Hello</p>'),
        true
      );
    });
  });

  void describe('resolveDblClickTarget and shouldActivateInlineEditOnEvent', () => {
    void it('prefers _DraggableComponent_, falls back to [data-puck-component], then rootEl', () => {
      const draggable = new MockElement('div', {
        className: '_DraggableComponent_abc123',
        attributes: { 'data-puck-component': 'Text' },
      });
      const puckOnly = new MockElement('div', {
        attributes: { 'data-puck-component': 'Text' },
      });
      const rootInDraggable = new MockElement('div', { parentElement: draggable });
      const rootInPuck = new MockElement('div', { parentElement: puckOnly });
      const standaloneRoot = new MockElement('div');

      assert.strictEqual(resolveDblClickTarget(rootInDraggable), draggable);
      assert.strictEqual(resolveDblClickTarget(rootInPuck), puckOnly);
      assert.strictEqual(resolveDblClickTarget(standaloneRoot), standaloneRoot);
      assert.strictEqual(resolveDblClickTarget(null), null);
      assert.strictEqual(resolveDblClickTarget(undefined), null);
    });

    void it('activates strictly on dblclick outside resize handles and toolbars', () => {
      const contentPara = new MockElement('p');
      const textNodeTarget = { parentElement: contentPara };
      const resizeHandle = new MockElement('div', {
        attributes: { 'data-resize-handle': 'true' },
      });
      const resizeHandleChild = new MockElement('span', { parentElement: resizeHandle });
      const toolbar = new MockElement('div', {
        attributes: { role: 'toolbar' },
      });
      const toolbarButton = new MockElement('button', { parentElement: toolbar });

      assert.strictEqual(
        shouldActivateInlineEditOnEvent({ type: 'dblclick', target: contentPara }),
        true
      );
      assert.strictEqual(
        shouldActivateInlineEditOnEvent({ type: 'dblclick', target: textNodeTarget }),
        true
      );
      assert.strictEqual(
        shouldActivateInlineEditOnEvent({ type: 'dblclick', target: resizeHandleChild }),
        false
      );
      assert.strictEqual(
        shouldActivateInlineEditOnEvent({ type: 'dblclick', target: toolbarButton }),
        false
      );

      for (const nonDblClick of [
        'click',
        'pointerdown',
        'mouseenter',
        'mouseover',
        'pointerenter',
      ]) {
        assert.strictEqual(
          shouldActivateInlineEditOnEvent({ type: nonDblClick, target: contentPara }),
          false
        );
      }

      assert.strictEqual(shouldActivateInlineEditOnEvent(null), false);
      assert.strictEqual(shouldActivateInlineEditOnEvent(undefined), false);
    });
  });

  void describe('getListeningDocuments and isEventInsideRoot', () => {
    void it('deduplicates same-document references and includes both iframe and parent documents when distinct', () => {
      const parentDoc = new MockDocument();
      const iframeDoc = new MockDocument(parentDoc);
      const rootInIframe = new MockElement('div', { ownerDocument: iframeDoc });

      assert.deepStrictEqual(getListeningDocuments(rootInIframe), [iframeDoc, parentDoc]);

      const sameDoc = new MockDocument();
      sameDoc.defaultView = { parent: { document: sameDoc } };
      const rootInSameDoc = new MockElement('div', { ownerDocument: sameDoc });

      assert.deepStrictEqual(getListeningDocuments(rootInSameDoc), [sameDoc]);
      assert.deepStrictEqual(getListeningDocuments(null), []);
    });

    void it('safely checks cross-realm node containment', () => {
      const root = new MockElement('div');
      const child = new MockElement('span', { parentElement: root });
      const outside = new MockElement('div');

      assert.strictEqual(isEventInsideRoot(root, root), true);
      assert.strictEqual(isEventInsideRoot(child, root), true);
      assert.strictEqual(isEventInsideRoot(outside, root), false);
      assert.strictEqual(isEventInsideRoot(null, root), false);
      assert.strictEqual(isEventInsideRoot(undefined, root), false);
      assert.strictEqual(isEventInsideRoot(child, null), false);
      assert.strictEqual(isEventInsideRoot(child, {}), false);
    });
  });
});
