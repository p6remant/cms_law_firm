import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { SectionVisibilityToggle } from '../components/blocks/SectionVisibilityToggle.tsx';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');

const sectionSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/components/blocks/SectionBlock.tsx'),
  'utf8'
);
const toolbarSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/components/FloatingBlockToolbar.tsx'),
  'utf8'
);
const blockComponentsSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/config/block-components.tsx'),
  'utf8'
);

function renderToggle(hidden: boolean, label?: string): string {
  return renderToStaticMarkup(
    createElement(SectionVisibilityToggle, {
      hidden,
      label,
      onToggle: () => {},
    })
  );
}

void describe('section visibility toggle', () => {
  void it('shows an eye when the section is live and an eye-off when hidden', () => {
    const visible = renderToggle(false, 'Section');
    assert.match(visible, /aria-label="Hide section on site"/);
    assert.match(visible, /aria-pressed="false"/);
    assert.match(visible, /lucide-eye\b/);

    const hidden = renderToggle(true, 'Section');
    assert.match(hidden, /aria-label="Show section on site"/);
    assert.match(hidden, /aria-pressed="true"/);
    assert.match(hidden, /lucide-eye-off\b/);
  });

  void it('names the block it hides so presets read correctly', () => {
    assert.match(renderToggle(true, 'Team'), /aria-label="Show team on site"/);
    assert.match(renderToggle(false, 'Navbar'), /aria-label="Hide navbar on site"/);
  });

  void it('sits between the reorder buttons and duplicate in the toolbar', () => {
    const extraActions = toolbarSource.indexOf('{extraActions}');
    const duplicate = toolbarSource.indexOf('{onDuplicate ? (');

    assert.ok(extraActions > 0, 'the toolbar should render the extra action slot');
    assert.ok(duplicate > 0, 'the toolbar should still render duplicate');
    assert.ok(
      extraActions < duplicate,
      'extra actions must be placed left of the duplicate button'
    );
  });

  void it('keeps hidden sections on the editing canvas', () => {
    // Only the public branch may return null; the editor adds a badge instead.
    const publicReturn = sectionSource.indexOf('if (resolved.hiddenOnSite) {');
    const editorStart = sectionSource.indexOf('function SectionBlockEditor');

    assert.ok(publicReturn > 0 && publicReturn < editorStart);
    assert.match(sectionSource, /Hidden on preview and site/);
    assert.match(sectionSource, /outline-dashed outline-amber-400/);
  });

  void it('wires the toggle to the section block and its stored prop', () => {
    assert.match(sectionSource, /<SectionVisibilityToggle/);
    assert.match(sectionSource, /hidden=\{resolved\.hiddenOnSite\}/);
    assert.match(sectionSource, /updateProps\(\{ hiddenOnSite: !resolved\.hiddenOnSite \}\)/);
    assert.match(sectionSource, /extraActions=\{/);
    assert.match(sectionSource, /hiddenOnSite: props\.hiddenOnSite === true/);
  });

  void it('keeps the switch on the toolbar instead of the fields panel', () => {
    const start = blockComponentsSource.indexOf('export const sectionComponentConfig');
    const end = blockComponentsSource.indexOf('};', start);
    const fields = blockComponentsSource.slice(start, end);

    assert.ok(!fields.includes('hiddenOnSite'), 'Section fields must not expose hiddenOnSite');
  });
});
