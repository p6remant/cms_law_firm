import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type CSSProperties, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { NavLinksBlock } from '@/editor-kit/blocks/nav-links/NavLinksBlock';
import { NAVBAR_DEFAULT_PROPS } from '@/editor-kit/blocks/navbar/navbar-preset';
import { SectionBlock } from '@/features/editor/components/blocks/SectionBlock';
import { resolveResponsiveVisibilityClass } from '@/features/editor/utils/responsive-utils';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readCms = (path: string) => readFileSync(resolve(currentDir, '../../../../', path), 'utf8');

function TestSlot({ className, style }: { className?: string; style?: CSSProperties }) {
  return createElement('div', { className, style, 'data-test-slot': 'true' });
}

const publicPuck = {
  isEditing: false,
  dragRef: null,
  metadata: {},
  renderDropZone: () => null,
} as unknown as PuckContext;

const layout = { padding: '0px' as const };

void describe('responsive navbar and section blocks', () => {
  void it('NavLinksBlock emits responsive flex classes, CSS vars, and public-only visibility class', () => {
    const markup = renderToStaticMarkup(
      createElement(NavLinksBlock, {
        id: 'navlinks-resp-1',
        puck: publicPuck,
        items: [
          { label: 'Home', href: '#home', target: '_self' },
          { label: 'About', href: '#about', target: '_self' },
        ],
        direction: 'row',
        gap: 24,
        align: 'start',
        wrap: true,
        size: 'base',
        layout,
        responsive: {
          mobile: { direction: 'column', gap: 12, align: 'center', hidden: true },
        },
      })
    );

    assert.match(markup, /cms-flex-responsive/);
    assert.match(markup, /cms-hide-mobile/);
    assert.match(markup, /--cms-flex-dir-mobile:column/);
    assert.match(markup, /--cms-gap-mobile:12px/);
    assert.match(markup, /--cms-justify-mobile:center/);
  });

  void it('NavLinksBlock in editor mode omits cms-hide-mobile', () => {
    assert.equal(resolveResponsiveVisibilityClass({ mobile: { hidden: true } }, true), '');

    const navLinksSource = readCms('src/editor-kit/blocks/nav-links/NavLinksBlock.tsx');
    const editorStart = navLinksSource.indexOf('function NavLinksEditor');
    assert.notEqual(editorStart, -1);
    const editorBody = navLinksSource.slice(editorStart);
    assert.doesNotMatch(editorBody, /resolveResponsiveVisibilityClass/);
    assert.doesNotMatch(editorBody, /cms-hide-mobile/);
  });

  void it('SectionBlock emits responsive padding classes, CSS vars, and visibility class in public mode', () => {
    const markup = renderToStaticMarkup(
      createElement(SectionBlock, {
        id: 'section-resp-1',
        puck: publicPuck,
        items: TestSlot as never,
        layout,
        responsive: {
          tablet: { paddingBox: { mode: 'axis', top: 16, right: 16, bottom: 16, left: 16 } },
          mobile: { hidden: true },
        },
      })
    );

    assert.match(markup, /cms-section-responsive/);
    assert.match(markup, /cms-section-pad-tablet/);
    assert.match(markup, /cms-hide-mobile/);
    assert.match(markup, /--cms-pad-top-tablet:16px/);
  });

  void it('SectionBlock in editor mode omits cms-hide-mobile', () => {
    const sectionSource = readCms('src/features/editor/components/blocks/SectionBlock.tsx');
    const editorStart = sectionSource.indexOf('function SectionBlockEditor');
    assert.notEqual(editorStart, -1);
    const editorBody = sectionSource.slice(editorStart);
    assert.doesNotMatch(editorBody, /resolveResponsiveVisibilityClass/);
    assert.doesNotMatch(editorBody, /cms-hide-mobile/);
  });

  void it('NAVBAR_DEFAULT_PROPS configures outer responsive padding, stackOnMobile, and mobile NavLinksBlock overrides', () => {
    assert.ok(NAVBAR_DEFAULT_PROPS.responsive?.tablet?.paddingBox);
    assert.ok(NAVBAR_DEFAULT_PROPS.responsive.mobile?.paddingBox);

    const items = NAVBAR_DEFAULT_PROPS.items as Array<{
      type: string;
      props: Record<string, unknown>;
    }>;
    const columnGroup = items[0];
    assert.ok(columnGroup);
    assert.equal(columnGroup.type, 'ColumnGroupBlock');
    assert.equal(columnGroup.props.stackOnMobile, true);
    assert.deepEqual(columnGroup.props.responsive, { mobile: { gap: 12 } });

    const boxes = columnGroup.props.items as Array<{
      type: string;
      props: { items?: Array<{ type: string; props: Record<string, unknown> }> };
    }>;
    const navLinksNode = boxes[1]?.props.items?.[0];
    assert.ok(navLinksNode);
    assert.equal(navLinksNode.type, 'NavLinksBlock');
    assert.deepEqual(navLinksNode.props.responsive, {
      mobile: { direction: 'column', gap: 12, align: 'center' },
    });
  });

  void it('puckConfig defines responsive field on SectionBlock, Navbar, and NavLinksBlock', () => {
    const blockComponentsSource = readCms('src/features/editor/config/block-components.tsx');

    assert.match(
      blockComponentsSource,
      /sectionComponentConfig[\s\S]*?responsive:\s*createResponsiveField\(\{\s*hide:\s*true,\s*paddingBox:\s*true\s*\}\)/
    );
    assert.match(
      blockComponentsSource,
      /renderSectionStyleFields[\s\S]*?id="section-responsive"[\s\S]*?\{fields\.responsive\}/
    );
    assert.match(
      blockComponentsSource,
      /Navbar:\s*\{[\s\S]*?\.\.\.sectionComponentConfig[\s\S]*?fields:\s*navbarFields[\s\S]*?renderSectionStyleFields\(fields\)/
    );
    assert.match(
      blockComponentsSource,
      /NavLinksBlock:\s*\{[\s\S]*?responsive:\s*createResponsiveField\(\{\s*hide:\s*true,\s*direction:\s*true,\s*gap:\s*true,\s*align:\s*true\s*\}\)/
    );
    assert.match(blockComponentsSource, /id="navlinks-responsive"[\s\S]*?\{fields\.responsive\}/);
  });
});
