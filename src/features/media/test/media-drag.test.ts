import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MEDIA_DRAG_MIME,
  hasMediaDragPayload,
  readMediaDragPayload,
  writeMediaDragPayload,
  type MediaDragPayload,
} from '../drag.ts';

const payload: MediaDragPayload = {
  url: 'https://cdn.example.com/team.jpg',
  name: 'team.jpg',
  kind: 'image',
};

void describe('media drag payload', () => {
  void it('writes the payload as JSON with a text fallback', () => {
    const written = new Map<string, string>();
    const dataTransfer = {
      effectAllowed: 'none',
      setData: (format: string, data: string) => {
        written.set(format, data);
      },
    };

    writeMediaDragPayload(dataTransfer, payload);

    assert.equal(dataTransfer.effectAllowed, 'copy');
    assert.equal(written.get('text/plain'), payload.url);
    assert.deepEqual(JSON.parse(written.get(MEDIA_DRAG_MIME) ?? '{}'), payload);
  });

  void it('only accepts the media type while dragging', () => {
    assert.equal(hasMediaDragPayload({ types: [MEDIA_DRAG_MIME] }), true);
    assert.equal(hasMediaDragPayload({ types: ['text/plain'] }), false);
    assert.equal(hasMediaDragPayload({}), false);
    assert.equal(hasMediaDragPayload(null), false);
  });

  void it('reads a valid payload on drop', () => {
    const dataTransfer = {
      getData: (format: string) => (format === MEDIA_DRAG_MIME ? JSON.stringify(payload) : ''),
    };

    assert.deepEqual(readMediaDragPayload(dataTransfer), payload);
  });

  void it('rejects other drags, broken JSON and invalid payloads', () => {
    assert.equal(readMediaDragPayload({ getData: () => '' }), null);
    assert.equal(readMediaDragPayload({ getData: () => '{not json' }), null);
    assert.equal(
      readMediaDragPayload({
        getData: () => JSON.stringify({ url: 'https://x.test/a.png', name: 'a', kind: 'audio' }),
      }),
      null
    );
    assert.equal(readMediaDragPayload(undefined), null);
  });

  void it('does nothing when there is no data transfer', () => {
    assert.doesNotThrow(() => {
      writeMediaDragPayload(null, payload);
      writeMediaDragPayload(undefined, payload);
    });
  });
});
