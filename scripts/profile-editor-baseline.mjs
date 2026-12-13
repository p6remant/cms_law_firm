#!/usr/bin/env node
/**
 * Repeatable static complexity & DnD/resize hotspot profiler for the CMS Puck editor.
 *
 * Usage:
 *   node cms/scripts/profile-editor-baseline.mjs          # Markdown report
 *   node cms/scripts/profile-editor-baseline.mjs --json   # Machine-readable JSON
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cmsRoot = path.resolve(__dirname, '..');

function readText(relPath) {
  const fullPath = path.join(cmsRoot, relPath);
  return fs.readFileSync(fullPath, 'utf8');
}

function isPuckComponentNode(value) {
  return (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    typeof value.type === 'string' &&
    value.props !== null &&
    typeof value.props === 'object' &&
    !Array.isArray(value.props)
  );
}

/**
 * Render-time defaults that match missing-prop behaviour in section/column
 * resolvers. Used only for payload redundancy reporting (and the omit utility).
 * Never treat authored non-defaults (e.g. Section borderWidth: 1) as redundant.
 */
const SHARED_BACKGROUND_LAYER_DEFAULTS = {
  backgroundImage: '',
  backgroundImageOpacity: 100,
  backgroundPosition: 'center',
  overlayColor: '',
  overlayOpacity: 50,
};

const SECTION_LIKE_OMITTABLE_DEFAULTS = {
  anchorId: '',
  background: 'none',
  backgroundColor: '',
  ...SHARED_BACKGROUND_LAYER_DEFAULTS,
  heightMode: 'auto',
  borderWidth: 0,
  borderStyle: 'solid',
  borderSides: 'all',
  borderColor: '',
  borderRadius: 0,
  borderRadiusFull: false,
  boxShadow: 'none',
  contentWidth: 'full',
  widthMode: 'fill',
  position: 'static',
  overflow: 'visible',
};

const COLUMN_BLOCK_OMITTABLE_DEFAULTS = {
  gap: 0,
  horizontalAlign: 'stretch',
  verticalAlign: 'start',
  backgroundColor: '',
  borderWidth: 0,
  borderColor: '',
  borderRadius: 0,
  boxShadow: 'none',
  ...SHARED_BACKGROUND_LAYER_DEFAULTS,
};

const TYPE_OMITTABLE_DEFAULTS = {
  SectionBlock: SECTION_LIKE_OMITTABLE_DEFAULTS,
  Navbar: SECTION_LIKE_OMITTABLE_DEFAULTS,
  Hero: SECTION_LIKE_OMITTABLE_DEFAULTS,
  Logos: SECTION_LIKE_OMITTABLE_DEFAULTS,
  FormBlock: {
    backgroundColor: '',
    ...SHARED_BACKGROUND_LAYER_DEFAULTS,
    heightMode: 'auto',
    borderStyle: 'solid',
    borderRadiusFull: false,
    widthMode: 'fill',
    position: 'static',
    overflow: 'visible',
  },
  ColumnBlock: COLUMN_BLOCK_OMITTABLE_DEFAULTS,
};

function countRedundantDefaultsOnNode(node, totals) {
  if (!isPuckComponentNode(node)) {
    return;
  }
  const defaults = TYPE_OMITTABLE_DEFAULTS[node.type];
  if (!defaults) {
    return;
  }
  for (const [key, defaultValue] of Object.entries(defaults)) {
    if (!Object.prototype.hasOwnProperty.call(node.props, key)) {
      continue;
    }
    if (Object.is(node.props[key], defaultValue)) {
      totals.redundantPropHits += 1;
      totals.byKey[key] = (totals.byKey[key] ?? 0) + 1;
      totals.byType[node.type] = (totals.byType[node.type] ?? 0) + 1;
    }
  }
}

function analyzeTemplate(filename) {
  const relPath = path.join('src/features/editor/templates', filename);
  const fullPath = path.join(cmsRoot, relPath);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const sizeBytes = Buffer.byteLength(raw, 'utf8');
  const sizeKB = Number((sizeBytes / 1024).toFixed(2));
  const parseStarted = performance.now();
  const parsed = JSON.parse(raw);
  const parseMs = Number((performance.now() - parseStarted).toFixed(3));
  const data = parsed && typeof parsed === 'object' && parsed.puckData ? parsed.puckData : parsed;

  let totalNodes = 0;
  let inlineSlotArrays = 0;
  let maxDepth = 0;
  let totalPropKeys = 0;
  const typeCounts = new Map();
  const redundantDefaults = {
    redundantPropHits: 0,
    byKey: {},
    byType: {},
  };

  function visitNode(node, depth) {
    if (!isPuckComponentNode(node)) {
      return;
    }
    totalNodes += 1;
    totalPropKeys += Object.keys(node.props).length;
    if (depth > maxDepth) {
      maxDepth = depth;
    }
    typeCounts.set(node.type, (typeCounts.get(node.type) ?? 0) + 1);
    countRedundantDefaultsOnNode(node, redundantDefaults);
    visitProps(node.props, depth);
  }

  function visitProps(obj, depth) {
    if (!obj || typeof obj !== 'object') {
      return;
    }
    if (Array.isArray(obj)) {
      const componentItems = obj.filter(isPuckComponentNode);
      if (componentItems.length > 0) {
        inlineSlotArrays += 1;
        for (const item of componentItems) {
          visitNode(item, depth + 1);
        }
        return;
      }
      for (const item of obj) {
        if (item && typeof item === 'object') {
          visitProps(item, depth);
        }
      }
      return;
    }
    for (const value of Object.values(obj)) {
      if (value && typeof value === 'object') {
        visitProps(value, depth);
      }
    }
  }

  const topLevelContent = Array.isArray(data.content) ? data.content : [];
  for (const node of topLevelContent) {
    visitNode(node, 1);
  }

  const zonesObj = data.zones && typeof data.zones === 'object' ? data.zones : {};
  const zoneKeys = Object.keys(zonesObj);
  for (const key of zoneKeys) {
    const zoneNodes = zonesObj[key];
    if (Array.isArray(zoneNodes)) {
      for (const node of zoneNodes) {
        visitNode(node, 2);
      }
    }
  }

  const topComponents = Array.from(typeCounts.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 8)
    .map(([type, count]) => ({ type, count }));

  const redundantByKey = Object.entries(redundantDefaults.byKey)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, 12)
    .map(([key, count]) => ({ key, count }));

  return {
    file: relPath.replace(/\\/g, '/'),
    sizeBytes,
    sizeKB,
    parseMs,
    totalNodes,
    totalPropKeys,
    avgPropKeysPerNode: totalNodes > 0 ? Number((totalPropKeys / totalNodes).toFixed(2)) : 0,
    topLevelContentCount: topLevelContent.length,
    zoneCount: zoneKeys.length,
    inlineSlotArrays,
    maxDepth,
    uniqueComponentTypes: typeCounts.size,
    topComponents,
    redundantDefaults: {
      redundantPropHits: redundantDefaults.redundantPropHits,
      byKey: redundantByKey,
      byType: redundantDefaults.byType,
    },
    measurementChecklist: {
      editorLoadPath: 'PuckEditor mount → canvas interactive (Performance panel)',
      publishedRenderPath: 'PuckPageRenderer <Render /> first paint (React Profiler)',
      fieldUpdateNestedText: 'Edit nested Text prop duration',
      fieldUpdateParentSection: 'Edit parent Section/ColumnGroup prop duration',
    },
  };
}

function countOccurrences(text, regex) {
  const matches = text.match(regex);
  return matches ? matches.length : 0;
}

function extractFunctionBody(source, signatureRegex) {
  const match = signatureRegex.exec(source);
  if (!match) {
    return null;
  }

  const startIdx = match.index + match[0].length;
  const openBraceIdx = source.indexOf('{', startIdx);
  if (openBraceIdx === -1) {
    return null;
  }

  let depth = 0;
  for (let i = openBraceIdx; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) {
        return source.slice(openBraceIdx, i + 1);
      }
    }
  }

  return null;
}

function walkSourceFiles(dirPath, collected = []) {
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'test' || entry.name === '__tests__') {
        continue;
      }
      walkSourceFiles(fullPath, collected);
    } else if (
      entry.isFile() &&
      /\.(ts|tsx)$/.test(entry.name) &&
      !/\.test\.(ts|tsx)$/.test(entry.name)
    ) {
      collected.push(fullPath);
    }
  }
  return collected;
}

function auditSelectors(templateANodes) {
  const targetFiles = [
    'src/features/editor/components/BlockResizeOverlay.tsx',
    'src/features/editor/hooks/useSelectedBlockToolbar.ts',
    'src/features/editor/hooks/useBlockToolbarActions.ts',
    'src/features/editor/hooks/useAnchorIdConflict.ts',
    'src/features/editor/components/PuckEditor.tsx',
  ];

  const byFile = {};
  let totalCalls = 0;
  for (const relPath of targetFiles) {
    const content = readText(relPath);
    const count = countOccurrences(content, /\busePuckSelector\s*\(/g);
    byFile[relPath] = count;
    totalCalls += count;
  }

  const blockResizeOverlaySource = readText(
    'src/features/editor/components/BlockResizeOverlay.tsx'
  );
  const blockResizeOverlayOuterBody = extractFunctionBody(
    blockResizeOverlaySource,
    /export\s+function\s+BlockResizeOverlay\s*\([^)]*\)/
  );
  const blockResizeOverlayGated = Boolean(
    blockResizeOverlayOuterBody &&
    /!\s*(?:props\.)?isSelected\b/.test(blockResizeOverlayOuterBody) &&
    /return\s+<>\s*\{(?:props\.)?children\}\s*<\/>/.test(blockResizeOverlayOuterBody) &&
    !/\busePuckSelector\s*\(/.test(blockResizeOverlayOuterBody) &&
    /\bfunction\s+SelectedBlockResizeOverlay\s*\(/.test(blockResizeOverlaySource)
  );

  const floatingToolbarSource = readText('src/features/editor/components/FloatingBlockToolbar.tsx');
  const floatingToolbarOuterBody = extractFunctionBody(
    floatingToolbarSource,
    /export\s+function\s+FloatingBlockToolbar\s*\([^)]*\)/
  );
  const floatingToolbarGated = Boolean(
    floatingToolbarOuterBody &&
    /if\s*\(\s*!\s*(?:props\.)?open\s*\)\s*\{\s*return\s+null\s*;?\s*\}/.test(
      floatingToolbarOuterBody
    ) &&
    !/\buseBlockToolbarActions\s*\(/.test(floatingToolbarOuterBody)
  );

  const allowedToolbarActionFiles = new Set([
    'src/features/editor/components/FloatingBlockToolbar.tsx',
    'src/features/editor/hooks/useBlockToolbarActions.ts',
  ]);
  const allSrcFiles = walkSourceFiles(path.join(cmsRoot, 'src'));
  let directBlockToolbarActionsCallers = 0;
  for (const fullPath of allSrcFiles) {
    const relPath = path.relative(cmsRoot, fullPath).replace(/\\/g, '/');
    if (allowedToolbarActionFiles.has(relPath)) {
      continue;
    }
    const content = fs.readFileSync(fullPath, 'utf8');
    if (/\buseBlockToolbarActions\s*\(/.test(content)) {
      directBlockToolbarActionsCallers += 1;
    }
  }

  const inlineTextBlockSource = readText('src/features/editor/components/InlineTextBlock.tsx');
  const inlineTextUsesSelectedToolbar = /\buseSelectedBlockToolbar\s*\(/.test(
    inlineTextBlockSource
  );

  const anchorIdConflictSource = readText('src/features/editor/hooks/useAnchorIdConflict.ts');
  const collectCallIdx = anchorIdConflictSource.indexOf('collectAnchorIdCounts(');
  const beforeCollectSource =
    collectCallIdx !== -1 ? anchorIdConflictSource.slice(0, collectCallIdx) : '';
  const anchorIdConflictGated = Boolean(
    collectCallIdx !== -1 &&
    /!\s*sanitized(?:AnchorId)?\b/.test(beforeCollectSource) &&
    /\bisDragging\b/.test(beforeCollectSource) &&
    /\breturn\s+0\b/.test(beforeCollectSource)
  );

  const unselectedPerBlockSelectors = blockResizeOverlayGated
    ? 0
    : (byFile['src/features/editor/components/BlockResizeOverlay.tsx'] ?? 0);

  return {
    byFile,
    totalCalls,
    blockResizeOverlayGated,
    floatingToolbarGated,
    directBlockToolbarActionsCallers,
    inlineTextUsesSelectedToolbar,
    anchorIdConflictGated,
    unselectedPerBlockSelectors,
    estimatedPerUpdateFanOutTemplateA: templateANodes * unselectedPerBlockSelectors,
  };
}

function auditCss() {
  const relPath = 'src/index.css';
  const content = readText(relPath);
  const hasSelectorCount = countOccurrences(content, /:has\(/g);
  const dragHotHasSelectorCount = countOccurrences(
    content,
    /\[(?:data-puck-component|class\*=['"]_DraggableComponent_['"]|data-puck-dropzone[^\]]*)\]:has\(/g
  );
  return {
    file: relPath,
    hasSelectorCount,
    dragHotHasSelectorCount,
  };
}

function auditResizeAndMemo() {
  const overlayPath = 'src/features/editor/components/BlockResizeOverlay.tsx';
  const overlaySource = readText(overlayPath);
  const handlePointerMoveBody = extractFunctionBody(
    overlaySource,
    /const\s+handlePointerMove\s*=\s*\([^)]*\)\s*=>/
  );
  const resizePointerMoveDispatchCount = handlePointerMoveBody
    ? countOccurrences(handlePointerMoveBody, /\.dispatch\s*\(/g)
    : -1;

  const widthWrapperPath = 'src/features/editor/components/BlockWidthWrapper.tsx';
  const widthWrapperSource = readText(widthWrapperPath);
  const blockWidthWrapperMemoized = /\bexport\s+const\s+BlockWidthWrapper\s*=\s*memo\s*\(/.test(
    widthWrapperSource
  );

  const blockLayoutPath = 'src/features/editor/components/BlockLayout.tsx';
  const blockLayoutSource = readText(blockLayoutPath);
  const blockLayoutMemoized = /\bexport\s+const\s+BlockLayout\s*=\s*memo\s*\(/.test(
    blockLayoutSource
  );

  const mediaDropUtilPath = 'src/features/editor/utils/media-drop.ts';
  const mediaDropUtilSource = readText(mediaDropUtilPath);
  const insertMediaBlockBody = extractFunctionBody(
    mediaDropUtilSource,
    /function\s+insertMediaBlock\s*\([^)]*\)(?:\s*:\s*void)?/
  );
  const mediaDropDispatchCount = insertMediaBlockBody
    ? countOccurrences(insertMediaBlockBody, /\bpuck\.dispatch\s*\(/g)
    : -1;

  const mediaDropLayerPath = 'src/features/editor/components/MediaDropLayer.tsx';
  const mediaDropLayerSource = readText(mediaDropLayerPath);
  const mediaDropDragOverCached = /\bevent\.target\s*===\s*lastTarget\b/.test(mediaDropLayerSource);

  const backgroundLayersSource = readText('src/features/editor/components/BackgroundLayers.tsx');
  const backgroundLayersMemoized = /\bexport\s+const\s+BackgroundLayers\s*=\s*memo\s*\(/.test(
    backgroundLayersSource
  );

  const iconBlockMemoized = /\bconst\s+IconBlockView\s*=\s*memo\s*\(/.test(
    readText('src/features/editor/config/block-components.tsx')
  );

  return {
    resizePointerMoveDispatchCount,
    blockWidthWrapperMemoized,
    blockLayoutMemoized,
    mediaDropDispatchCount,
    mediaDropDragOverCached,
    backgroundLayersMemoized,
    iconBlockMemoized,
  };
}

function auditPuckEditor() {
  const relPath = 'src/features/editor/components/PuckEditor.tsx';
  const content = readText(relPath);

  const inlinePlugins = /plugins=\{\[/.test(content);
  const inlineMetadata = /metadata=\{\{/.test(content);
  const inlineOverrides = /overrides=\{\{/.test(content);
  const experimentalVirtualizationEnabled =
    /_experimentalVirtualization(?:\s|=\{true\}|\/>)/.test(content) &&
    !/_experimentalVirtualization=\{false\}/.test(content);
  const deferredInlineText =
    /\bfunction\s+DeferredInlineTextEditor\b/.test(
      readText('src/features/editor/components/InlineTextBlock.tsx')
    ) &&
    /\bDeferredInlineTextEditor\b/.test(
      readText('src/features/editor/components/InlineTextBlock.tsx')
    );

  let inlineOverrideArrowFunctions = 0;
  const overridesBlockMatch = content.match(/overrides=\{\{([\s\S]*?)\n\s*\}\}/);
  if (overridesBlockMatch) {
    inlineOverrideArrowFunctions = countOccurrences(
      overridesBlockMatch[1],
      /\b\w+\s*:\s*\([^)]*\)\s*=>/g
    );
  }

  return {
    file: relPath,
    inlinePlugins,
    inlineMetadata,
    inlineOverrides,
    inlineOverrideArrowFunctions,
    experimentalVirtualizationEnabled,
    deferredInlineText,
    totalHazards:
      Number(inlinePlugins) +
      Number(inlineMetadata) +
      Number(inlineOverrides) +
      inlineOverrideArrowFunctions,
  };
}

function auditBlockPanel() {
  const panelPath = 'src/features/editor/components/EditorBlockPanel.tsx';
  const categoriesPath = 'src/features/editor/components/block-categories.ts';
  const panelSource = readText(panelPath);
  const categoriesSource = readText(categoriesPath);

  const usesHiddenAttribute = /hidden=\{!isExpanded\}/.test(panelSource);
  const usesConditionalRender = /\{isExpanded\s*&&/.test(panelSource);

  const defaultExpandedMatch = panelSource.match(/new Set\(\[([^\]]*)\]\)/);
  const defaultExpandedIds = defaultExpandedMatch
    ? Array.from(defaultExpandedMatch[1].matchAll(/['"]([^'"]+)['"]/g)).map((m) => m[1])
    : [];

  const categoryRegex = /id:\s*['"]([^'"]+)['"][\s\S]*?items:\s*\[([\s\S]*?)\]/g;
  const categories = [];
  let match;
  while ((match = categoryRegex.exec(categoriesSource)) !== null) {
    const id = match[1];
    const itemsBlock = match[2];
    const itemCount = countOccurrences(itemsBlock, /\bname:\s*['"][^'"]+['"]/g);
    categories.push({ id, itemCount });
  }

  const totalCategoryItems = categories.reduce((sum, cat) => sum + cat.itemCount, 0);
  const defaultExpandedItems = categories
    .filter((cat) => defaultExpandedIds.includes(cat.id))
    .reduce((sum, cat) => sum + cat.itemCount, 0);

  return {
    file: panelPath,
    categoriesFile: categoriesPath,
    usesHiddenAttribute,
    usesConditionalRender,
    defaultExpandedIds,
    totalCategoryItems,
    defaultExpandedItems,
    collapsedItemsMountedByDefault: usesHiddenAttribute
      ? totalCategoryItems - defaultExpandedItems
      : 0,
    categories,
  };
}

function collectReport() {
  const templateA = analyzeTemplate('template-a.json');
  const templateB = analyzeTemplate('template-b.json');

  return {
    generatedAt: new Date().toISOString(),
    templates: {
      'template-a.json': templateA,
      'template-b.json': templateB,
    },
    hotspots: {
      selectors: auditSelectors(templateA.totalNodes),
      css: auditCss(),
      puckEditor: auditPuckEditor(),
      blockPanel: auditBlockPanel(),
      resizeAndMemo: auditResizeAndMemo(),
    },
  };
}

function formatMarkdown(report) {
  const lines = [];
  lines.push('# CMS Editor Baseline Static Metrics');
  lines.push('');
  lines.push(`Generated: \`${report.generatedAt}\``);
  lines.push('');
  lines.push('## Template Complexity');
  lines.push('');
  lines.push(
    '| Template | Size (KB) | Parse (ms) | Total Nodes | Prop Keys | Avg Props/Node | Top-Level | Zones | Inline Slots | Max Depth | Unique Types |'
  );
  lines.push('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |');
  for (const [name, t] of Object.entries(report.templates)) {
    lines.push(
      `| \`${name}\` | ${t.sizeKB} | ${t.parseMs} | ${t.totalNodes} | ${t.totalPropKeys} | ${t.avgPropKeysPerNode} | ${t.topLevelContentCount} | ${t.zoneCount} | ${t.inlineSlotArrays} | ${t.maxDepth} | ${t.uniqueComponentTypes} |`
    );
  }
  lines.push('');

  for (const [name, t] of Object.entries(report.templates)) {
    lines.push(`### Top 8 Component Types — \`${name}\``);
    lines.push('');
    lines.push('| Component Type | Count |');
    lines.push('| --- | ---: |');
    for (const item of t.topComponents) {
      lines.push(`| \`${item.type}\` | ${item.count} |`);
    }
    lines.push('');
    lines.push(`### Redundant Default Props — \`${name}\``);
    lines.push('');
    lines.push(
      `- Omittable prop hits (equals render-time default): **${t.redundantDefaults.redundantPropHits}**`
    );
    lines.push('');
    lines.push('| Prop Key | Hits |');
    lines.push('| --- | ---: |');
    for (const item of t.redundantDefaults.byKey) {
      lines.push(`| \`${item.key}\` | ${item.count} |`);
    }
    lines.push('');
    lines.push('#### Manual Runtime Measurement Checklist');
    lines.push('');
    lines.push(`- Editor load: ${t.measurementChecklist.editorLoadPath}`);
    lines.push(`- Published render: ${t.measurementChecklist.publishedRenderPath}`);
    lines.push(`- Nested Text edit: ${t.measurementChecklist.fieldUpdateNestedText}`);
    lines.push(`- Parent section edit: ${t.measurementChecklist.fieldUpdateParentSection}`);
    lines.push('');
  }

  lines.push('## Static DnD / Resize Hotspot Audit');
  lines.push('');
  lines.push('### `usePuckSelector(...)` Subscriptions');
  lines.push('');
  lines.push('| File | `usePuckSelector(` Calls |');
  lines.push('| --- | ---: |');
  for (const [file, count] of Object.entries(report.hotspots.selectors.byFile)) {
    lines.push(`| \`cms/${file}\` | ${count} |`);
  }
  lines.push(`| **Total across audited files** | **${report.hotspots.selectors.totalCalls}** |`);
  lines.push('');
  const sel = report.hotspots.selectors;
  lines.push(
    `- Estimated per-update selector fan-out on \`template-a.json\`: **${sel.estimatedPerUpdateFanOutTemplateA}** (${report.templates['template-a.json'].totalNodes} nodes × ${sel.unselectedPerBlockSelectors} unselected per-block selectors in \`BlockResizeOverlay.tsx\`)`
  );
  lines.push('');
  lines.push('#### Per-Block Selector Gating');
  lines.push('');
  lines.push('| Gate / Check | Status |');
  lines.push('| --- | --- |');
  lines.push(
    `| \`BlockResizeOverlay\` outer shell gated (\`!isSelected\`) | **${sel.blockResizeOverlayGated ? 'YES (gated)' : 'NO (fan-out hazard)'}** |`
  );
  lines.push(
    `| \`FloatingBlockToolbar\` closed-state gated (\`!open\`) | **${sel.floatingToolbarGated ? 'YES (gated)' : 'NO (fan-out hazard)'}** |`
  );
  lines.push(
    `| Direct \`useBlockToolbarActions(\` callers outside \`FloatingBlockToolbar\` | **${sel.directBlockToolbarActionsCallers}** |`
  );
  lines.push(
    `| \`InlineTextBlock\` calls \`useSelectedBlockToolbar(\` | **${sel.inlineTextUsesSelectedToolbar ? 'YES (fan-out hazard)' : 'NO (migrated to useSelectBlock)'}** |`
  );
  lines.push(
    `| \`useAnchorIdConflict\` empty-anchor & drag gated | **${sel.anchorIdConflictGated ? 'YES (gated)' : 'NO (full-tree scan hazard)'}** |`
  );
  lines.push('');

  lines.push('### CSS `:has(...)` Selectors');
  lines.push('');
  lines.push(
    `- \`cms/${report.hotspots.css.file}\`: **${report.hotspots.css.hasSelectorCount}** total \`:has(\` occurrences (**${report.hotspots.css.dragHotHasSelectorCount}** drag-hot canvas \`:has(\` selectors)`
  );
  lines.push('');

  const rm = report.hotspots.resizeAndMemo;
  lines.push('### Resize DOM-Preview, Memoization & MediaDropLayer');
  lines.push('');
  lines.push('| Metric | Value |');
  lines.push('| --- | --- |');
  lines.push(
    `| \`BlockResizeOverlay\` \`handlePointerMove\` \`.dispatch(\` calls | **${rm.resizePointerMoveDispatchCount}** |`
  );
  lines.push(
    `| \`BlockWidthWrapper\` wrapped in \`React.memo\` | **${rm.blockWidthWrapperMemoized ? 'YES' : 'NO'}** |`
  );
  lines.push(
    `| \`BlockLayout\` wrapped in \`React.memo\` | **${rm.blockLayoutMemoized ? 'YES' : 'NO'}** |`
  );
  lines.push(
    `| \`MediaDropLayer\` \`insertMediaBlock\` \`puck.dispatch(\` calls | **${rm.mediaDropDispatchCount}** |`
  );
  lines.push(
    `| \`MediaDropLayer\` \`handleDragOver\` target cached | **${rm.mediaDropDragOverCached ? 'YES' : 'NO'}** |`
  );
  lines.push(
    `| \`BackgroundLayers\` wrapped in \`React.memo\` | **${rm.backgroundLayersMemoized ? 'YES' : 'NO'}** |`
  );
  lines.push(
    `| \`IconBlockView\` wrapped in \`React.memo\` | **${rm.iconBlockMemoized ? 'YES' : 'NO'}** |`
  );
  lines.push('');

  const pe = report.hotspots.puckEditor;
  lines.push(
    '### `<Puck>` Inline Prop Hazards (`cms/src/features/editor/components/PuckEditor.tsx`)'
  );
  lines.push('');
  lines.push(`- Inline \`plugins={[\`: **${pe.inlinePlugins ? 'YES (hazard)' : 'NO (stable)'}**`);
  lines.push(`- Inline \`metadata={{\`: **${pe.inlineMetadata ? 'YES (hazard)' : 'NO (stable)'}**`);
  lines.push(
    `- Inline \`overrides={{\`: **${pe.inlineOverrides ? 'YES (hazard)' : 'NO (stable)'}**`
  );
  lines.push(
    `- Inline arrow functions inside \`overrides\`: **${pe.inlineOverrideArrowFunctions}**`
  );
  lines.push(`- Total \`<Puck>\` prop hazards: **${pe.totalHazards}**`);
  lines.push(
    `- \`_experimentalVirtualization\` enabled: **${pe.experimentalVirtualizationEnabled ? 'YES' : 'NO'}**`
  );
  lines.push(
    `- Deferred dormant \`InlineText\` editor: **${pe.deferredInlineText ? 'YES' : 'NO'}**`
  );
  lines.push('');

  const bp = report.hotspots.blockPanel;
  lines.push('### `EditorBlockPanel` Drawer Mount Strategy');
  lines.push('');
  lines.push(
    `- Uses \`hidden={!isExpanded}\` (mounts collapsed \`Drawer.Item\`): **${bp.usesHiddenAttribute ? 'YES' : 'NO'}**`
  );
  lines.push(
    `- Uses conditional rendering (\`isExpanded &&\`): **${bp.usesConditionalRender ? 'YES' : 'NO'}**`
  );
  lines.push(`- Default expanded categories: \`${bp.defaultExpandedIds.join(', ')}\``);
  lines.push(
    `- \`BLOCK_CATEGORIES\` items: **${bp.totalCategoryItems}** total / **${bp.defaultExpandedItems}** default-expanded / **${bp.collapsedItemsMountedByDefault}** collapsed items mounted by default`
  );
  lines.push('');

  return lines.join('\n');
}

const args = new Set(process.argv.slice(2));
const report = collectReport();

if (args.has('--json')) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} else {
  process.stdout.write(`${formatMarkdown(report)}\n`);
}
