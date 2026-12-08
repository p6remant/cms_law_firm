import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isSameItemSelector } from '../utils/selection-utils.ts';

void describe('isSameItemSelector', () => {
  void it('matches the same zone and index', () => {
    assert.strictEqual(
      isSameItemSelector(
        { zone: 'root:default-zone', index: 2 },
        { zone: 'root:default-zone', index: 2 }
      ),
      true
    );
  });

  void it('treats sibling indexes as different blocks', () => {
    assert.strictEqual(
      isSameItemSelector(
        { zone: 'root:default-zone', index: 2 },
        { zone: 'root:default-zone', index: 3 }
      ),
      false
    );
  });

  void it('treats the same index in another zone as a different block', () => {
    assert.strictEqual(
      isSameItemSelector(
        { zone: 'grid-1:column-2', index: 0 },
        { zone: 'grid-1:column-1', index: 0 }
      ),
      false
    );
  });

  void it('returns false when either side has no selection', () => {
    assert.strictEqual(isSameItemSelector(null, { zone: 'root:default-zone', index: 0 }), false);
    assert.strictEqual(isSameItemSelector({ zone: 'root:default-zone', index: 0 }, null), false);
    assert.strictEqual(isSameItemSelector(undefined, undefined), false);
  });
});
