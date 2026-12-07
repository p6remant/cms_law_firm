import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MediaPickerDialog } from '../components/MediaPickerDialog.tsx';

void describe('media picker dialog', () => {
  void it('renders an accessible library and upload picker shell', () => {
    const markup = renderToStaticMarkup(
      createElement(MediaPickerDialog, {
        onSelect: () => undefined,
        onClose: () => undefined,
      })
    );

    assert.match(markup, /role="dialog"/);
    assert.match(markup, /aria-modal="true"/);
    assert.match(markup, /Choose image/);
    assert.match(markup, /role="tablist"/);
    assert.match(markup, /Media library/);
    assert.match(markup, /Upload new/);
    assert.match(markup, /aria-label="Search images"/);
    assert.match(markup, /Use image/);
    assert.match(markup, /No image selected/);
  });
});
