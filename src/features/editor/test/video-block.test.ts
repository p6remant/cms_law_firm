import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { VideoBlock } from '../components/blocks/VideoBlock.tsx';
import { VideoBlockToolbar } from '../components/blocks/VideoBlockToolbar.tsx';
import { DEFAULT_LAYOUT } from '../config/field-options.ts';
import type { VideoBlockProps } from '../types.ts';

const blocksDir = resolve(dirname(fileURLToPath(import.meta.url)), '../components/blocks');

function readBlockSource(name: string): string {
  return readFileSync(resolve(blocksDir, name), 'utf8');
}

function renderToolbar(overrides: Partial<Parameters<typeof VideoBlockToolbar>[0]> = {}): string {
  return renderToStaticMarkup(
    createElement(VideoBlockToolbar, {
      videoUrl: '',
      autoplay: 'off',
      loop: false,
      muted: true,
      showControls: true,
      aspectRatio: '16/9',
      onChangeVideo: () => {},
      onChangeUrl: () => {},
      onChange: () => {},
      ...overrides,
    })
  );
}

function renderPublicVideo(overrides: Partial<VideoBlockProps> = {}): string {
  const props: VideoBlockProps = {
    videoUrl: '',
    autoplay: 'off',
    loop: false,
    muted: true,
    showControls: true,
    aspectRatio: '16/9',
    layout: DEFAULT_LAYOUT,
    ...overrides,
  };

  return renderToStaticMarkup(
    createElement(VideoBlock, {
      ...props,
      id: 'video-1',
      puck: { isEditing: false } as unknown as PuckContext,
    })
  );
}

void describe('video block', () => {
  void it('lets the toolbar take a video URL instead of the media picker', () => {
    const markup = renderToolbar({ videoUrl: 'https://cdn.example.com/media/tour.mp4' });

    assert.match(markup, /Change video/);
    assert.match(markup, /aria-label="Video URL"/);
    assert.match(markup, /type="url"/);
    assert.match(markup, /placeholder="Paste video URL…"/);
    assert.match(markup, /value="https:\/\/cdn\.example\.com\/media\/tour\.mp4"/);
    assert.match(markup, /aria-label="Apply Video URL"/);
  });

  void it('keeps the playback controls next to the URL field', () => {
    const markup = renderToolbar();

    assert.match(markup, /aria-label="Autoplay"/);
    assert.match(markup, /aria-label="Aspect ratio"/);
    assert.match(markup, /aria-label="Loop video"/);
    assert.match(markup, /aria-label="Show player controls"/);
  });

  void it('stores the pasted URL on the live block and clears on an empty field', () => {
    const source = readBlockSource('VideoBlock.tsx');

    assert.match(source, /onChangeUrl=\{handleChangeUrl\}/);
    assert.match(source, /updateProps\(\{ videoUrl: url \}\)/);
  });

  void it('shows the real player frame on the canvas, not a placeholder panel', () => {
    const source = readBlockSource('VideoBlock.tsx');

    // The frame is inert so selection, drag and toolbar clicks still reach the
    // block wrapper instead of the iframe document.
    assert.match(source, /pointer-events-none absolute inset-0/);
    assert.match(source, /aria-hidden="true"/);
    assert.doesNotMatch(source, /Video plays in preview/);
  });

  void it('plays a pasted YouTube link on the published page', () => {
    const markup = renderPublicVideo({
      videoUrl: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
    });

    assert.match(markup, /<iframe[^>]+src="https:\/\/www\.youtube\.com\/embed\/dQw4w9WgXcQ/);
  });

  void it('stores a pasted image URL on the image box and clears on an empty field', () => {
    const source = readBlockSource('ImageBoxBlock.tsx');

    assert.match(source, /onChangeUrl=\{handleChangeUrl\}/);
    assert.match(source, /updateProps\(\{ imageUrl: url \}\)/);
    assert.match(source, /imageUrl=\{imageUrl\}/);
  });
});
