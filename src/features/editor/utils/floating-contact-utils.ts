import type { CSSProperties } from 'react';
import type {
  FloatingContactItem,
  FloatingContactPlatform,
  FloatingContactProps,
  LayoutFieldProps,
  SectionPosition,
  SectionWidthMode,
} from '@/features/editor/types';
import { CONTENT_STACK } from '@/features/editor/utils/stacking';

const PLATFORMS = new Set<FloatingContactPlatform>(['whatsapp', 'messenger', 'viber']);

export const FLOATING_CONTACT_PLATFORM_OPTIONS: {
  label: string;
  value: FloatingContactPlatform;
}[] = [
  { label: 'WhatsApp', value: 'whatsapp' },
  { label: 'Messenger', value: 'messenger' },
  { label: 'Viber', value: 'viber' },
];

export const FLOATING_CONTACT_BRAND: Record<
  FloatingContactPlatform,
  { background: string; label: string }
> = {
  whatsapp: { background: '#25D366', label: 'WhatsApp' },
  messenger: { background: '#0084FF', label: 'Messenger' },
  viber: { background: '#7360F2', label: 'Viber' },
};

/** Digits only, preserving a leading + when present (same rules as tel: helpers). */
export function normalizePhoneDigits(phone?: string | null): string | null {
  if (!phone) return null;
  const trimmed = phone.trim();
  if (!trimmed) return null;
  const hasPlus = trimmed.startsWith('+');
  const stripped = (hasPlus ? trimmed.slice(1) : trimmed).replace(/[\s\-().]/g, '');
  const digits = stripped.replace(/\D/g, '');
  if (!digits) return null;
  return `${hasPlus ? '+' : ''}${digits}`;
}

function trimHref(href?: string | null): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Builds the deep link for a floating contact item. Explicit `href` wins;
 * otherwise WhatsApp / Viber are derived from `phone`. Messenger requires href.
 */
export function resolveFloatingContactHref(item: {
  platform?: unknown;
  phone?: string | null;
  href?: string | null;
}): string | null {
  const platform = normalizeFloatingContactPlatform(item.platform);
  if (!platform) return null;

  const override = trimHref(item.href);
  if (override) return override;

  if (platform === 'messenger') return null;

  const digits = normalizePhoneDigits(item.phone);
  if (!digits) return null;

  const bare = digits.startsWith('+') ? digits.slice(1) : digits;
  if (platform === 'whatsapp') {
    return `https://wa.me/${bare}`;
  }
  return `viber://chat?number=${encodeURIComponent(digits)}`;
}

export function normalizeFloatingContactPlatform(value: unknown): FloatingContactPlatform | null {
  return typeof value === 'string' && PLATFORMS.has(value as FloatingContactPlatform)
    ? (value as FloatingContactPlatform)
    : null;
}

export function normalizeFloatingContactItem(value: unknown): FloatingContactItem | null {
  if (!value || typeof value !== 'object') return null;
  const raw = value as Record<string, unknown>;
  const platform = normalizeFloatingContactPlatform(raw.platform);
  if (!platform) return null;
  const id =
    typeof raw.id === 'string' && raw.id.trim().length > 0 ? raw.id.trim() : `floating-${platform}`;
  return {
    id,
    platform,
    phone: typeof raw.phone === 'string' ? raw.phone : '',
    href: typeof raw.href === 'string' ? raw.href : '',
    label: typeof raw.label === 'string' ? raw.label : FLOATING_CONTACT_BRAND[platform].label,
    hiddenOnSite: raw.hiddenOnSite === true,
  };
}

export type ResolvedFloatingContactItem = FloatingContactItem & {
  resolvedHref: string;
};

export type ResolvedFloatingContactProps = {
  items: FloatingContactItem[];
  visibleItems: ResolvedFloatingContactItem[];
  position: SectionPosition;
  insetTop?: number;
  insetRight?: number;
  insetBottom?: number;
  insetLeft?: number;
  zIndex: number;
  widthMode: SectionWidthMode;
  hiddenOnSite: boolean;
  anchorId: string;
  layout?: Partial<LayoutFieldProps>;
};

function optionalInset(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : undefined;
}

export function resolveFloatingContactProps(
  props: Partial<FloatingContactProps>
): ResolvedFloatingContactProps {
  const items = Array.isArray(props.items)
    ? props.items
        .map(normalizeFloatingContactItem)
        .filter((item): item is FloatingContactItem => item !== null)
    : [];

  const visibleItems: ResolvedFloatingContactItem[] = [];
  for (const item of items) {
    if (item.hiddenOnSite) continue;
    const resolvedHref = resolveFloatingContactHref(item);
    if (!resolvedHref) continue;
    visibleItems.push({ ...item, resolvedHref });
  }

  const position =
    props.position === 'relative' ||
    props.position === 'absolute' ||
    props.position === 'fixed' ||
    props.position === 'sticky'
      ? props.position
      : 'fixed';

  return {
    items,
    visibleItems,
    position,
    insetTop: optionalInset(props.insetTop),
    insetRight: optionalInset(props.insetRight),
    insetBottom: optionalInset(props.insetBottom),
    insetLeft: optionalInset(props.insetLeft),
    zIndex:
      typeof props.zIndex === 'number' && Number.isFinite(props.zIndex)
        ? Math.round(props.zIndex)
        : CONTENT_STACK.floatingContact,
    widthMode: props.widthMode === 'fill' ? 'fill' : 'fit',
    hiddenOnSite: props.hiddenOnSite === true,
    anchorId: typeof props.anchorId === 'string' ? props.anchorId.trim() : '',
    layout: props.layout,
  };
}

export function isExternalFloatingHref(href: string): boolean {
  return /^https?:\/\//i.test(href.trim());
}

export function isViberFloatingHref(href: string): boolean {
  return /^viber:\/\//i.test(href.trim());
}

function insetCssVar(value: number | undefined, fallback: string): string {
  return typeof value === 'number' ? `${String(value)}px` : fallback;
}

/**
 * Viewport docking styles + CSS variables for `.cms-floating-contact-root`.
 * Used when the block itself must pin to the screen (preview/site portal and
 * as a backup beside the BlockWidthWrapper hoist).
 */
export function resolveFloatingContactPlacementStyle(
  resolved: Pick<
    ResolvedFloatingContactProps,
    'position' | 'insetTop' | 'insetRight' | 'insetBottom' | 'insetLeft' | 'zIndex'
  >
): CSSProperties {
  if (resolved.position !== 'fixed') {
    return {};
  }

  return {
    position: 'fixed',
    top: resolved.insetTop !== undefined ? `${String(resolved.insetTop)}px` : 'auto',
    right: resolved.insetRight !== undefined ? `${String(resolved.insetRight)}px` : 'auto',
    bottom: resolved.insetBottom !== undefined ? `${String(resolved.insetBottom)}px` : 'auto',
    left: resolved.insetLeft !== undefined ? `${String(resolved.insetLeft)}px` : 'auto',
    zIndex: resolved.zIndex,
    margin: 0,
    width: 'fit-content',
    // CSS variables consumed by `.cms-floating-contact-root` / data attribute.
    ['--cms-fc-top' as string]: insetCssVar(resolved.insetTop, 'auto'),
    ['--cms-fc-right' as string]: insetCssVar(resolved.insetRight, '1.5rem'),
    ['--cms-fc-bottom' as string]: insetCssVar(resolved.insetBottom, '1.5rem'),
    ['--cms-fc-left' as string]: insetCssVar(resolved.insetLeft, 'auto'),
    ['--cms-fc-z' as string]: String(resolved.zIndex),
  };
}
