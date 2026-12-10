import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_PAGE_CONTENT_WIDTH,
  normalizePageContentWidth,
  resolvePageContainerClass,
  resolvePageContentStyle,
} from '../utils/page-layout.ts';

void describe('page layout', () => {
  void it('defaults new pages to full width', () => {
    assert.strictEqual(DEFAULT_PAGE_CONTENT_WIDTH, 'full');
    assert.strictEqual(normalizePageContentWidth(undefined), 'full');
    assert.strictEqual(normalizePageContentWidth('not-a-width'), 'full');
    assert.strictEqual(normalizePageContentWidth('narrow'), 'narrow');
  });

  void it('emits a capped column for standard and no cap for full', () => {
    const full = resolvePageContentStyle({ contentWidth: 'full' });
    assert.strictEqual(full['--page-content-max-width'], 'none');

    const standard = resolvePageContentStyle({ contentWidth: 'standard' });
    assert.strictEqual(standard['--page-content-max-width'], '80rem');

    const narrow = resolvePageContentStyle({ contentWidth: 'narrow' });
    assert.strictEqual(narrow['--page-content-max-width'], '48rem');

    const wide = resolvePageContentStyle({ contentWidth: 'wide' });
    assert.strictEqual(wide['--page-content-max-width'], '96rem');
  });

  void it('no longer emits an alignment offset', () => {
    const style = resolvePageContentStyle({ contentWidth: 'standard' });
    assert.strictEqual('--page-content-margin-inline' in style, false);
  });

  void it('maps the legacy template shell onto the page container', () => {
    assert.strictEqual(
      resolvePageContainerClass('mx-auto max-w-7xl px-6 sm:px-8 lg:px-12'),
      'cms-page-container'
    );
    assert.strictEqual(resolvePageContainerClass(''), 'cms-page-container');
    assert.strictEqual(resolvePageContainerClass(null), 'cms-page-container');
  });

  void it('rewrites 1200px template shells but keeps their other utilities', () => {
    assert.strictEqual(
      resolvePageContainerClass('max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8'),
      'cms-page-container'
    );
    assert.strictEqual(
      resolvePageContainerClass(
        'relative z-20 max-w-[1200px] mx-auto w-full px-6 sm:px-12 lg:px-16 pt-16 pb-36 lg:pb-44'
      ),
      'cms-page-container relative z-20 w-full pt-16 pb-36 lg:pb-44'
    );
    assert.strictEqual(
      resolvePageContainerClass(
        'max-w-[1200px] mx-auto px-4 flex items-center justify-between gap-6'
      ),
      'cms-page-container flex items-center justify-between gap-6'
    );
  });

  void it('leaves inner caps and uncentred containers untouched', () => {
    assert.strictEqual(
      resolvePageContainerClass('text-center max-w-2xl mx-auto mb-12'),
      'text-center max-w-2xl mx-auto mb-12'
    );
    assert.strictEqual(resolvePageContainerClass('max-w-[270px] mx-auto'), 'max-w-[270px] mx-auto');
    assert.strictEqual(resolvePageContainerClass('max-w-7xl px-4'), 'max-w-7xl px-4');
  });
});
