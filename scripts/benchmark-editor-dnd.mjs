#!/usr/bin/env node
/**
 * Reproducible DnD, resize, and media-drop performance benchmark harness for the CMS Puck editor.
 *
 * Usage:
 *   node cms/scripts/benchmark-editor-dnd.mjs          # Markdown report
 *   node cms/scripts/benchmark-editor-dnd.mjs --json   # Machine-readable JSON
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const cmsRoot = path.resolve(__dirname, '..');

const TEMPLATE_FILES = ['template-a.json', 'template-b.json'];
const DRAG_FRAMES = 60;
const RESIZE_FRAMES = 60;
const DRAG_OVER_TICKS = 120;
const DEFAULT_BLOCK_MIN_HEIGHT_PX = 40;
const ANCHOR_DESTINATION_ONLY_BLOCK_TYPES = new Set(['Button', 'FormButtonBlock']);
const RESIZE_PREVIEW_STYLE_PROPS = [
  'width',
  'max-width',
  'min-height',
  'margin-left',
  'margin-right',
  'flex',
];

function round(value, decimals = 4) {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function pctReduction(before, after) {
  if (before === 0) {
    return 0;
  }
  return round(((before - after) / before) * 100, 2);
}

function isRecord(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function isPuckComponentNode(value) {
  return isRecord(value) && typeof value.type === 'string' && isRecord(value.props);
}

function sanitizeAnchorId(value) {
  if (!value) {
    return '';
  }
  return value
    .trim()
    .replace(/^#+/, '')
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '');
}

/**
 * Mirrors cms/src/features/editor/utils/anchor-utils.ts collectAnchorIdCounts.
 */
function collectAnchorIdCounts(data, excludeComponentId) {
  const counts = new Map();
  const visited = new WeakSet();

  function visitNode(node) {
    if (!isRecord(node) || visited.has(node)) {
      return;
    }
    visited.add(node);

    const type = typeof node.type === 'string' ? node.type : '';
    const props = isRecord(node.props) ? node.props : {};
    const rawAnchorId = props.anchorId;
    const anchorId = sanitizeAnchorId(typeof rawAnchorId === 'string' ? rawAnchorId : '');
    const nodeId = typeof props.id === 'string' ? props.id : '';

    if (
      anchorId &&
      !ANCHOR_DESTINATION_ONLY_BLOCK_TYPES.has(type) &&
      nodeId !== excludeComponentId
    ) {
      counts.set(anchorId, (counts.get(anchorId) ?? 0) + 1);
    }

    for (const value of Object.values(props)) {
      if (Array.isArray(value)) {
        for (const child of value) {
          visitNode(child);
        }
      }
    }
  }

  function visitContent(content) {
    if (!Array.isArray(content)) {
      return;
    }
    for (const node of content) {
      visitNode(node);
    }
  }

  if (!isRecord(data)) {
    return counts;
  }

  visitContent(data.content);

  if (isRecord(data.zones)) {
    for (const zone of Object.values(data.zones)) {
      visitContent(zone);
    }
  }

  return counts;
}

function loadTemplateFixture(filename) {
  const relPath = path.join('src/features/editor/templates', filename);
  const fullPath = path.join(cmsRoot, relPath);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const parsed = JSON.parse(raw);
  const data = isRecord(parsed) && parsed.puckData ? parsed.puckData : parsed;

  const nodes = [];

  function visitNode(node) {
    if (!isPuckComponentNode(node)) {
      return;
    }
    nodes.push({
      id: typeof node.props.id === 'string' ? node.props.id : '',
      type: node.type,
      anchorId: typeof node.props.anchorId === 'string' ? node.props.anchorId : '',
    });
    visitProps(node.props);
  }

  function visitProps(obj) {
    if (!obj || typeof obj !== 'object') {
      return;
    }
    if (Array.isArray(obj)) {
      const componentItems = obj.filter(isPuckComponentNode);
      if (componentItems.length > 0) {
        for (const item of componentItems) {
          visitNode(item);
        }
        return;
      }
      for (const item of obj) {
        if (item && typeof item === 'object') {
          visitProps(item);
        }
      }
      return;
    }
    for (const value of Object.values(obj)) {
      if (value && typeof value === 'object') {
        visitProps(value);
      }
    }
  }

  if (Array.isArray(data.content)) {
    for (const node of data.content) {
      visitNode(node);
    }
  }
  if (isRecord(data.zones)) {
    for (const zoneNodes of Object.values(data.zones)) {
      if (Array.isArray(zoneNodes)) {
        for (const node of zoneNodes) {
          visitNode(node);
        }
      }
    }
  }

  const textAndLinkBlockNodes = nodes.filter(
    (node) => node.type === 'Text' || node.type === 'LinkBlock'
  ).length;

  return {
    filename,
    data,
    nodes,
    totalNodes: nodes.length,
    textAndLinkBlockNodes,
  };
}

/**
 * Suite 1: Drag-Frame Store Selector Fan-Out (60 drag frames per template).
 */
function runDragSelectorSuite(fixture) {
  const { data, nodes, totalNodes, textAndLinkBlockNodes } = fixture;
  const selectedNode = nodes[0] ?? { id: 'selected-0', type: 'Section', anchorId: 'hero' };
  const selectedAnchorId = sanitizeAnchorId(selectedNode.anchorId) || 'hero-section';

  const makeDragState = (frame) => ({
    ui: {
      isDragging: true,
      itemSelector: { zone: 'root:default-zone', index: frame % Math.max(1, totalNodes) },
    },
    selectedItem: { props: { id: selectedNode.id } },
    readOnly: false,
    data,
  });

  function evalBlockResizeOverlaySelectors(state) {
    const s1 = state.selectedItem?.props?.id ?? null;
    const s2 = state.ui.isDragging;
    const s3 = state.readOnly;
    const s4 = state.ui.itemSelector;
    return (s1 ? 1 : 0) + (s2 ? 1 : 0) + (s3 ? 1 : 0) + (s4 ? s4.index : 0);
  }

  function evalSelectedBlockToolbarSelectors(state) {
    const s1 = state.ui.itemSelector;
    const s2 = state.ui.isDragging;
    return (s1 ? s1.index : 0) + (s2 ? 1 : 0);
  }

  function runBeforePass() {
    let sink = 0;
    let selectorCalls = 0;
    let treeScans = 0;

    for (let frame = 0; frame < DRAG_FRAMES; frame += 1) {
      const state = makeDragState(frame);
      for (let i = 0; i < totalNodes; i += 1) {
        sink += evalBlockResizeOverlaySelectors(state);
        selectorCalls += 4;
      }
      for (let i = 0; i < textAndLinkBlockNodes; i += 1) {
        sink += evalSelectedBlockToolbarSelectors(state);
        selectorCalls += 2;
      }
      const counts = collectAnchorIdCounts(state.data, selectedNode.id);
      sink += counts.get(selectedAnchorId) ?? 0;
      treeScans += 1;
    }

    return { sink, selectorCalls, treeScans };
  }

  function runAfterPass() {
    let sink = 0;
    let selectorCalls = 0;
    let treeScans = 0;

    for (let frame = 0; frame < DRAG_FRAMES; frame += 1) {
      const state = makeDragState(frame);
      // Outer BlockResizeOverlay shell returns children for N - 1 unselected nodes (0 selectors).
      // Only the 1 selected node evaluates its 4 selectors.
      sink += evalBlockResizeOverlaySelectors(state);
      selectorCalls += 4;

      // InlineTextBlock uses zero-selector useSelectBlock (0 selectors).
      // selectAnchorIdConflictCount short-circuits to 0 when isDragging === true (0 tree scans).
      const conflictCount = state.ui.isDragging ? 0 : 1;
      sink += conflictCount;
    }

    return { sink, selectorCalls, treeScans };
  }

  // Warmup
  runBeforePass();
  runAfterPass();

  const beforeIterations = 10;
  let beforeResult = null;
  const beforeStart = performance.now();
  for (let i = 0; i < beforeIterations; i += 1) {
    beforeResult = runBeforePass();
  }
  const totalMsBefore = (performance.now() - beforeStart) / beforeIterations;

  const afterIterations = 200;
  let afterResult = null;
  const afterStart = performance.now();
  for (let i = 0; i < afterIterations; i += 1) {
    afterResult = runAfterPass();
  }
  const totalMsAfter = (performance.now() - afterStart) / afterIterations;

  const selectorCallsPerFrameBefore = beforeResult.selectorCalls / DRAG_FRAMES;
  const selectorCallsPerFrameAfter = afterResult.selectorCalls / DRAG_FRAMES;

  return {
    totalNodes,
    textAndLinkBlockNodes,
    frames: DRAG_FRAMES,
    selectorCallsPerFrameBefore,
    selectorCallsPerFrameAfter,
    selectorReductionPct: pctReduction(selectorCallsPerFrameBefore, selectorCallsPerFrameAfter),
    treeScansIn60FramesBefore: beforeResult.treeScans,
    treeScansIn60FramesAfter: afterResult.treeScans,
    totalMsBefore: round(totalMsBefore, 4),
    totalMsAfter: round(totalMsAfter, 4),
    avgFrameMsBefore: round(totalMsBefore / DRAG_FRAMES, 4),
    avgFrameMsAfter: round(totalMsAfter / DRAG_FRAMES, 4),
    speedupFactor: totalMsAfter > 0 ? round(totalMsBefore / totalMsAfter, 2) : null,
    _checksum: beforeResult.sink + afterResult.sink,
  };
}

function createMockStyleTarget(initial) {
  const styles = new Map(Object.entries(initial));
  return {
    styles,
    element: {
      style: {
        getPropertyValue(prop) {
          return styles.get(prop) ?? '';
        },
        setProperty(prop, value) {
          if (value === null || value === '') {
            styles.delete(prop);
          } else {
            styles.set(prop, value);
          }
        },
        removeProperty(prop) {
          const previous = styles.get(prop) ?? '';
          styles.delete(prop);
          return previous;
        },
      },
    },
  };
}

function captureBlockPreviewStyles(element) {
  return {
    width: element.style.getPropertyValue('width'),
    'max-width': element.style.getPropertyValue('max-width'),
    'min-height': element.style.getPropertyValue('min-height'),
    'margin-left': element.style.getPropertyValue('margin-left'),
    'margin-right': element.style.getPropertyValue('margin-right'),
    flex: element.style.getPropertyValue('flex'),
  };
}

function applyBlockPreviewStyles(element, values) {
  element.style.removeProperty('flex');
  element.style.removeProperty('max-width');
  element.style.setProperty('width', `${String(values.widthPercent)}%`);
  if (values.applyMargins) {
    element.style.setProperty('margin-left', `${String(values.marginLeftPercent)}%`);
    element.style.setProperty('margin-right', 'auto');
  }
  if (!values.heightLocked) {
    if (values.minHeightPx > DEFAULT_BLOCK_MIN_HEIGHT_PX) {
      element.style.setProperty('min-height', `${String(values.minHeightPx)}px`);
    } else {
      element.style.removeProperty('min-height');
    }
  }
}

function restoreBlockPreviewStyles(element, saved) {
  for (const prop of RESIZE_PREVIEW_STYLE_PROPS) {
    const value = saved[prop];
    if (value.length > 0) {
      element.style.setProperty(prop, value);
    } else {
      element.style.removeProperty(prop);
    }
  }
}

function dispatchReplaceCommit(data, targetIndex, widthPercent, minHeightPx, marginLeftPercent) {
  const content = Array.isArray(data.content) ? data.content : [];
  const nextContent = content.slice();
  const target = nextContent[targetIndex];
  if (isPuckComponentNode(target)) {
    nextContent[targetIndex] = {
      ...target,
      props: {
        ...target.props,
        widthPercent,
        minHeightPx,
        marginLeftPercent,
      },
    };
  }
  const nextData = {
    ...data,
    content: nextContent,
  };
  const counts = collectAnchorIdCounts(nextData, undefined);
  return { nextData, anchorCount: counts.size };
}

/**
 * Suite 2: 60-Frame Continuous Block Resize (2s drag per template).
 */
function runContinuousResizeSuite(fixture) {
  const { data, totalNodes } = fixture;
  const targetIndex = 0;

  function runBeforePass() {
    let currentData = data;
    let dispatches = 0;
    let commits = 0;
    let treeScans = 0;
    let sink = 0;

    for (let frame = 0; frame < RESIZE_FRAMES; frame += 1) {
      const widthPercent = 40 + (frame % 50);
      const minHeightPx = 120 + frame * 2;
      const marginLeftPercent = frame % 15;
      const result = dispatchReplaceCommit(
        currentData,
        targetIndex,
        widthPercent,
        minHeightPx,
        marginLeftPercent
      );
      currentData = result.nextData;
      sink += result.anchorCount;
      dispatches += 1;
      commits += 1;
      treeScans += 1;
    }

    return { dispatches, commits, treeScans, sink };
  }

  function runAfterPass() {
    const { element, styles } = createMockStyleTarget({
      width: '100%',
      'max-width': '1200px',
      flex: '1 1 auto',
    });
    const saved = captureBlockPreviewStyles(element);
    let lastWidth = 100;
    let lastHeight = 120;
    let lastMarginLeft = 0;
    let sink = 0;

    for (let frame = 0; frame < RESIZE_FRAMES; frame += 1) {
      lastWidth = 40 + (frame % 50);
      lastHeight = 120 + frame * 2;
      lastMarginLeft = frame % 15;
      applyBlockPreviewStyles(element, {
        widthPercent: lastWidth,
        minHeightPx: lastHeight,
        marginLeftPercent: lastMarginLeft,
        heightLocked: false,
        applyMargins: true,
      });
      sink += styles.size;
    }

    // Single pointerup restores saved styles and executes 1 replace commit (recordHistory: true)
    restoreBlockPreviewStyles(element, saved);
    const result = dispatchReplaceCommit(data, targetIndex, lastWidth, lastHeight, lastMarginLeft);
    sink += result.anchorCount;

    return {
      dispatches: 1,
      commits: 1,
      treeScans: 1,
      sink,
    };
  }

  // Warmup
  runBeforePass();
  runAfterPass();

  const beforeIterations = 10;
  let beforeResult = null;
  const beforeStart = performance.now();
  for (let i = 0; i < beforeIterations; i += 1) {
    beforeResult = runBeforePass();
  }
  const totalMsBefore = (performance.now() - beforeStart) / beforeIterations;

  const afterIterations = 50;
  let afterResult = null;
  const afterStart = performance.now();
  for (let i = 0; i < afterIterations; i += 1) {
    afterResult = runAfterPass();
  }
  const totalMsAfter = (performance.now() - afterStart) / afterIterations;

  return {
    totalNodes,
    frames: RESIZE_FRAMES,
    dispatchesBefore: beforeResult.dispatches,
    dispatchesAfter: afterResult.dispatches,
    commitsBefore: beforeResult.commits,
    commitsAfter: afterResult.commits,
    commitReductionPct: pctReduction(beforeResult.commits, afterResult.commits),
    treeScansBefore: beforeResult.treeScans,
    treeScansAfter: afterResult.treeScans,
    totalMsBefore: round(totalMsBefore, 4),
    totalMsAfter: round(totalMsAfter, 4),
    avgFrameMsBefore: round(totalMsBefore / RESIZE_FRAMES, 4),
    avgFrameMsAfter: round(totalMsAfter / RESIZE_FRAMES, 4),
    speedupFactor: totalMsAfter > 0 ? round(totalMsBefore / totalMsAfter, 2) : null,
    _checksum: beforeResult.sink + afterResult.sink,
  };
}

/**
 * Suite 3: MediaDropLayer dragover Target Caching & Drop Dispatches (120 dragover ticks + 1 drop).
 */
function runMediaDropSuite() {
  // Build a 6-level mock DOM chain where root carries [data-puck-dropzone] and leaf is pointer target.
  const rootZone = {
    id: 'root-dropzone',
    dataset: { puckDropzone: 'root:default-zone' },
    parentElement: null,
  };
  let current = rootZone;
  for (let level = 1; level < 6; level += 1) {
    current = {
      id: `nested-node-${String(level)}`,
      dataset: {},
      parentElement: current,
    };
  }
  const leafTarget = current;

  function findDropZoneWalk(startNode) {
    let hops = 0;
    let node = startNode;
    while (node !== null) {
      hops += 1;
      if (node.dataset && typeof node.dataset.puckDropzone === 'string') {
        return { zone: node.dataset.puckDropzone, hops };
      }
      node = node.parentElement;
    }
    return { zone: null, hops };
  }

  function runBeforePass() {
    let walks = 0;
    let hops = 0;
    let resolvedZone = null;

    for (let tick = 0; tick < DRAG_OVER_TICKS; tick += 1) {
      const result = findDropZoneWalk(leafTarget);
      walks += 1;
      hops += result.hops;
      resolvedZone = result.zone;
    }

    // Pre-optimization drop dispatches 3 Puck actions: insert + replace + trailing setUi
    const dispatches = [
      { type: 'insert', componentType: 'ImageBoxBlock', destinationZone: resolvedZone, index: 0 },
      { type: 'replace', destinationZone: resolvedZone, index: 0, recordHistory: false },
      { type: 'setUi', ui: { itemSelector: { zone: resolvedZone, index: 0 } } },
    ];

    return { walks, hops, dropDispatches: dispatches.length, sink: hops + dispatches.length };
  }

  function runAfterPass() {
    let walks = 0;
    let hops = 0;
    let cacheHits = 0;
    let lastTarget = null;
    let cachedZone = null;

    for (let tick = 0; tick < DRAG_OVER_TICKS; tick += 1) {
      const eventTarget = leafTarget;
      if (eventTarget === lastTarget) {
        cacheHits += 1;
      } else {
        const result = findDropZoneWalk(eventTarget);
        walks += 1;
        hops += result.hops;
        lastTarget = eventTarget;
        cachedZone = result.zone;
      }
    }

    // Post-optimization drop dispatches 2 Puck actions: insert + replace with ui.itemSelector
    const dispatches = [
      { type: 'insert', componentType: 'ImageBoxBlock', destinationZone: cachedZone, index: 0 },
      {
        type: 'replace',
        destinationZone: cachedZone,
        index: 0,
        recordHistory: false,
        ui: { itemSelector: { zone: cachedZone, index: 0 } },
      },
    ];

    return {
      walks,
      hops,
      cacheHits,
      dropDispatches: dispatches.length,
      sink: hops + cacheHits + dispatches.length,
    };
  }

  // Warmup
  runBeforePass();
  runAfterPass();

  const iterations = 500;
  let beforeResult = null;
  const beforeStart = performance.now();
  for (let i = 0; i < iterations; i += 1) {
    beforeResult = runBeforePass();
  }
  const totalMsBefore = (performance.now() - beforeStart) / iterations;

  let afterResult = null;
  const afterStart = performance.now();
  for (let i = 0; i < iterations; i += 1) {
    afterResult = runAfterPass();
  }
  const totalMsAfter = (performance.now() - afterStart) / iterations;

  return {
    dragOverTicks: DRAG_OVER_TICKS,
    dragOverWalksBefore: beforeResult.walks,
    dragOverWalksAfter: afterResult.walks,
    walkReductionPct: pctReduction(beforeResult.walks, afterResult.walks),
    nodeHopsBefore: beforeResult.hops,
    nodeHopsAfter: afterResult.hops,
    cacheHitsAfter: afterResult.cacheHits,
    dropDispatchesBefore: beforeResult.dropDispatches,
    dropDispatchesAfter: afterResult.dropDispatches,
    dispatchReductionPct: pctReduction(beforeResult.dropDispatches, afterResult.dropDispatches),
    totalMsBefore: round(totalMsBefore, 4),
    totalMsAfter: round(totalMsAfter, 4),
    speedupFactor: totalMsAfter > 0 ? round(totalMsBefore / totalMsAfter, 2) : null,
    _checksum: beforeResult.sink + afterResult.sink,
  };
}

/**
 * Suite 4: Phase 1-3 Static Invariant Gate via profile-editor-baseline.mjs --json.
 */
function runStaticInvariantGate() {
  const profilerPath = path.join(__dirname, 'profile-editor-baseline.mjs');
  const stdout = execFileSync(process.execPath, [profilerPath, '--json'], {
    encoding: 'utf8',
  });
  const profile = JSON.parse(stdout);
  const { hotspots } = profile;

  const definitions = [
    {
      name: 'hotspots.puckEditor.totalHazards',
      expected: 0,
      actual: hotspots.puckEditor.totalHazards,
    },
    {
      name: 'hotspots.blockPanel.usesHiddenAttribute',
      expected: false,
      actual: hotspots.blockPanel.usesHiddenAttribute,
    },
    {
      name: 'hotspots.blockPanel.usesConditionalRender',
      expected: true,
      actual: hotspots.blockPanel.usesConditionalRender,
    },
    {
      name: 'hotspots.blockPanel.collapsedItemsMountedByDefault',
      expected: 0,
      actual: hotspots.blockPanel.collapsedItemsMountedByDefault,
    },
    {
      name: 'hotspots.selectors.blockResizeOverlayGated',
      expected: true,
      actual: hotspots.selectors.blockResizeOverlayGated,
    },
    {
      name: 'hotspots.selectors.floatingToolbarGated',
      expected: true,
      actual: hotspots.selectors.floatingToolbarGated,
    },
    {
      name: 'hotspots.selectors.directBlockToolbarActionsCallers',
      expected: 0,
      actual: hotspots.selectors.directBlockToolbarActionsCallers,
    },
    {
      name: 'hotspots.selectors.inlineTextUsesSelectedToolbar',
      expected: false,
      actual: hotspots.selectors.inlineTextUsesSelectedToolbar,
    },
    {
      name: 'hotspots.selectors.anchorIdConflictGated',
      expected: true,
      actual: hotspots.selectors.anchorIdConflictGated,
    },
    {
      name: 'hotspots.selectors.unselectedPerBlockSelectors',
      expected: 0,
      actual: hotspots.selectors.unselectedPerBlockSelectors,
    },
    {
      name: 'hotspots.selectors.estimatedPerUpdateFanOutTemplateA',
      expected: 0,
      actual: hotspots.selectors.estimatedPerUpdateFanOutTemplateA,
    },
    {
      name: 'hotspots.css.dragHotHasSelectorCount',
      expected: 0,
      actual: hotspots.css.dragHotHasSelectorCount,
    },
    {
      name: 'hotspots.resizeAndMemo.resizePointerMoveDispatchCount',
      expected: 0,
      actual: hotspots.resizeAndMemo.resizePointerMoveDispatchCount,
    },
    {
      name: 'hotspots.resizeAndMemo.blockWidthWrapperMemoized',
      expected: true,
      actual: hotspots.resizeAndMemo.blockWidthWrapperMemoized,
    },
    {
      name: 'hotspots.resizeAndMemo.blockLayoutMemoized',
      expected: true,
      actual: hotspots.resizeAndMemo.blockLayoutMemoized,
    },
    {
      name: 'hotspots.resizeAndMemo.mediaDropDispatchCount',
      expected: 2,
      actual: hotspots.resizeAndMemo.mediaDropDispatchCount,
    },
    {
      name: 'hotspots.resizeAndMemo.mediaDropDragOverCached',
      expected: true,
      actual: hotspots.resizeAndMemo.mediaDropDragOverCached,
    },
  ];

  const invariantChecks = definitions.map((check) => ({
    name: check.name,
    expected: check.expected,
    actual: check.actual,
    passed: check.actual === check.expected,
  }));

  const invariantsPassed = invariantChecks.every((check) => check.passed);

  return {
    invariantsPassed,
    invariantChecks,
    profileSummary: {
      templateANodes: profile.templates['template-a.json'].totalNodes,
      templateBNodes: profile.templates['template-b.json'].totalNodes,
      hasSelectorCount: hotspots.css.hasSelectorCount,
      dragHotHasSelectorCount: hotspots.css.dragHotHasSelectorCount,
    },
  };
}

function runBenchmarks() {
  const fixtures = TEMPLATE_FILES.map(loadTemplateFixture);
  const dragSelectorFanOut = {};
  const continuousResize = {};

  for (const fixture of fixtures) {
    dragSelectorFanOut[fixture.filename] = runDragSelectorSuite(fixture);
    continuousResize[fixture.filename] = runContinuousResizeSuite(fixture);
  }

  const mediaDrop = runMediaDropSuite();
  const staticGate = runStaticInvariantGate();

  return {
    generatedAt: new Date().toISOString(),
    nodeVersion: process.version,
    suites: {
      dragSelectorFanOut,
      continuousResize,
      mediaDrop,
    },
    invariantsPassed: staticGate.invariantsPassed,
    invariantChecks: staticGate.invariantChecks,
    profileSummary: staticGate.profileSummary,
  };
}

function formatMarkdown(report) {
  const lines = [];
  lines.push('# CMS Editor DnD & Resize Benchmark Results');
  lines.push('');
  lines.push(`Generated: \`${report.generatedAt}\` (Node \`${report.nodeVersion}\`)`);
  lines.push('');

  lines.push('## Suite 1 — Drag-Frame Store Selector Fan-Out (60 Drag Frames)');
  lines.push('');
  lines.push(
    '| Template | Nodes | Selectors/Frame (Before) | Selectors/Frame (After) | Reduction | Tree Scans (60f) | Total ms (Before → After) | Avg Frame ms (Before → After) | Speedup |'
  );
  lines.push('| --- | ---: | ---: | ---: | ---: | --- | --- | --- | ---: |');
  for (const [name, s] of Object.entries(report.suites.dragSelectorFanOut)) {
    lines.push(
      `| \`${name}\` | ${s.totalNodes} | ${s.selectorCallsPerFrameBefore} | ${s.selectorCallsPerFrameAfter} | **-${s.selectorReductionPct}%** | ${s.treeScansIn60FramesBefore} → ${s.treeScansIn60FramesAfter} | ${s.totalMsBefore} → ${s.totalMsAfter} ms | ${s.avgFrameMsBefore} → ${s.avgFrameMsAfter} ms | ${s.speedupFactor ?? '∞'}x |`
    );
  }
  lines.push('');

  lines.push('## Suite 2 — 60-Frame Continuous Block Resize (2s Drag)');
  lines.push('');
  lines.push(
    '| Template | Nodes | Dispatches (Before → After) | Commits (Before → After) | Commit Reduction | Total ms (Before → After) | Avg Frame ms (Before → After) | Speedup |'
  );
  lines.push('| --- | ---: | --- | --- | ---: | --- | --- | ---: |');
  for (const [name, s] of Object.entries(report.suites.continuousResize)) {
    lines.push(
      `| \`${name}\` | ${s.totalNodes} | ${s.dispatchesBefore} → ${s.dispatchesAfter} | ${s.commitsBefore} → ${s.commitsAfter} | **-${s.commitReductionPct}%** | ${s.totalMsBefore} → ${s.totalMsAfter} ms | ${s.avgFrameMsBefore} → ${s.avgFrameMsAfter} ms | ${s.speedupFactor ?? '∞'}x |`
    );
  }
  lines.push('');

  const md = report.suites.mediaDrop;
  lines.push(
    '## Suite 3 — `MediaDropLayer` `dragover` Caching & Drop Dispatches (120 Ticks + Drop)'
  );
  lines.push('');
  lines.push('| Metric | Before | After | Reduction |');
  lines.push('| --- | ---: | ---: | ---: |');
  lines.push(
    `| DOM walks per 120 \`dragover\` ticks | ${md.dragOverWalksBefore} | ${md.dragOverWalksAfter} | **-${md.walkReductionPct}%** |`
  );
  lines.push(
    `| Total DOM node hops | ${md.nodeHopsBefore} | ${md.nodeHopsAfter} | **-${pctReduction(md.nodeHopsBefore, md.nodeHopsAfter)}%** |`
  );
  lines.push(
    `| Puck dispatches per drop | ${md.dropDispatchesBefore} | ${md.dropDispatchesAfter} | **-${md.dispatchReductionPct}%** |`
  );
  lines.push(
    `| Elapsed time (120 ticks + drop) | ${md.totalMsBefore} ms | ${md.totalMsAfter} ms | ${md.speedupFactor ?? '∞'}x faster |`
  );
  lines.push('');

  lines.push('## Suite 4 — Phase 1–3 Static Invariant Gate');
  lines.push('');
  lines.push(`Overall status: **${report.invariantsPassed ? 'PASSED' : 'FAILED'}**`);
  lines.push('');
  lines.push('| Invariant | Expected | Actual | Status |');
  lines.push('| --- | --- | --- | --- |');
  for (const check of report.invariantChecks) {
    lines.push(
      `| \`${check.name}\` | \`${String(check.expected)}\` | \`${String(check.actual)}\` | ${check.passed ? 'PASS' : 'FAIL'} |`
    );
  }
  lines.push('');

  return lines.join('\n');
}

const args = new Set(process.argv.slice(2));
const report = runBenchmarks();

if (!report.invariantsPassed) {
  process.exitCode = 1;
}

if (args.has('--json')) {
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
} else {
  process.stdout.write(`${formatMarkdown(report)}\n`);
}
