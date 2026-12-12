import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { ButtonSurface } from '../components/blocks/ButtonSurface.tsx';
import { ButtonBlockToolbar } from '../components/blocks/ButtonBlockToolbar.tsx';
import { SubmitButtonBlock } from '../components/blocks/SubmitButtonBlock.tsx';
import { resolveButtonClasses } from '../config/button-styles.ts';
import type { ButtonProps, FormButtonBlockProps } from '../types.ts';
import { normalizeButtonProps, resolveButtonDestination } from '../utils/button-utils.ts';

const testDir = dirname(fileURLToPath(import.meta.url));

const buttonProps: ButtonProps = {
  label: 'Book a consultation',
  icon: 'arrow-right',
  iconPosition: 'end',
  variant: 'solid',
  color: 'primary',
  size: 'md',
  borderRadius: 'md',
  align: 'left',
  action: 'link',
  href: 'https://example.com/contact',
  target: '_blank',
  anchorId: '',
  layout: { padding: '0px', align: 'left' },
};

const publicPuck = {
  isEditing: false,
  metadata: {},
} as unknown as PuckContext;

void describe('basic button block', () => {
  void it('resolves link, anchor, and empty destinations', () => {
    assert.deepEqual(
      resolveButtonDestination({ action: 'link', href: 'https://example.com', anchorId: '' }),
      { href: 'https://example.com', as: 'a' }
    );
    assert.deepEqual(
      resolveButtonDestination({ action: 'anchor', href: '', anchorId: 'Pricing' }),
      {
        href: '#pricing',
        as: 'a',
      }
    );
    assert.deepEqual(resolveButtonDestination({ action: 'none', href: '#', anchorId: '' }), {
      href: '',
      as: 'button',
    });
  });

  void it('rejects unsafe link protocols so the button is not navigable', () => {
    assert.deepEqual(
      resolveButtonDestination({ action: 'link', href: 'javascript:alert(1)', anchorId: '' }),
      { href: '', as: 'button' }
    );
  });

  void it('places the icon before or after the label', () => {
    const endMarkup = renderToStaticMarkup(
      createElement(ButtonSurface, { ...buttonProps, as: 'a', href: '#', target: '_self' })
    );
    assert.ok(endMarkup.indexOf('Book a consultation') < endMarkup.indexOf('<svg'));

    const startMarkup = renderToStaticMarkup(
      createElement(ButtonSurface, {
        ...buttonProps,
        iconPosition: 'start',
        as: 'a',
        href: '#',
        target: '_self',
      })
    );
    assert.ok(startMarkup.indexOf('<svg') < startMarkup.indexOf('Book a consultation'));
  });

  void it('opens external links in a safe new tab', () => {
    const markup = renderToStaticMarkup(
      createElement(ButtonSurface, { ...buttonProps, as: 'a', href: buttonProps.href })
    );
    assert.match(markup, /target="_blank"/);
    assert.match(markup, /rel="noopener noreferrer"/);
  });

  void it('falls back to a button when no destination is configured', () => {
    const markup = renderToStaticMarkup(
      createElement(ButtonSurface, { ...buttonProps, as: 'button', href: undefined })
    );
    assert.match(markup, /^<button/);
    assert.doesNotMatch(markup, /href=/);
  });

  void it('composes the variant, size, and radius classes', () => {
    const classes = resolveButtonClasses({ variant: 'outline', size: 'lg', borderRadius: 'pill' });
    assert.match(classes, /border-(?:\[var\(--btn-line\)\]|\(--btn-line\))/);
    assert.match(classes, /min-h-12/);
    assert.match(classes, /rounded-full/);
  });

  void it('stretches the surface to full width when requested', () => {
    const markup = renderToStaticMarkup(
      createElement(ButtonSurface, {
        ...buttonProps,
        as: 'a',
        href: '#',
        fullWidth: true,
      })
    );

    assert.match(markup, /\bw-full\b/);
  });

  void it('lets full-width buttons escape their fit-content wrapper', () => {
    const source = readFileSync(resolve(testDir, '../config/puck-config.tsx'), 'utf8');

    assert.match(source, /const supportsFullWidth = 'fullWidth' in config\.fields/);
    assert.match(source, /const fullWidth = supportsFullWidth && props\.fullWidth === true/);
    assert.match(source, /widthPercent: MAX_BLOCK_WIDTH_PERCENT/);
  });

  void it('migrates legacy variant and href props', () => {
    const patch = normalizeButtonProps({
      label: 'Old button',
      variant: 'secondary',
      href: '/about',
      align: 'center',
    });

    assert.equal(patch.variant, 'solid');
    assert.equal(patch.color, 'secondary');
    assert.equal(patch.action, 'link');
    assert.equal(patch.size, 'md');
  });

  void it('renders the canvas toolbar without icon controls', () => {
    const markup = renderToStaticMarkup(
      createElement(ButtonBlockToolbar, {
        variant: 'solid',
        color: 'primary',
        size: 'md',
        borderRadius: 'md',
        showLinkControls: true,
        action: 'link',
        href: 'https://example.com',
        target: '_blank',
        anchorId: '',
        onChange: () => {},
      })
    );

    assert.match(markup, /aria-label="Variant"/);
    assert.match(markup, /aria-label="Color"/);
    assert.match(markup, /aria-label="Border radius"/);
    assert.match(markup, /aria-label="Button size"/);
    assert.match(markup, /aria-label="Button width"/);
    assert.match(markup, /<option value="fit" selected="">Hug content<\/option>/);
    assert.match(markup, /aria-expanded="false"/);
    assert.doesNotMatch(markup, /aria-label="Icon"/);
  });

  void it('edits variant and color through selects', () => {
    const markup = renderToStaticMarkup(
      createElement(ButtonBlockToolbar, {
        variant: 'ghost',
        color: 'danger',
        size: 'md',
        borderRadius: 'md',
        onChange: () => {},
      })
    );

    assert.match(markup, /<select aria-label="Variant"/);
    assert.match(markup, /<select aria-label="Color"/);
    assert.match(markup, /<option value="ghost" selected="">Ghost<\/option>/);
    assert.match(markup, /<option value="danger" selected="">Danger<\/option>/);
  });

  void it('offers both link and anchor controls when nothing is set', () => {
    const markup = renderToStaticMarkup(
      createElement(ButtonBlockToolbar, {
        variant: 'solid',
        color: 'primary',
        size: 'md',
        borderRadius: 'md',
        showLinkControls: true,
        action: 'none',
        onChange: () => {},
      })
    );

    assert.match(markup, /aria-label="Insert link"/);
    assert.match(markup, /aria-label="Set anchor"/);
    assert.doesNotMatch(markup, /aria-label="Remove link or anchor"/);
  });

  void it('swaps the anchor control for unlink once a link is set', () => {
    const markup = renderToStaticMarkup(
      createElement(ButtonBlockToolbar, {
        variant: 'solid',
        color: 'primary',
        size: 'md',
        borderRadius: 'md',
        showLinkControls: true,
        action: 'link',
        href: 'https://example.com',
        onChange: () => {},
      })
    );

    assert.match(markup, /aria-label="Insert link"/);
    assert.match(
      markup,
      /<button type="button" title="Insert link" aria-label="Insert link" aria-pressed="true"/
    );
    assert.match(markup, /aria-label="Remove link or anchor"/);
    assert.doesNotMatch(markup, /aria-label="Set anchor"/);
  });

  void it('swaps the link control for unlink once an anchor is set', () => {
    const markup = renderToStaticMarkup(
      createElement(ButtonBlockToolbar, {
        variant: 'solid',
        color: 'primary',
        size: 'md',
        borderRadius: 'md',
        showLinkControls: true,
        action: 'anchor',
        anchorId: 'pricing',
        onChange: () => {},
      })
    );

    assert.match(markup, /aria-label="Set anchor"/);
    assert.match(markup, /aria-label="Remove link or anchor"/);
    assert.doesNotMatch(markup, /aria-label="Insert link"/);
  });

  void it('starts a new button as a plain label without an icon', () => {
    const source = readFileSync(resolve(testDir, '../config/block-components.tsx'), 'utf8');
    const buttonStart = source.indexOf('  Button: {');
    const imageStart = source.indexOf('  ImageBoxBlock: {');
    assert.ok(buttonStart > -1 && imageStart > buttonStart);

    const section = source.slice(buttonStart, imageStart);
    assert.match(section, /icon: '',/);
    assert.doesNotMatch(section, /icon: 'arrow-right'/);
  });

  void it('hides link controls for the Submit button toolbar', () => {
    const markup = renderToStaticMarkup(
      createElement(ButtonBlockToolbar, {
        variant: 'outline',
        color: 'danger',
        size: 'lg',
        borderRadius: 'pill',
        showLinkControls: false,
        onChange: () => {},
      })
    );

    assert.doesNotMatch(markup, /aria-expanded=/);
  });

  void it('never delegates the label to Puck contentEditable fields', () => {
    // Puck's contentEditable transform replaces a text prop with a React
    // element, which crashed the canvas on label.trim(). The blocks edit the
    // label themselves through ButtonLabelEditor instead.
    const source = readFileSync(resolve(testDir, '../config/block-components.tsx'), 'utf8');
    assert.strictEqual(source.includes('contentEditable'), false);
  });

  void it('survives a non-string label coming from the field transform', () => {
    const markup = renderToStaticMarkup(
      createElement(ButtonSurface, {
        ...buttonProps,
        label: createElement('span', null, 'injected') as unknown as string,
        as: 'a',
        href: '#',
      })
    );

    assert.match(markup, /Button<\/span>/);
  });
});

void describe('form submit button block', () => {
  const submitProps: FormButtonBlockProps = {
    label: 'Submit',
    icon: '',
    iconPosition: 'end',
    variant: 'solid',
    color: 'primary',
    size: 'md',
    borderRadius: 'md',
    align: 'left',
    submitMode: 'action',
    actionType: 'contact',
    redirectUrl: '',
    successMessage: '',
    errorMessage: '',
    layout: { padding: '0px' },
  };

  void it('renders a real submit button without a link', () => {
    const markup = renderToStaticMarkup(
      createElement(SubmitButtonBlock, { ...submitProps, id: 'submit-1', puck: publicPuck })
    );

    assert.match(markup, /type="submit"/);
    assert.match(markup, />Submit</);
    assert.doesNotMatch(markup, /href=/);
  });

  void it('renders a full-width submit button when requested', () => {
    const markup = renderToStaticMarkup(
      createElement(SubmitButtonBlock, {
        ...submitProps,
        fullWidth: true,
        id: 'submit-1',
        puck: publicPuck,
      })
    );

    assert.match(markup, /\bw-full\b/);
  });
});
