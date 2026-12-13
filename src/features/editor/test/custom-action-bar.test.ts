import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MediaActionBar } from '../components/MediaActionBar.tsx';
import { CUSTOM_ACTION_BAR_LABELS } from '../utils/custom-action-bar.ts';

const SUPPRESSED_LABELS = [
  'Image Box',
  'Video Box',
  'Map',
  'Columns',
  'Button',
  'Submit button',
  'Section',
  'Navbar',
  'Logo',
  'Divider',
  'Row & Stack',
  'Box',
  'Column',
  'Grid',
  'Nav Links',
  'Accordion',
  'Input',
  'Textarea',
  'Select',
  'Label',
  'Form',
  'Floating Contact',
];

void describe('custom action bar override', () => {
  void it('hides the built-in bar for blocks that own their toolbar', () => {
    assert.deepStrictEqual([...CUSTOM_ACTION_BAR_LABELS], SUPPRESSED_LABELS);
  });

  void it('renders no bar for those blocks', () => {
    for (const label of SUPPRESSED_LABELS) {
      const markup = renderToStaticMarkup(createElement(MediaActionBar, { label }));
      assert.strictEqual(markup.trim(), '', `${label} should not render a bar`);
    }
  });

  void it('keeps the default bar for every other block', () => {
    const markup = renderToStaticMarkup(
      createElement(MediaActionBar, {
        label: 'Text',
        children: createElement('span', null, 'actions'),
      })
    );

    assert.match(markup, />Text</);
    assert.match(markup, />actions</);
  });
});
