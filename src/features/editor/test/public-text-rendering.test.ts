import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isHtmlContent,
  resolvePublicTextRenderState,
  sanitizeInlineHtml,
} from '../utils/inline-text-utils.ts';

void describe('public-text-rendering', () => {
  void describe('legacy plain-text Text payloads', () => {
    void it('resolves plain sentences and multiline text to text mode without modification', () => {
      const sentence = resolvePublicTextRenderState({
        content: 'Trusted legal counsel for complex commercial disputes.',
        size: 'base',
        align: 'left',
      });
      assert.strictEqual(sentence.mode, 'text');
      assert.strictEqual(sentence.text, 'Trusted legal counsel for complex commercial disputes.');
      assert.strictEqual(sentence.html, '');

      const multiline = 'Line one of legacy text.\nLine two with & special characters.';
      const multilineState = resolvePublicTextRenderState({ content: multiline });
      assert.strictEqual(multilineState.mode, 'text');
      assert.strictEqual(multilineState.text, multiline);
    });

    void it('does not misclassify angle-bracket comparisons like x<y and y>z as HTML', () => {
      assert.strictEqual(isHtmlContent('x<y and y>z'), false);
      assert.strictEqual(isHtmlContent('3 < 5 and 7 > 2'), false);
      assert.strictEqual(isHtmlContent('a<b'), false);

      const state = resolvePublicTextRenderState({ content: 'x<y and y>z' });
      assert.strictEqual(state.mode, 'text');
      assert.strictEqual(state.text, 'x<y and y>z');
      assert.strictEqual(state.html, '');
    });

    void it('handles empty, nullish, and non-string content safely', () => {
      assert.strictEqual(isHtmlContent(''), false);
      assert.strictEqual(isHtmlContent(null as unknown as string), false);
      assert.strictEqual(isHtmlContent(undefined as unknown as string), false);

      const emptyState = resolvePublicTextRenderState({ content: '' });
      assert.strictEqual(emptyState.mode, 'text');
      assert.strictEqual(emptyState.text, '');
      assert.strictEqual(emptyState.html, '');

      const nullState = resolvePublicTextRenderState({ content: null });
      assert.strictEqual(nullState.mode, 'text');
      assert.strictEqual(nullState.text, '');
      assert.strictEqual(nullState.html, '');

      const undefinedState = resolvePublicTextRenderState({});
      assert.strictEqual(undefinedState.mode, 'text');
      assert.strictEqual(undefinedState.text, '');
      assert.strictEqual(undefinedState.html, '');
    });
  });

  void describe('rich HTML Text and RichText payloads', () => {
    void it('preserves safe inline and block formatting in html mode', () => {
      const richHtml = [
        '<h1>Heading 1</h1>',
        '<h2>Heading 2</h2>',
        '<h3>Heading 3</h3>',
        '<h4>Heading 4</h4>',
        '<p><strong>Bold</strong> <em>Italic</em> <u>Underline</u> <s>Strike</s></p>',
        '<ul><li>Bullet item</li></ul>',
        '<ol><li>Ordered item</li></ol>',
        '<p><a href="https://example.com">External Link</a> <span style="color: #0f172a">Colored</span></p>',
      ].join('');

      assert.strictEqual(isHtmlContent(richHtml), true);

      const state = resolvePublicTextRenderState({
        content: richHtml,
        size: 'base',
        align: 'left',
      });
      assert.strictEqual(state.mode, 'html');
      assert.strictEqual(state.html, richHtml);
    });
  });

  void describe('XSS sanitization', () => {
    void it('strips dangerous executable tags and attributes from sanitizeInlineHtml and resolvePublicTextRenderState', () => {
      const vectors = [
        '<script>alert(1)</script><p>Safe</p>',
        '<style>body{display:none}</style><p>Safe</p>',
        '<iframe src="https://evil.example"></iframe><p>Safe</p>',
        '<svg onload=alert(1)><circle cx="10" cy="10" r="5"></circle></svg><p>Safe</p>',
        '<math><mi>x</mi></math><p>Safe</p>',
        '<form action="https://evil.example"><input type="text"><textarea></textarea><button formaction="https://evil.example">Submit</button></form><p>Safe</p>',
        '<meta http-equiv="refresh" content="0;url=https://evil.example"><base href="https://evil.example"><link rel="stylesheet" href="https://evil.example"><p>Safe</p>',
        '<img src=x onerror=alert(1)><p>Safe</p>',
        '<iframe srcdoc="<script>alert(1)</script>"></iframe><p>Safe</p>',
        '<a href="javascript:alert(1)">Link</a><p>Safe</p>',
        '<a href=javascript:alert(1)>Unquoted</a><p>Safe</p>',
        '<a href="java\tscript:alert(1)">Tab</a><p>Safe</p>',
        '<a href="data:text/html,<script>alert(1)</script>">DataHTML</a><p>Safe</p>',
        '<img src="data:image/svg+xml,<svg onload=alert(1)>"><p>Safe</p>',
        '<span style="background:url(javascript:alert(1))">Styled</span><p>Safe</p>',
        '<span style="width:expression(alert(1))">Expr</span><p>Safe</p>',
      ];

      for (const payload of vectors) {
        const sanitized = sanitizeInlineHtml(payload);
        const state = resolvePublicTextRenderState({ content: payload });

        for (const output of [sanitized, state.html]) {
          const lower = output.toLowerCase();
          assert.strictEqual(lower.includes('<script'), false, `Unexpected <script in: ${output}`);
          assert.strictEqual(lower.includes('<style'), false, `Unexpected <style in: ${output}`);
          assert.strictEqual(lower.includes('<iframe'), false, `Unexpected <iframe in: ${output}`);
          assert.strictEqual(lower.includes('<svg'), false, `Unexpected <svg in: ${output}`);
          assert.strictEqual(lower.includes('<math'), false, `Unexpected <math in: ${output}`);
          assert.strictEqual(lower.includes('<form'), false, `Unexpected <form in: ${output}`);
          assert.strictEqual(lower.includes('<input'), false, `Unexpected <input in: ${output}`);
          assert.strictEqual(
            lower.includes('<textarea'),
            false,
            `Unexpected <textarea in: ${output}`
          );
          assert.strictEqual(lower.includes('<button'), false, `Unexpected <button in: ${output}`);
          assert.strictEqual(lower.includes('<meta'), false, `Unexpected <meta in: ${output}`);
          assert.strictEqual(lower.includes('<base'), false, `Unexpected <base in: ${output}`);
          assert.strictEqual(lower.includes('<link'), false, `Unexpected <link in: ${output}`);
          assert.strictEqual(lower.includes('onload='), false, `Unexpected onload= in: ${output}`);
          assert.strictEqual(
            lower.includes('onerror='),
            false,
            `Unexpected onerror= in: ${output}`
          );
          assert.strictEqual(
            lower.includes('formaction='),
            false,
            `Unexpected formaction= in: ${output}`
          );
          assert.strictEqual(lower.includes('srcdoc='), false, `Unexpected srcdoc= in: ${output}`);
          assert.strictEqual(
            /j\s*a\s*v\s*a\s*s\s*c\s*r\s*i\s*p\s*t\s*:/i.test(output),
            false,
            `Unexpected javascript: in: ${output}`
          );
          assert.strictEqual(
            /data\s*:\s*text\/html/i.test(output),
            false,
            `Unexpected data:text/html in: ${output}`
          );
          assert.strictEqual(
            /data\s*:\s*image\/svg\+xml/i.test(output),
            false,
            `Unexpected data:image/svg+xml in: ${output}`
          );
          assert.strictEqual(
            /expression\s*\(/i.test(output),
            false,
            `Unexpected expression( in: ${output}`
          );
          assert.strictEqual(
            output.includes('<p>Safe</p>'),
            true,
            `Safe content missing in: ${output}`
          );
        }
      }
    });
  });

  void describe('fontSize, color, and align resolution', () => {
    void it('resolves fontSizePx, fontSizeRem, size presets, color, and align for Text and RichText', () => {
      const explicitPx = resolvePublicTextRenderState({
        content: '<p>Explicit px</p>',
        fontSizePx: 28,
        fontSizeRem: '1.25rem',
        size: 'sm',
        color: ' #0f172a ',
        align: 'center',
      });
      assert.strictEqual(explicitPx.fontSizePx, 28);
      assert.strictEqual(explicitPx.color, '#0f172a');
      assert.strictEqual(explicitPx.align, 'center');

      const remState = resolvePublicTextRenderState({
        content: '<h2>RichText</h2>',
        fontSizeRem: '1.5rem',
        size: 'sm',
        align: 'right',
      });
      assert.strictEqual(remState.fontSizePx, 24);
      assert.strictEqual(remState.color, undefined);
      assert.strictEqual(remState.align, 'right');

      assert.strictEqual(
        resolvePublicTextRenderState({ content: 'sm', size: 'sm' }).fontSizePx,
        14
      );
      assert.strictEqual(
        resolvePublicTextRenderState({ content: 'base', size: 'base' }).fontSizePx,
        16
      );
      assert.strictEqual(
        resolvePublicTextRenderState({ content: 'lg', size: 'lg' }).fontSizePx,
        18
      );
      assert.strictEqual(
        resolvePublicTextRenderState({ content: 'default', color: '' }).color,
        undefined
      );
      assert.strictEqual(resolvePublicTextRenderState({ content: 'default' }).align, 'left');
    });

    void it('passes through a trimmed font family and ignores empty values', () => {
      assert.strictEqual(
        resolvePublicTextRenderState({ content: 'Text', fontFamily: ' Georgia, serif ' })
          .fontFamily,
        'Georgia, serif'
      );
      assert.strictEqual(
        resolvePublicTextRenderState({ content: 'Text', fontFamily: '' }).fontFamily,
        undefined
      );
      assert.strictEqual(resolvePublicTextRenderState({ content: 'Text' }).fontFamily, undefined);
    });
  });
});
