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
    assert.match(markup, /Nothing selected/);
    assert.match(markup, /auto-rows-\[12\.5rem\]/);
    assert.match(markup, /h-\[28\.25rem\]/);
  });

  void it('renders video-specific copy when the picker is asked for videos', () => {
    const markup = renderToStaticMarkup(
      createElement(MediaPickerDialog, {
        mediaType: 'video',
        onSelect: () => undefined,
        onClose: () => undefined,
      })
    );

    assert.match(markup, /Choose video/);
    assert.match(markup, /aria-label="Search videos"/);
    assert.match(markup, /Use video/);
    assert.match(markup, /data-media-picker-dialog="true"/);
  });
});
