import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computePopoverPosition } from '@/features/editor/utils/popover-position';

const base = {
  triggerLeft: 100,
  popoverHeight: 200,
  viewportWidth: 1200,
  viewportHeight: 800,
  preferredWidth: 300,
};

void describe('computePopoverPosition', () => {
  void it('opens below the trigger when there is room', () => {
    const position = computePopoverPosition({
      ...base,
      triggerTop: 300,
      triggerBottom: 340,
    });

    assert.equal(position.placement, 'below');
    assert.equal(position.top, 344);
    assert.equal(position.width, 300);
    assert.equal(position.maxHeight, 200);
  });

  void it('flips above when the trigger sits at the bottom edge', () => {
    const position = computePopoverPosition({
      ...base,
      triggerTop: 700,
      triggerBottom: 740,
    });

    assert.equal(position.placement, 'above');
    assert.ok(position.top >= 8);
    assert.ok(position.top + position.maxHeight <= 700);
  });

  void it('opens below when the trigger sits at the top edge', () => {
    const position = computePopoverPosition({
      ...base,
      triggerTop: 20,
      triggerBottom: 60,
    });

    assert.equal(position.placement, 'below');
    assert.equal(position.top, 64);
  });

  void it('caps the height on the roomier side when neither side fits', () => {
    const position = computePopoverPosition({
      ...base,
      triggerTop: 120,
      triggerBottom: 400,
      popoverHeight: 600,
      viewportHeight: 500,
    });

    // Space above (108) beats space below (88), so it opens above and scrolls.
    assert.equal(position.placement, 'above');
    assert.equal(position.maxHeight, 108);
    assert.ok(position.top >= 8);
    assert.ok(position.top + position.maxHeight <= 500);
  });

  void it('clamps a wide popover inside the right edge', () => {
    const position = computePopoverPosition({
      ...base,
      triggerTop: 300,
      triggerBottom: 340,
      triggerLeft: 1100,
      viewportWidth: 1200,
      preferredWidth: 300,
    });

    assert.equal(position.left, 1200 - 300 - 8);
  });

  void it('shrinks the width to the viewport on a narrow canvas', () => {
    const position = computePopoverPosition({
      ...base,
      triggerTop: 300,
      triggerBottom: 340,
      viewportWidth: 240,
      preferredWidth: 300,
    });

    assert.equal(position.width, 240 - 16);
    assert.equal(position.left, 8);
  });

  void it('never returns a negative width or left offset', () => {
    const position = computePopoverPosition({
      ...base,
      triggerTop: 300,
      triggerBottom: 340,
      triggerLeft: -40,
      viewportWidth: 12,
      preferredWidth: 300,
    });

    assert.ok(position.width >= 0);
    assert.equal(position.left, 8);
  });
});
