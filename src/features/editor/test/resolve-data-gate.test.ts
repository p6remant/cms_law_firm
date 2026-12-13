import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { shouldSkipMigrationResolve } from '../utils/resolve-data-gate.ts';

void describe('shouldSkipMigrationResolve', () => {
  void it('never skips load, insert, force, or move', () => {
    for (const trigger of ['load', 'insert', 'force', 'move'] as const) {
      assert.equal(shouldSkipMigrationResolve(trigger, { label: true }, ['options']), false);
    }
  });

  void it('skips replace when no watched keys changed', () => {
    assert.equal(
      shouldSkipMigrationResolve('replace', { label: true, layout: true }, ['options', 'type']),
      true
    );
  });

  void it('runs replace when a watched key changed', () => {
    assert.equal(
      shouldSkipMigrationResolve('replace', { options: true, label: true }, ['options', 'type']),
      false
    );
  });
});
