import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FLOATING_CONTACT_PRESET } from '@/editor-kit/blocks/contact/floating-contact-preset';
import { BLOCK_CATEGORIES } from '@/features/editor/components/block-categories';
import { FloatingContactBlock } from '@/features/editor/components/blocks/FloatingContactBlock';
import {
  isExternalFloatingHref,
  isViberFloatingHref,
  normalizePhoneDigits,
  resolveFloatingContactHref,
  resolveFloatingContactPlacementStyle,
  resolveFloatingContactProps,
} from '@/features/editor/utils/floating-contact-utils';
import { CONTENT_STACK } from '@/features/editor/utils/stacking';
import { parseEditorTemplate } from '@/features/editor/api/template-api';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const puckConfigSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/config/puck-config.tsx'),
  'utf8'
);
const floatingBlockSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/components/blocks/FloatingContactBlock.tsx'),
  'utf8'
);

void describe('content stacking', () => {
  void it('keeps floating contact under the sticky navbar band', () => {
    assert.equal(CONTENT_STACK.floatingContact, 40);
    assert.equal(CONTENT_STACK.navbar, 50);
    assert.equal(
      CONTENT_STACK.navbar - CONTENT_STACK.floatingContact > 0,
      true,
      'Expected floating contact z-index below the sticky navbar band'
    );
  });
});

void describe('placement hoist', () => {
  void it('hoists sticky and fixed placement onto BlockWidthWrapper', () => {
    assert.match(puckConfigSource, /function hoistedPlacementStyle/);
    assert.doesNotMatch(puckConfigSource, /function stickyRootStyle/);
    assert.match(puckConfigSource, /style=\{hoistedPlacementStyle\(props\)\}/);
    assert.match(puckConfigSource, /props\.position === 'sticky'/);
    assert.match(puckConfigSource, /props\.position !== 'fixed'/);
    assert.match(puckConfigSource, /insetRight/);
    assert.match(puckConfigSource, /insetBottom/);
    assert.match(puckConfigSource, /marginLeft:\s*0/);
    assert.match(puckConfigSource, /cms-floating-contact-root/);
    assert.match(puckConfigSource, /key === 'FloatingContact'/);
  });

  void it('portals the public stack to the host ownerDocument body', () => {
    // Template preview renders into an iframe; a hard-coded `document.body`
    // portal would dock the FAB stack on the CMS chrome instead of the frame.
    assert.match(floatingBlockSource, /ownerDocument\.body/);
    assert.match(floatingBlockSource, /data-cms-floating-contact-host/);
    assert.doesNotMatch(floatingBlockSource, /createPortal\(stack,\s*document\.body\)/);
  });

  void it('suppresses public FABs inside workspace/template card thumbnails', () => {
    assert.match(floatingBlockSource, /data-cms-card-preview/);
    assert.match(floatingBlockSource, /setSuppressChrome\(true\)/);
    const websiteCard = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/WebsiteCard.tsx'),
      'utf8'
    );
    const templateCard = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/TemplateCard.tsx'),
      'utf8'
    );
    assert.match(websiteCard, /node\.type !== 'FloatingContact'/);
    assert.match(websiteCard, /data-cms-card-preview/);
    assert.match(templateCard, /node\.type !== 'FloatingContact'/);
    assert.match(templateCard, /data-cms-card-preview/);
  });

  void it('resolves viewport docking styles for bottom-right fixed stacks', () => {
    const style = resolveFloatingContactPlacementStyle({
      position: 'fixed',
      insetRight: 24,
      insetBottom: 24,
      zIndex: CONTENT_STACK.floatingContact,
    });
    assert.equal(style.position, 'fixed');
    assert.equal(style.right, '24px');
    assert.equal(style.bottom, '24px');
    assert.equal(style.top, 'auto');
    assert.equal(style.left, 'auto');
    assert.equal(style.margin, 0);
    assert.equal(style.zIndex, CONTENT_STACK.floatingContact);
  });
});

void describe('floating contact link builders', () => {
  void it('normalises phone digits like tel helpers', () => {
    assert.equal(normalizePhoneDigits('+977 1-4258910'), '+97714258910');
    assert.equal(normalizePhoneDigits('(01) 4258910'), '014258910');
    assert.equal(normalizePhoneDigits(''), null);
    assert.equal(normalizePhoneDigits('desk'), null);
  });

  void it('builds WhatsApp and Viber links from phone when href is empty', () => {
    assert.equal(
      resolveFloatingContactHref({
        platform: 'whatsapp',
        phone: '+97714258910',
        href: '',
      }),
      'https://wa.me/97714258910'
    );
    assert.equal(
      resolveFloatingContactHref({
        platform: 'viber',
        phone: '+97714258910',
        href: '',
      }),
      'viber://chat?number=%2B97714258910'
    );
  });

  void it('requires Messenger href and prefers explicit overrides', () => {
    assert.equal(
      resolveFloatingContactHref({ platform: 'messenger', phone: '+97714258910', href: '' }),
      null
    );
    assert.equal(
      resolveFloatingContactHref({
        platform: 'messenger',
        href: 'https://m.me/cmslaw',
      }),
      'https://m.me/cmslaw'
    );
    assert.equal(
      resolveFloatingContactHref({
        platform: 'whatsapp',
        phone: '+97714258910',
        href: 'https://wa.me/custom',
      }),
      'https://wa.me/custom'
    );
  });

  void it('identifies external http(s) and viber:// links without opening blank tabs for viber://', () => {
    assert.equal(isExternalFloatingHref('https://wa.me/97714258910'), true);
    assert.equal(isExternalFloatingHref('viber://chat?number=%2B97714258910'), false);
    assert.equal(isViberFloatingHref('viber://chat?number=%2B97714258910'), true);
    assert.equal(isViberFloatingHref('https://wa.me/97714258910'), false);
    assert.match(
      floatingBlockSource,
      /target=\{external \? '_blank' : isViber \? '_top' : undefined\}/
    );
    assert.match(floatingBlockSource, /floating-contact-viber-fallback/);
  });
});

void describe('floating contact preset', () => {
  void it('defaults to a fixed fit bottom-right stack in the content z-band', () => {
    assert.equal(FLOATING_CONTACT_PRESET.position, 'fixed');
    assert.equal(FLOATING_CONTACT_PRESET.widthMode, 'fit');
    assert.equal(FLOATING_CONTACT_PRESET.insetRight, 24);
    assert.equal(FLOATING_CONTACT_PRESET.insetBottom, 24);
    assert.equal(FLOATING_CONTACT_PRESET.zIndex, CONTENT_STACK.floatingContact);
    assert.equal(FLOATING_CONTACT_PRESET.layout.fitContent, true);
    assert.deepEqual(
      FLOATING_CONTACT_PRESET.items.map((item) => item.platform),
      ['whatsapp', 'messenger', 'viber']
    );
  });

  void it('registers under Design Contact and stays out of the Block palette', () => {
    assert.match(puckConfigSource, /FloatingContact:\s*\{/);
    assert.match(puckConfigSource, /defaultProps:\s*FLOATING_CONTACT_PRESET/);
    assert.match(
      puckConfigSource,
      /mediaContact:\s*\{[\s\S]*components:\s*\[[^\]]*['"]FloatingContact['"]/
    );
    assert.doesNotMatch(puckConfigSource, /hiddenOnSite:\s*\{[\s\S]*Hide all/);

    const paletteNames = BLOCK_CATEGORIES.flatMap((category) =>
      category.items.map((item) => item.name)
    );
    assert.equal(paletteNames.includes('FloatingContact'), false);
  });

  void it('keeps whole-stack hide on the canvas Eye toggle, not inspector fields', () => {
    assert.match(floatingBlockSource, /<SectionVisibilityToggle/);
    assert.match(floatingBlockSource, /updateProps\(\{ hiddenOnSite: !resolved\.hiddenOnSite \}\)/);
    assert.match(floatingBlockSource, /Hidden on preview and site/);
    assert.match(puckConfigSource, /Hide this button on site/);

    const floatingConfigStart = puckConfigSource.indexOf('FloatingContact: {');
    assert.ok(floatingConfigStart > 0);
    const floatingFields = puckConfigSource.slice(
      floatingConfigStart,
      puckConfigSource.indexOf('defaultProps: FLOATING_CONTACT_PRESET', floatingConfigStart)
    );
    // Per-button hide lives under arrayFields only; there is no root-level field.
    assert.match(floatingFields, /arrayFields:[\s\S]*hiddenOnSite:[\s\S]*Hide this button on site/);
    assert.doesNotMatch(
      floatingFields,
      /fields:\s*\{[\s\S]*?\bhiddenOnSite:\s*\{[\s\S]*?label:\s*'Hide Floating Contact'/
    );
  });
});

void describe('floating contact visibility', () => {
  void it('drops the whole stack from public render when hiddenOnSite is set', () => {
    const html = renderToStaticMarkup(
      createElement(FloatingContactBlock, {
        ...FLOATING_CONTACT_PRESET,
        hiddenOnSite: true,
        id: 'fc-1',
        puck: { isEditing: false } as never,
      })
    );
    assert.equal(html, '');
  });

  void it('omits per-item hidden buttons from the resolved public list', () => {
    const resolved = resolveFloatingContactProps({
      ...FLOATING_CONTACT_PRESET,
      items: FLOATING_CONTACT_PRESET.items.map((item) =>
        item.platform === 'viber' ? { ...item, hiddenOnSite: true } : item
      ),
    });
    assert.equal(resolved.hiddenOnSite, false);
    assert.deepEqual(
      resolved.visibleItems.map((item) => item.platform),
      ['whatsapp', 'messenger']
    );
  });

  void it('keeps hidden stacks editable via always-on canvas chrome', () => {
    const publicReturn = floatingBlockSource.indexOf('if (resolved.hiddenOnSite) {');
    const editorStart = floatingBlockSource.indexOf('function FloatingContactEditor');
    const chromeStart = floatingBlockSource.indexOf('function FloatingContactChromeInstance');
    assert.ok(publicReturn > 0 && publicReturn < editorStart);
    assert.ok(chromeStart > editorStart);
    assert.match(floatingBlockSource, /outline-dashed outline-amber-400/);
    assert.match(floatingBlockSource, /data-cms-floating-contact-placeholder/);
    assert.match(floatingBlockSource, /export function FloatingContactCanvasChrome/);
  });

  void it('keeps editor FAB buttons non-navigating so Puck can drag/select them', () => {
    const stackStart = floatingBlockSource.indexOf('function FloatingContactStack');
    const publicStart = floatingBlockSource.indexOf('function FloatingContactPublic');
    assert.ok(stackStart > 0 && publicStart > stackStart);
    const stackSource = floatingBlockSource.slice(stackStart, publicStart);
    assert.match(stackSource, /href=\{null\}/);
    assert.match(stackSource, /never render real anchors/);
  });

  void it('renders a zero-size placeholder in the editor tree (chrome owns FABs)', () => {
    const html = renderToStaticMarkup(
      createElement(FloatingContactBlock, {
        ...FLOATING_CONTACT_PRESET,
        id: 'fc-1',
        puck: { isEditing: true } as never,
      })
    );
    assert.match(html, /data-cms-floating-contact-placeholder/);
    assert.doesNotMatch(html, /aria-label="WhatsApp"/);
  });
});

void describe('floating contact template seed', () => {
  for (const file of ['template-a.json', 'template-b.json'] as const) {
    void it(`seeds ${file} with a top-level FloatingContact node`, () => {
      const raw: unknown = JSON.parse(
        readFileSync(resolve(cmsRootDir, `src/features/editor/templates/${file}`), 'utf8')
      );
      const template = parseEditorTemplate(raw);
      const topLevel = template.puckData.content.filter(
        (node) => (node as { type?: string }).type === 'FloatingContact'
      );
      assert.equal(topLevel.length, 1);
      const props = (topLevel[0] as { props: Record<string, unknown> }).props;
      assert.equal(props.position, 'fixed');
      assert.equal(props.zIndex, CONTENT_STACK.floatingContact);
      assert.ok(Array.isArray(props.items));
      assert.equal((props.items as unknown[]).length, 3);
    });
  }
});
