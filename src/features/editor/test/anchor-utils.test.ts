import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { isValidAnchorId, sanitizeAnchorId } from '../utils/anchor-utils.ts';

void describe('sanitizeAnchorId', () => {
  void it('strips leading hashes and lowercases', () => {
    assert.strictEqual(sanitizeAnchorId('#Pricing'), 'pricing');
    assert.strictEqual(sanitizeAnchorId('##Contact Us'), 'contact-us');
  });

  void it('converts whitespace runs to single dashes', () => {
    assert.strictEqual(sanitizeAnchorId('  our   team  '), 'our-team');
  });

  void it('keeps letters, digits, dashes and underscores', () => {
    assert.strictEqual(sanitizeAnchorId('faq_2026-section-1'), 'faq_2026-section-1');
  });

  void it('drops characters that are invalid in an id', () => {
    assert.strictEqual(sanitizeAnchorId('price$%& list!'), 'price-list');
  });

  void it('returns an empty string for empty input', () => {
    assert.strictEqual(sanitizeAnchorId(''), '');
    assert.strictEqual(sanitizeAnchorId(undefined), '');
    assert.strictEqual(sanitizeAnchorId(null), '');
    assert.strictEqual(sanitizeAnchorId('###'), '');
  });
});

void describe('isValidAnchorId', () => {
  void it('accepts values that survive sanitization', () => {
    assert.strictEqual(isValidAnchorId('#pricing'), true);
    assert.strictEqual(isValidAnchorId('pricing'), true);
  });

  void it('rejects values that sanitize to nothing', () => {
    assert.strictEqual(isValidAnchorId('  '), false);
    assert.strictEqual(isValidAnchorId('#'), false);
    assert.strictEqual(isValidAnchorId(undefined), false);
  });
});
