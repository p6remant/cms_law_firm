import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { ImageBoxBlock, ImageBoxPlaceholder } from '../components/blocks/ImageBoxBlock.tsx';
import { ImageBoxBlockToolbar } from '../components/blocks/ImageBoxBlockToolbar.tsx';
import { MediaBlockPlaceholder } from '../components/blocks/MediaBlockPlaceholder.tsx';
import { DEFAULT_LAYOUT } from '../config/field-options.ts';
import type { ImageBoxBlockProps } from '../types.ts';

function renderImageBox(overrides: Partial<ImageBoxBlockProps> = {}): string {
  const props = {
    id: 'image-box-1',
    imageUrl: '',
    alt: '',
    aspectRatio: 'auto' as const,
    layout: DEFAULT_LAYOUT,
    ...overrides,
  };

  return renderToStaticMarkup(
    createElement(ImageBoxBlock, {
      ...props,
      puck: { isEditing: false } as unknown as PuckContext,
    })
  );
}

void describe('image box block', () => {
  void it('renders the IMAGE placeholder with a background in the editor', () => {
    const markup = renderToStaticMarkup(createElement(ImageBoxPlaceholder));

    assert.match(markup, />IMAGE</);
    assert.match(markup, /bg-slate-100/);
    assert.match(markup, /border-dashed/);
    assert.doesNotMatch(markup, /Choose image/);
  });

  void it('renders the shared VIDEO placeholder with the same frame styling', () => {
    const markup = renderToStaticMarkup(
      createElement(MediaBlockPlaceholder, { label: 'VIDEO', mediaNoun: 'video' })
    );

    assert.match(markup, />VIDEO</);
    assert.match(markup, /bg-slate-100/);
    assert.match(markup, /border-dashed/);
    assert.match(markup, /Double-click to choose a video/);
  });

  void it('renders only the chosen image on the public site', () => {
    const markup = renderImageBox({
      imageUrl: 'https://cdn.example.com/media/office.jpg',
      alt: 'Office lobby',
    });

    assert.match(markup, /src="https:\/\/cdn\.example\.com\/media\/office\.jpg"/);
    assert.match(markup, /alt="Office lobby"/);
    assert.doesNotMatch(markup, /figcaption/);
    assert.doesNotMatch(markup, />IMAGE</);
    assert.doesNotMatch(markup, /Choose image/);
  });

  void it('never renders the editor placeholder on the public site', () => {
    const markup = renderImageBox({ imageUrl: '' });

    assert.doesNotMatch(markup, />IMAGE</);
    assert.doesNotMatch(markup, /Double-click this block/);
  });

  void it('applies the locked aspect ratio on the public site', () => {
    const markup = renderImageBox({
      imageUrl: 'https://cdn.example.com/media/office.jpg',
      aspectRatio: '16/9',
    });

    assert.match(markup, /aspect-video/);
  });

  void it('leaves the image at its natural ratio in free form', () => {
    const markup = renderImageBox({
      imageUrl: 'https://cdn.example.com/media/office.jpg',
      aspectRatio: 'auto',
    });

    assert.doesNotMatch(markup, /aspect-/);
  });

  void it('offers free form and fixed ratios in the editor toolbar', () => {
    const markup = renderToStaticMarkup(
      createElement(ImageBoxBlockToolbar, {
        aspectRatio: '1/1',
        onChangeImage: () => {},
        onChangeUrl: () => {},
        onChange: () => {},
      })
    );

    assert.match(markup, /Change image/);
    assert.match(markup, /aria-label="Aspect ratio"/);
    assert.match(markup, />Free form</);
    assert.match(markup, /value="16\/9"/);
    assert.match(markup, /value="1\/1"/);
    assert.match(markup, /value="3\/4"/);
  });

  void it('accepts an image URL in the toolbar instead of the media picker', () => {
    const markup = renderToStaticMarkup(
      createElement(ImageBoxBlockToolbar, {
        imageUrl: 'https://cdn.example.com/media/office.jpg',
        aspectRatio: 'auto',
        onChangeImage: () => {},
        onChangeUrl: () => {},
        onChange: () => {},
      })
    );

    assert.match(markup, /aria-label="Image URL"/);
    assert.match(markup, /type="url"/);
    assert.match(markup, /placeholder="Paste image URL…"/);
    assert.match(markup, /value="https:\/\/cdn\.example\.com\/media\/office\.jpg"/);
    assert.match(markup, /aria-label="Apply Image URL"/);
  });

  void it('wires the Image Box palette entry to the shared block component', () => {
    const source = readFileSync(
      resolve(dirname(fileURLToPath(import.meta.url)), '../config/block-components.tsx'),
      'utf8'
    );

    assert.match(
      source,
      /import \{[^}]*ImageBoxBlock[^}]*\} from '@\/features\/editor\/components\/blocks'/
    );
    assert.match(source, /render: \(props\) => <ImageBoxBlock \{\.\.\.props\} \/>/);
  });
});
