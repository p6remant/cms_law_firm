import type { CSSProperties } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  ChevronRight,
  Download,
  ExternalLink,
  Mail,
  Phone,
  Play,
  Shield,
  Star,
  User,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type {
  ButtonAction,
  ButtonColor,
  ButtonIconName,
  ButtonIconPosition,
  ButtonRadius,
  ButtonSize,
  ButtonStyleProps,
  ButtonVariant,
  TextAlign,
} from '../types';
import { resolveTypographyStyle } from '../utils/style-utils.ts';

export const BUTTON_ICONS: Record<ButtonIconName, LucideIcon> = {
  'arrow-right': ArrowRight,
  'arrow-left': ArrowLeft,
  'arrow-up-right': ArrowUpRight,
  'chevron-right': ChevronRight,
  'external-link': ExternalLink,
  check: Check,
  download: Download,
  mail: Mail,
  phone: Phone,
  calendar: Calendar,
  play: Play,
  star: Star,
  shield: Shield,
  user: User,
};

export const BUTTON_ICON_OPTIONS: { label: string; value: ButtonIconName | '' }[] = [
  { label: 'None', value: '' },
  { label: 'Arrow Right', value: 'arrow-right' },
  { label: 'Arrow Left', value: 'arrow-left' },
  { label: 'Arrow Up Right', value: 'arrow-up-right' },
  { label: 'Chevron Right', value: 'chevron-right' },
  { label: 'External Link', value: 'external-link' },
  { label: 'Check', value: 'check' },
  { label: 'Download', value: 'download' },
  { label: 'Mail', value: 'mail' },
  { label: 'Phone', value: 'phone' },
  { label: 'Calendar', value: 'calendar' },
  { label: 'Play', value: 'play' },
  { label: 'Star', value: 'star' },
  { label: 'Shield', value: 'shield' },
  { label: 'User', value: 'user' },
];

export const BUTTON_ICON_POSITION_OPTIONS: { label: string; value: ButtonIconPosition }[] = [
  { label: 'Start', value: 'start' },
  { label: 'End', value: 'end' },
];

export const BUTTON_VARIANT_OPTIONS: { label: string; value: ButtonVariant }[] = [
  { label: 'Solid', value: 'solid' },
  { label: 'Outline', value: 'outline' },
  { label: 'Link', value: 'link' },
  { label: 'Ghost', value: 'ghost' },
];

export const BUTTON_COLOR_OPTIONS: { label: string; value: ButtonColor }[] = [
  { label: 'Primary', value: 'primary' },
  { label: 'Secondary', value: 'secondary' },
  { label: 'Danger', value: 'danger' },
  { label: 'Warning', value: 'warning' },
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
];

export const BUTTON_SIZE_OPTIONS: { label: string; value: ButtonSize }[] = [
  { label: 'Small', value: 'sm' },
  { label: 'Medium', value: 'md' },
  { label: 'Large', value: 'lg' },
];

export const BUTTON_RADIUS_OPTIONS: { label: string; value: ButtonRadius }[] = [
  { label: 'None', value: 'none' },
  { label: 'Small', value: 'sm' },
  { label: 'Medium', value: 'md' },
  { label: 'Large', value: 'lg' },
  { label: 'Pill', value: 'pill' },
];

export const BUTTON_ACTION_OPTIONS: { label: string; value: ButtonAction }[] = [
  { label: 'Link', value: 'link' },
  { label: 'Anchor', value: 'anchor' },
  { label: 'None', value: 'none' },
];

type ButtonColorTokens = {
  fill: string;
  hover: string;
  foreground: string;
  /** Tinted background used by outline and ghost hover states. */
  soft: string;
  /** Border and text colour used by outline, link, and ghost variants. */
  line: string;
};

/**
 * Colour tokens for both button blocks. Primary and secondary read the future
 * global style variables with sane fallbacks, so a theme only has to set the
 * CSS variables to restyle every primary/secondary button.
 */
export const BUTTON_COLOR_TOKENS: Record<ButtonColor, ButtonColorTokens> = {
  primary: {
    fill: 'var(--cms-button-primary, #0f172a)',
    hover: 'var(--cms-button-primary-hover, #1e293b)',
    foreground: 'var(--cms-button-primary-foreground, #ffffff)',
    soft: 'var(--cms-button-primary-soft, rgba(15, 23, 42, 0.08))',
    line: 'var(--cms-button-primary, #0f172a)',
  },
  secondary: {
    fill: 'var(--cms-button-secondary, #e2e8f0)',
    hover: 'var(--cms-button-secondary-hover, #cbd5e1)',
    foreground: 'var(--cms-button-secondary-foreground, #0f172a)',
    soft: 'var(--cms-button-secondary-soft, rgba(148, 163, 184, 0.18))',
    line: 'var(--cms-button-secondary-line, #475569)',
  },
  danger: {
    fill: '#dc2626',
    hover: '#b91c1c',
    foreground: '#ffffff',
    soft: 'rgba(220, 38, 38, 0.1)',
    line: '#dc2626',
  },
  warning: {
    fill: '#f59e0b',
    hover: '#d97706',
    foreground: '#1f2937',
    soft: 'rgba(245, 158, 11, 0.16)',
    line: '#b45309',
  },
  light: {
    fill: '#ffffff',
    hover: '#f1f5f9',
    foreground: '#0f172a',
    soft: 'rgba(15, 23, 42, 0.08)',
    line: '#64748b',
  },
  dark: {
    fill: '#111827',
    hover: '#020617',
    foreground: '#ffffff',
    soft: 'rgba(17, 24, 39, 0.1)',
    line: '#111827',
  },
};

/**
 * Inline custom properties consumed by the variant classes. Kept as CSS
 * variables so the four variants share one hover/fill implementation.
 */
export type ButtonColorStyle = CSSProperties & {
  '--btn-color': string;
  '--btn-hover': string;
  '--btn-fg': string;
  '--btn-soft': string;
  '--btn-line': string;
};

export function resolveButtonColorStyle(color: ButtonColor = 'primary'): ButtonColorStyle {
  const tokens = BUTTON_COLOR_TOKENS[color];
  return {
    '--btn-color': tokens.fill,
    '--btn-hover': tokens.hover,
    '--btn-fg': tokens.foreground,
    '--btn-soft': tokens.soft,
    '--btn-line': tokens.line,
  };
}

/**
 * The button's inline style: variant tokens first, then the Style panel's
 * typography and colour overrides. `color` is a semantic token here, so the text
 * override must be read from `textColor` only — passing `color` through would
 * paint the label with the literal string "primary".
 */
export function resolveButtonStyle(props: ButtonStyleProps): CSSProperties {
  const typography = resolveTypographyStyle({
    fontSizePx: props.fontSizePx,
    fontWeight: props.fontWeight,
    letterSpacingPx: props.letterSpacingPx,
    textColor: props.textColor,
  });
  const background = typeof props.backgroundColor === 'string' ? props.backgroundColor.trim() : '';

  return {
    ...resolveButtonColorStyle(props.color),
    ...typography,
    ...(background ? { backgroundColor: background } : {}),
  };
}

export const BUTTON_BASE_CLASS =
  'inline-flex max-w-full cursor-pointer items-center justify-center gap-2 font-semibold transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60';

export const BUTTON_VARIANT_CLASSES: Record<ButtonVariant, string> = {
  solid:
    'border border-transparent bg-[var(--btn-color)] text-[var(--btn-fg)] hover:bg-[var(--btn-hover)]',
  outline:
    'border border-[var(--btn-line)] bg-transparent text-[var(--btn-line)] hover:bg-[var(--btn-soft)]',
  link: 'border border-transparent bg-transparent text-[var(--btn-line)] underline-offset-4 hover:underline',
  ghost:
    'border border-transparent bg-transparent text-[var(--btn-line)] hover:bg-[var(--btn-soft)]',
};

export const BUTTON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-9 px-3 text-xs',
  md: 'min-h-11 px-4 text-sm',
  lg: 'min-h-12 px-6 text-base',
};

export const BUTTON_RADIUS_CLASSES: Record<ButtonRadius, string> = {
  none: 'rounded-none',
  sm: 'rounded-sm',
  md: 'rounded-md',
  lg: 'rounded-lg',
  pill: 'rounded-full',
};

export const BUTTON_ICON_SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-5 w-5',
};

const BUTTON_ALIGN_CLASSES: Record<TextAlign, string> = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end',
};

export function getButtonAlignClass(align: TextAlign = 'left'): string {
  return BUTTON_ALIGN_CLASSES[align];
}

export function resolveButtonClasses(props: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  borderRadius?: ButtonRadius;
}): string {
  return cn(
    BUTTON_BASE_CLASS,
    BUTTON_VARIANT_CLASSES[props.variant ?? 'solid'],
    BUTTON_SIZE_CLASSES[props.size ?? 'md'],
    BUTTON_RADIUS_CLASSES[props.borderRadius ?? 'md']
  );
}

export function resolveButtonIconClass(size: ButtonSize = 'md'): string {
  return BUTTON_ICON_SIZE_CLASSES[size];
}
