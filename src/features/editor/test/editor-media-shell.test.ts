import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderToStaticMarkup } from 'react-dom/server';
import { editorMediaPlugin } from '@/features/media/editorMediaPlugin';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');

void describe('editor media shell', () => {
  void it('exposes an accessible management-only Media panel through a named Puck plugin', () => {
    assert.equal(editorMediaPlugin.name, 'editor-media');
    assert.equal(editorMediaPlugin.label, 'Media');
    assert.ok(editorMediaPlugin.render, 'Expected the Media plugin to render its panel');

    const renderPanel = editorMediaPlugin.render;
    assert.ok(renderPanel, 'Expected the Media plugin to render its panel');
    const markup = renderToStaticMarkup(renderPanel());

    assert.match(markup, /<section[^>]*aria-labelledby="editor-media-panel-title"/);
    assert.match(markup, /<h2(?=[^>]*id="editor-media-panel-title")[^>]*>Media library<\/h2>/);
  });

  void it('registers the Media plugin without replacing Puck data-change wiring', () => {
    const source = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/PuckEditor.tsx'),
      'utf8'
    );
    const puckStartMatch = /<Puck(?=\s|>)/.exec(source);

    assert.ok(puckStartMatch, 'Expected the editor to render Puck');
    const puckStart = puckStartMatch.index;
    const puckProps = source.slice(puckStart, source.indexOf('/>', puckStart));
    assert.match(
      source,
      /import\s*\{\s*editorMediaPlugin\s*\}\s*from\s*['"]@\/features\/media\/editorMediaPlugin['"]/
    );
    assert.match(
      source,
      /const\s+EDITOR_PLUGINS\s*=\s*\[[^\]]*editorMediaPlugin[^\]]*\]/,
      'Expected module-scope EDITOR_PLUGINS to include editorMediaPlugin'
    );
    assert.match(puckProps, /plugins=\{EDITOR_PLUGINS\}/);
    assert.match(puckProps, /onChange=\{handlePuckChange\}/);
  });
});
