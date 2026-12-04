import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { renderToStaticMarkup } from 'react-dom/server';
import { editorMediaPlugin } from '../editorMediaPlugin.tsx';

void describe('media panel', () => {
  void it('keeps the panel unloaded until it becomes active and omits the search description', () => {
    const renderPanel = editorMediaPlugin.render;
    assert.ok(renderPanel);
    const markup = renderToStaticMarkup(renderPanel());

    assert.match(markup, /Media library/);
    assert.match(markup, /aria-label="Search media"/);
    assert.match(markup, /bg-slate-900/);
    assert.match(markup, />Upload</);
    assert.match(markup, /grid-cols-2/);
    assert.doesNotMatch(markup, /Your library is empty/);
    assert.doesNotMatch(markup, /Images and videos are managed here/);
    assert.doesNotMatch(markup, /bg-slate-100 text-slate-500/);
  });
});
