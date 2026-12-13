import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const profilerPath = resolve(cmsRootDir, 'scripts/profile-editor-baseline.mjs');
const benchmarkPath = resolve(cmsRootDir, 'scripts/benchmark-editor-dnd.mjs');

type TemplateComplexitySummary = {
  totalNodes: number;
};

type ProfilerReport = {
  templates: {
    'template-a.json': TemplateComplexitySummary;
    'template-b.json': TemplateComplexitySummary;
  };
  hotspots: {
    puckEditor: {
      totalHazards: number;
    };
    blockPanel: {
      usesHiddenAttribute: boolean;
      usesConditionalRender: boolean;
      collapsedItemsMountedByDefault: number;
    };
    selectors: {
      blockResizeOverlayGated: boolean;
      floatingToolbarGated: boolean;
      directBlockToolbarActionsCallers: number;
      inlineTextUsesSelectedToolbar: boolean;
      anchorIdConflictGated: boolean;
      unselectedPerBlockSelectors: number;
      estimatedPerUpdateFanOutTemplateA: number;
    };
    css: {
      hasSelectorCount: number;
      dragHotHasSelectorCount: number;
    };
    resizeAndMemo: {
      resizePointerMoveDispatchCount: number;
      blockWidthWrapperMemoized: boolean;
      blockLayoutMemoized: boolean;
      mediaDropDispatchCount: number;
      mediaDropDragOverCached: boolean;
    };
  };
};

type DragSelectorSuiteResult = {
  totalNodes: number;
  selectorCallsPerFrameBefore: number;
  selectorCallsPerFrameAfter: number;
  selectorReductionPct: number;
  treeScansIn60FramesBefore: number;
  treeScansIn60FramesAfter: number;
};

type ContinuousResizeSuiteResult = {
  totalNodes: number;
  dispatchesBefore: number;
  dispatchesAfter: number;
  commitsBefore: number;
  commitsAfter: number;
  commitReductionPct: number;
};

type MediaDropSuiteResult = {
  dragOverWalksBefore: number;
  dragOverWalksAfter: number;
  dropDispatchesBefore: number;
  dropDispatchesAfter: number;
};

type InvariantCheckResult = {
  name: string;
  expected: boolean | number;
  actual: boolean | number;
  passed: boolean;
};

type BenchmarkReport = {
  suites: {
    dragSelectorFanOut: {
      'template-a.json': DragSelectorSuiteResult;
      'template-b.json': DragSelectorSuiteResult;
    };
    continuousResize: {
      'template-a.json': ContinuousResizeSuiteResult;
      'template-b.json': ContinuousResizeSuiteResult;
    };
    mediaDrop: MediaDropSuiteResult;
  };
  invariantsPassed: boolean;
  invariantChecks: InvariantCheckResult[];
};

function runJsonScript(scriptPath: string): unknown {
  const stdout = execFileSync(process.execPath, [scriptPath, '--json'], {
    encoding: 'utf8',
  });
  return JSON.parse(stdout) as unknown;
}

void describe('CMS Editor DnD & Resize Milestone Performance Gate', () => {
  void describe('Static Profiler Milestone Invariants (profile-editor-baseline.mjs)', () => {
    const profile = runJsonScript(profilerPath) as ProfilerReport;

    void it('locks template fixture node count baselines', () => {
      assert.equal(profile.templates['template-a.json'].totalNodes, 792);
      assert.equal(profile.templates['template-b.json'].totalNodes, 376);
    });

    void it('enforces all Phase 1 Puck prop stability and block panel invariants', () => {
      assert.equal(profile.hotspots.puckEditor.totalHazards, 0);
      assert.equal(profile.hotspots.blockPanel.usesHiddenAttribute, false);
      assert.equal(profile.hotspots.blockPanel.usesConditionalRender, true);
      assert.equal(profile.hotspots.blockPanel.collapsedItemsMountedByDefault, 0);
    });

    void it('enforces all Phase 2 selector gating and anchor-scan invariants', () => {
      const { selectors } = profile.hotspots;
      assert.equal(selectors.blockResizeOverlayGated, true);
      assert.equal(selectors.floatingToolbarGated, true);
      assert.equal(selectors.directBlockToolbarActionsCallers, 0);
      assert.equal(selectors.inlineTextUsesSelectedToolbar, false);
      assert.equal(selectors.anchorIdConflictGated, true);
      assert.equal(selectors.unselectedPerBlockSelectors, 0);
      assert.equal(selectors.estimatedPerUpdateFanOutTemplateA, 0);
    });

    void it('enforces all Phase 3 CSS :has(), DOM-preview resize, memoization, and MediaDropLayer invariants', () => {
      const { css, resizeAndMemo } = profile.hotspots;
      assert.equal(css.dragHotHasSelectorCount, 0);
      assert.ok(
        css.hasSelectorCount <= 1,
        `Expected css.hasSelectorCount <= 1, got ${String(css.hasSelectorCount)}`
      );
      assert.equal(resizeAndMemo.resizePointerMoveDispatchCount, 0);
      assert.equal(resizeAndMemo.blockWidthWrapperMemoized, true);
      assert.equal(resizeAndMemo.blockLayoutMemoized, true);
      assert.equal(resizeAndMemo.mediaDropDispatchCount, 2);
      assert.equal(resizeAndMemo.mediaDropDragOverCached, true);
    });
  });

  void describe('Benchmark Suite Milestone Invariants (benchmark-editor-dnd.mjs)', () => {
    const benchmark = runJsonScript(benchmarkPath) as BenchmarkReport;

    void it('passes all static invariants inside the benchmark harness with zero failures', () => {
      assert.equal(benchmark.invariantsPassed, true);
      const failed = benchmark.invariantChecks.filter((check) => !check.passed);
      assert.deepEqual(failed, []);
      assert.ok(benchmark.invariantChecks.length >= 14);
    });

    void it('reduces template-a.json drag-frame selector fan-out by > 99% with zero drag tree scans', () => {
      const templateA = benchmark.suites.dragSelectorFanOut['template-a.json'];
      assert.equal(templateA.totalNodes, 792);
      assert.ok(
        templateA.selectorReductionPct > 99,
        `Expected template-a.json selectorReductionPct > 99, got ${String(templateA.selectorReductionPct)}`
      );
      assert.equal(templateA.selectorCallsPerFrameAfter, 4);
      assert.equal(templateA.treeScansIn60FramesAfter, 0);
    });

    void it('reduces 60-frame continuous resize dispatches and commits from 60 to 1 on both templates', () => {
      const templateA = benchmark.suites.continuousResize['template-a.json'];
      const templateB = benchmark.suites.continuousResize['template-b.json'];

      assert.equal(templateA.dispatchesBefore, 60);
      assert.equal(templateA.dispatchesAfter, 1);
      assert.equal(templateA.commitsBefore, 60);
      assert.equal(templateA.commitsAfter, 1);

      assert.equal(templateB.dispatchesBefore, 60);
      assert.equal(templateB.dispatchesAfter, 1);
      assert.equal(templateB.commitsBefore, 60);
      assert.equal(templateB.commitsAfter, 1);
    });

    void it('reduces MediaDropLayer dragover walks from 120 to 1 and drop dispatches from 3 to 2', () => {
      const { mediaDrop } = benchmark.suites;
      assert.equal(mediaDrop.dragOverWalksBefore, 120);
      assert.equal(mediaDrop.dragOverWalksAfter, 1);
      assert.equal(mediaDrop.dropDispatchesBefore, 3);
      assert.equal(mediaDrop.dropDispatchesAfter, 2);
    });
  });
});
