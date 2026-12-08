import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

function collectSourceFiles(rootDir: string): string[] {
  const results: string[] = [];
  const entries = readdirSync(rootDir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '.next') {
      continue;
    }
    const fullPath = resolve(rootDir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (entry.isFile() && (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx'))) {
      results.push(fullPath);
    }
  }
  return results;
}

function normalizePosix(pathValue: string): string {
  return pathValue.replaceAll('\\', '/');
}

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const cmsSrcDir = resolve(cmsRootDir, 'src');
const repoRootDir = resolve(testDir, '../../../../..');
const publicInstanceSrcDir = resolve(repoRootDir, 'public-instance/src');
const PUCK_COMPONENT_TAG = '<' + 'Puck';
const PUCK_COMPONENT_TAG_REGEX = new RegExp(`${PUCK_COMPONENT_TAG}(?:\\s|>|$)`);

void describe('editor link guard isolation across CMS and public-instance', () => {
  void describe('CMS editor canvas wiring (PuckEditor.tsx)', () => {
    void it('wires module-scope EditorCanvasIframe strictly to Puck overrides.iframe with deduplicated toastId', () => {
      const puckEditorPath = resolve(cmsSrcDir, 'features/editor/components/PuckEditor.tsx');
      assert.ok(existsSync(puckEditorPath), 'Expected PuckEditor.tsx to exist');

      const source = readFileSync(puckEditorPath, 'utf8');

      assert.match(
        source,
        /import\s*\{\s*attachCanvasLinkNavigationGuard\s*\}\s*from\s*['"]@\/features\/editor\/utils\/canvas-link-guard['"]/
      );

      const iframeMatch = /^function EditorCanvasIframe\(/m.exec(source);
      const puckEditorMatch = /^export function PuckEditor\(/m.exec(source);
      assert.ok(iframeMatch, 'Expected module-scope EditorCanvasIframe function');
      assert.ok(puckEditorMatch, 'Expected exported PuckEditor function');
      assert.ok(
        iframeMatch.index < puckEditorMatch.index,
        'Expected EditorCanvasIframe to be declared at module scope before PuckEditor'
      );

      const editorCanvasIframeSource = source.slice(iframeMatch.index, puckEditorMatch.index);

      assert.match(
        editorCanvasIframeSource,
        /if\s*\(\s*!document\s*\)\s*\{\s*return;\s*\}/,
        'Expected EditorCanvasIframe to exit early when document is undefined'
      );
      assert.strictEqual(
        editorCanvasIframeSource.includes('window.document'),
        false,
        'EditorCanvasIframe must never fall back to window.document'
      );
      assert.match(
        editorCanvasIframeSource,
        /useEffect\(\s*\(\)\s*=>\s*\{[\s\S]*return attachCanvasLinkNavigationGuard\(\s*document\s*,[\s\S]*\},\s*\[\s*document\s*\]\s*\)/
      );
      assert.match(editorCanvasIframeSource, /onNewTabAttempt\s*:/);
      assert.match(editorCanvasIframeSource, /toast\.info\(/);
      assert.match(editorCanvasIframeSource, /toastId\s*:\s*['"]editor-canvas-link-guard['"]/);

      const puckJsxStart = source.indexOf(PUCK_COMPONENT_TAG, puckEditorMatch.index);
      assert.notStrictEqual(puckJsxStart, -1, 'Expected Puck component call inside PuckEditor');
      const puckJsxSlice = source.slice(puckJsxStart);
      const hasInlineIframeOverride = /overrides=\{\{[\s\S]*iframe:\s*EditorCanvasIframe/.test(
        puckJsxSlice
      );
      const hasModuleIframeOverride =
        /const\s+PUCK_OVERRIDES\b[\s\S]*?iframe:\s*EditorCanvasIframe/.test(source) &&
        /overrides=\{PUCK_OVERRIDES\}/.test(puckJsxSlice);
      assert.ok(
        hasInlineIframeOverride || hasModuleIframeOverride,
        'Expected Puck overrides to wire EditorCanvasIframe to overrides.iframe'
      );
    });

    void it('confirms PuckEditor.tsx is the sole Puck component call site across cms/src', () => {
      const cmsFiles = collectSourceFiles(cmsSrcDir);
      assert.ok(cmsFiles.length > 0);

      const filesRenderingPuck = cmsFiles
        .filter((filePath) => PUCK_COMPONENT_TAG_REGEX.test(readFileSync(filePath, 'utf8')))
        .map((filePath) => normalizePosix(relative(cmsRootDir, filePath)));

      assert.deepStrictEqual(filesRenderingPuck, ['src/features/editor/components/PuckEditor.tsx']);
    });
  });

  void describe('CMS /preview isolation', () => {
    void it('keeps PuckPageRenderer.tsx and preview routes free of Puck, canvas-link-guard, and iframe overrides', () => {
      const rendererPath = resolve(cmsSrcDir, 'features/editor/components/PuckPageRenderer.tsx');
      const previewIdPath = resolve(cmsSrcDir, 'routes/preview.$id.tsx');
      const previewIndexPath = resolve(cmsSrcDir, 'routes/preview.index.tsx');

      assert.ok(existsSync(rendererPath), 'Expected CMS PuckPageRenderer.tsx to exist');
      assert.ok(existsSync(previewIdPath), 'Expected CMS preview.$id.tsx to exist');
      assert.ok(existsSync(previewIndexPath), 'Expected CMS preview.index.tsx to exist');

      const rendererSource = readFileSync(rendererPath, 'utf8');
      assert.match(
        rendererSource,
        /import\s*\{[^}]*\bRender\b[^}]*\}\s*from\s*['"]@puckeditor\/core(?:\/rsc)?['"]/
      );
      assert.match(rendererSource, /<Render\b/);
      assert.strictEqual(
        /\bimport\s*\{[^}]*\bPuck\b[^}]*\}\s*from\s*['"]@puckeditor\/core['"]/.test(rendererSource),
        false
      );
      assert.strictEqual(PUCK_COMPONENT_TAG_REGEX.test(rendererSource), false);
      assert.strictEqual(rendererSource.includes('canvas-link-guard'), false);
      assert.strictEqual(rendererSource.includes('attachCanvasLinkNavigationGuard'), false);
      assert.strictEqual(rendererSource.includes('EditorCanvasIframe'), false);
      assert.strictEqual(rendererSource.includes('overrides'), false);

      for (const routePath of [previewIdPath, previewIndexPath]) {
        const routeSource = readFileSync(routePath, 'utf8');
        assert.match(routeSource, /PuckPageRenderer/);
        assert.strictEqual(routeSource.includes('PuckEditor'), false);
        assert.strictEqual(routeSource.includes('canvas-link-guard'), false);
        assert.strictEqual(routeSource.includes('attachCanvasLinkNavigationGuard'), false);
        assert.strictEqual(PUCK_COMPONENT_TAG_REGEX.test(routeSource), false);
      }
    });
  });

  void describe('public-instance link navigation preservation', () => {
    void it('contains zero canvas-link-guard references across public-instance/src and preserves natural link navigation', () => {
      assert.ok(
        existsSync(publicInstanceSrcDir),
        'Expected public-instance/src directory to exist'
      );

      const publicInstanceFiles = collectSourceFiles(publicInstanceSrcDir);
      assert.ok(publicInstanceFiles.length > 0);

      const guardReferences = publicInstanceFiles.filter((filePath) => {
        const content = readFileSync(filePath, 'utf8');
        return (
          content.includes('canvas-link-guard') ||
          content.includes('attachCanvasLinkNavigationGuard')
        );
      });
      assert.deepStrictEqual(guardReferences, []);

      const requiredFiles = [
        'features/puck/components/PuckPageRenderer.tsx',
        'features/puck/config/puck.config.tsx',
        'components/ui/AppLink.tsx',
        'components/ui/ButtonLink.tsx',
        'components/ui/NavHeaderWidget.tsx',
        'features/puck/cms/components/cta/cta-action-link.tsx',
        'features/puck/cms/components/footer/Footer2.tsx',
        'features/puck/cms/components/footer/FooterSimple.tsx',
        'features/puck/cms/components/faq/faq-2.tsx',
        'features/puck/cms/components/MapBlock.tsx',
      ];

      const contentsByFile = new Map<string, string>();
      for (const relPath of requiredFiles) {
        const fullPath = resolve(publicInstanceSrcDir, relPath);
        assert.ok(existsSync(fullPath), `Expected public-instance/src/${relPath} to exist`);
        const source = readFileSync(fullPath, 'utf8');
        assert.strictEqual(source.includes('canvas-link-guard'), false);
        assert.strictEqual(source.includes('attachCanvasLinkNavigationGuard'), false);
        contentsByFile.set(relPath, source);
      }

      const appLinkSource = contentsByFile.get('components/ui/AppLink.tsx');
      assert.ok(appLinkSource !== undefined);
      assert.match(appLinkSource, /import\s+Link\s+from\s+['"]next\/link['"]/);
      assert.match(appLinkSource, /<Link[\s\S]*href=\{href\}/);
      assert.strictEqual(appLinkSource.includes('preventDefault'), false);

      const zeroPreventDefaultFiles = [
        'features/puck/components/PuckPageRenderer.tsx',
        'components/ui/ButtonLink.tsx',
        'components/ui/NavHeaderWidget.tsx',
        'features/puck/cms/components/cta/cta-action-link.tsx',
        'features/puck/cms/components/footer/FooterSimple.tsx',
        'features/puck/cms/components/faq/faq-2.tsx',
        'features/puck/cms/components/MapBlock.tsx',
      ];
      for (const relPath of zeroPreventDefaultFiles) {
        const source = contentsByFile.get(relPath);
        assert.ok(source !== undefined);
        assert.strictEqual(
          source.includes('preventDefault'),
          false,
          `Expected public-instance/src/${relPath} to contain zero preventDefault calls`
        );
      }

      const puckRendererSource = contentsByFile.get(
        'features/puck/components/PuckPageRenderer.tsx'
      );
      assert.ok(puckRendererSource !== undefined);
      assert.match(puckRendererSource, /<Render\b/);
      assert.strictEqual(PUCK_COMPONENT_TAG_REGEX.test(puckRendererSource), false);

      const puckConfigSource = contentsByFile.get('features/puck/config/puck.config.tsx');
      assert.ok(puckConfigSource !== undefined);
      assert.strictEqual(puckConfigSource.includes('preventDefault'), false);
      const buttonStart = puckConfigSource.indexOf('Button: {');
      const mapStart = puckConfigSource.indexOf('Map: {', buttonStart);
      assert.notStrictEqual(buttonStart, -1);
      assert.notStrictEqual(mapStart, -1);
      const buttonSection = puckConfigSource.slice(buttonStart, mapStart);
      assert.match(buttonSection, /<a[\s\S]*href=\{href\}/);
      assert.strictEqual(buttonSection.includes('onClick'), false);
      assert.strictEqual(buttonSection.includes('preventDefault'), false);

      const footer2Source = contentsByFile.get('features/puck/cms/components/footer/Footer2.tsx');
      assert.ok(footer2Source !== undefined);
      const preventDefaultMatches = footer2Source.match(/preventDefault/g) ?? [];
      assert.strictEqual(
        preventDefaultMatches.length,
        1,
        'Expected Footer2.tsx to contain exactly one preventDefault call (newsletter form submit)'
      );

      const footerLinkAnchorStart = footer2Source.indexOf('function FooterLinkAnchor(');
      const footer2ExportStart = footer2Source.indexOf('export function Footer2(');
      assert.notStrictEqual(footerLinkAnchorStart, -1);
      assert.notStrictEqual(footer2ExportStart, -1);
      const footerLinkAnchorSection = footer2Source.slice(
        footerLinkAnchorStart,
        footer2ExportStart
      );
      assert.strictEqual(footerLinkAnchorSection.includes('onClick'), false);
      assert.strictEqual(footerLinkAnchorSection.includes('preventDefault'), false);

      const newsletterHandlerStart = footer2Source.indexOf('const handleNewsletterSubmit');
      const footer2ReturnStart = footer2Source.indexOf('return (', newsletterHandlerStart);
      assert.notStrictEqual(newsletterHandlerStart, -1);
      assert.notStrictEqual(footer2ReturnStart, -1);
      const newsletterHandlerSection = footer2Source.slice(
        newsletterHandlerStart,
        footer2ReturnStart
      );
      assert.match(newsletterHandlerSection, /e\.preventDefault\(\)/);
      assert.match(footer2Source, /<form\s+onSubmit=\{handleNewsletterSubmit\}/);
    });
  });
});
