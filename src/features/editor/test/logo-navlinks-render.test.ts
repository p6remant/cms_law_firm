import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { LogoBlock } from '@/editor-kit/blocks/logo/LogoBlock';
import { NavLinksBlock } from '@/editor-kit/blocks/nav-links/NavLinksBlock';

const publicPuck = {
  isEditing: false,
  dragRef: null,
  metadata: {},
  renderDropZone: () => null,
} as unknown as PuckContext;

const layout = {
  padding: '0px' as const,
  paddingBox: { mode: 'all' as const, top: 0, right: 0, bottom: 0, left: 0 },
};

void describe('Logo block public rendering', () => {
  void it('renders an image, a wordmark and a link together', () => {
    const markup = renderToStaticMarkup(
      createElement(LogoBlock, {
        id: 'logo-1',
        puck: publicPuck,
        text: 'Acme',
        imageUrl: 'https://example.com/logo.png',
        alt: 'Acme logo',
        href: '/home',
        target: '_self',
        heightPx: 40,
        layout,
      })
    );

    assert.match(markup, /<a[^>]*href="\/home"/);
    assert.match(markup, /<img[^>]*src="https:\/\/example.com\/logo.png"/);
    assert.match(markup, /alt="Acme logo"/);
    assert.match(markup, /height:\s*40px/);
    assert.match(markup, /Acme/);
  });

  void it('renders a wordmark alone when no image is set', () => {
    const markup = renderToStaticMarkup(
      createElement(LogoBlock, {
        id: 'logo-1',
        puck: publicPuck,
        text: 'Acme',
        imageUrl: '',
        alt: '',
        href: '',
        target: '_self',
        heightPx: 32,
        layout,
      })
    );

    assert.doesNotMatch(markup, /<img/);
    assert.doesNotMatch(markup, /<a/);
    assert.match(markup, /Acme/);
  });

  void it('opens a new tab only when asked to', () => {
    const markup = renderToStaticMarkup(
      createElement(LogoBlock, {
        id: 'logo-1',
        puck: publicPuck,
        text: 'Acme',
        imageUrl: '',
        alt: '',
        href: 'https://example.com',
        target: '_blank',
        heightPx: 32,
        layout,
      })
    );

    assert.match(markup, /target="_blank"/);
    assert.match(markup, /rel="noopener noreferrer"/);
  });

  void it('clamps an out-of-range image height', () => {
    const markup = renderToStaticMarkup(
      createElement(LogoBlock, {
        id: 'logo-1',
        puck: publicPuck,
        text: '',
        imageUrl: 'https://example.com/logo.png',
        alt: '',
        href: '',
        target: '_self',
        heightPx: 400,
        layout,
      })
    );

    assert.match(markup, /height:\s*96px/);
  });
});

void describe('Nav Links landmark name', () => {
  const baseProps = {
    id: 'links-1',
    puck: publicPuck,
    direction: 'row' as const,
    gap: 16,
    align: 'start' as const,
    wrap: true,
    size: 'base' as const,
    layout,
  };

  void it('uses the configured accessible name', () => {
    const markup = renderToStaticMarkup(
      createElement(NavLinksBlock, {
        ...baseProps,
        ariaLabel: 'Primary',
        items: [{ label: 'Home', href: '#home' }],
      })
    );

    assert.match(markup, /<nav aria-label="Primary"/);
  });

  void it('falls back to Navigation when the name is blank', () => {
    const markup = renderToStaticMarkup(
      createElement(NavLinksBlock, {
        ...baseProps,
        ariaLabel: '   ',
        items: [{ label: 'Home', href: '#home' }],
      })
    );

    assert.match(markup, /<nav aria-label="Navigation"/);
  });

  void it('wraps links so a narrow bar never overflows', () => {
    const markup = renderToStaticMarkup(
      createElement(NavLinksBlock, {
        ...baseProps,
        ariaLabel: 'Primary',
        items: [
          { label: 'Home', href: '#home' },
          { label: 'About', href: '#about' },
        ],
      })
    );

    assert.match(markup, /flex-wrap/);
    assert.match(markup, /hover:text-slate-900/);
  });

  void it('paints links with the chosen colour and keeps the theme fallback', () => {
    const coloured = renderToStaticMarkup(
      createElement(NavLinksBlock, {
        ...baseProps,
        ariaLabel: 'Primary',
        color: '#1b633e',
        items: [{ label: 'Home', href: '#home' }],
      })
    );

    assert.match(coloured, /style="color:#1b633e"/);
    assert.doesNotMatch(coloured, /text-slate-600/);

    const themed = renderToStaticMarkup(
      createElement(NavLinksBlock, {
        ...baseProps,
        ariaLabel: 'Primary',
        color: '   ',
        items: [{ label: 'Home', href: '#home' }],
      })
    );

    assert.match(themed, /text-slate-600/);
    assert.doesNotMatch(themed, /style="color:/);
  });
});
