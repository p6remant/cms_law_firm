import { normalizeLinkUrl } from '@/features/editor/utils/inline-text-utils';
import { sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';
import type { ButtonAction } from '../types';

export type ButtonDestination = {
  href: string;
  as: 'a' | 'button';
};

/**
 * Resolves where a basic Button points. Link destinations are sanitized and
 * anchors are prefixed; anything else renders as a real (non-navigating)
 * button so the block never produces a dead link.
 */
export function resolveButtonDestination(props: {
  action?: ButtonAction;
  href?: string;
  anchorId?: string;
}): ButtonDestination {
  if (props.action === 'anchor') {
    const anchorId = sanitizeAnchorId(typeof props.anchorId === 'string' ? props.anchorId : '');
    return anchorId ? { href: `#${anchorId}`, as: 'a' } : { href: '', as: 'button' };
  }

  if (props.action === 'link') {
    const href = normalizeLinkUrl(typeof props.href === 'string' ? props.href : '');
    return href ? { href, as: 'a' } : { href: '', as: 'button' };
  }

  return { href: '', as: 'button' };
}

const LEGACY_VARIANTS = new Set(['primary', 'secondary', 'outline', 'link', 'ghost']);
const BUTTON_SIZES = new Set(['sm', 'md', 'lg']);
const BUTTON_RADII = new Set(['none', 'sm', 'md', 'lg', 'pill']);
const BUTTON_ACTIONS = new Set(['link', 'anchor', 'none']);

/**
 * Fills in the current Button defaults for content saved before this block
 * carried variant/color/size/radius/action. Returns only the props that need a
 * change so untouched nodes stay untouched.
 */
export function normalizeButtonProps(raw: Record<string, unknown>): Record<string, unknown> {
  const patch: Record<string, unknown> = {};
  const rawVariant = typeof raw.variant === 'string' ? raw.variant : undefined;

  if ('color' in raw) {
    // Already migrated.
  } else if (rawVariant === 'secondary') {
    patch.color = 'secondary';
  } else {
    patch.color = 'primary';
  }

  if (rawVariant && LEGACY_VARIANTS.has(rawVariant)) {
    patch.variant = rawVariant === 'primary' || rawVariant === 'secondary' ? 'solid' : rawVariant;
  } else if (!rawVariant) {
    patch.variant = 'solid';
  }

  if (typeof raw.icon !== 'string') patch.icon = '';
  if (raw.iconPosition !== 'start' && raw.iconPosition !== 'end') patch.iconPosition = 'end';
  if (!BUTTON_SIZES.has(String(raw.size))) patch.size = 'md';
  if (!BUTTON_RADII.has(String(raw.borderRadius))) patch.borderRadius = 'md';
  if (!BUTTON_ACTIONS.has(String(raw.action))) {
    patch.action = typeof raw.href === 'string' && raw.href.trim().length > 0 ? 'link' : 'none';
  }
  if (raw.target !== '_blank' && raw.target !== '_self') patch.target = '_self';
  if (typeof raw.href !== 'string') patch.href = '';
  if (typeof raw.anchorId !== 'string') patch.anchorId = '';
  if (raw.align !== 'left' && raw.align !== 'center' && raw.align !== 'right') {
    patch.align = 'left';
  }

  return patch;
}

/**
 * Submit buttons share the visual props but never navigate. Older nodes stored a
 * `type` dropdown (button/submit/reset); it is dropped in favour of a real
 * submit button.
 */
export function normalizeSubmitButtonProps(raw: Record<string, unknown>): Record<string, unknown> {
  return normalizeButtonProps(raw);
}
