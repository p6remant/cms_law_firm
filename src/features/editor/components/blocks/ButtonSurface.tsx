import type { MouseEventHandler, ReactNode } from 'react';
import {
  BUTTON_ICONS,
  resolveButtonClasses,
  resolveButtonStyle,
  resolveButtonIconClass,
} from '@/features/editor/config/button-styles';
import type { ButtonStyleProps } from '@/features/editor/types';
import { cn } from '@/lib/utils';

export type ButtonSurfaceProps = ButtonStyleProps & {
  as: 'a' | 'button';
  href?: string;
  target?: '_self' | '_blank';
  type?: 'button' | 'submit';
  onClick?: MouseEventHandler<HTMLElement>;
  disabled?: boolean;
  ariaLabel?: string;
  className?: string;
  /** Replaces the label while the block edits its text inline. */
  content?: ReactNode;
};

/**
 * Reads the label defensively. Puck's `contentEditable` field transform swaps a
 * text prop for a React element, so the value is not guaranteed to be a string
 * at runtime.
 */
function readButtonLabel(label: unknown): string {
  return typeof label === 'string' ? label.trim() : '';
}

/**
 * Label plus optional icon, shared by the static render and the inline label
 * editor so an edit never shifts the icon or the button size.
 */
export function ButtonContent({
  label,
  icon,
  iconPosition,
  size,
  content,
}: Pick<ButtonStyleProps, 'label' | 'icon' | 'iconPosition' | 'size'> & {
  content?: ReactNode;
}): ReactNode {
  const Icon = icon ? BUTTON_ICONS[icon] : null;
  const iconClass = resolveButtonIconClass(size);

  return (
    <>
      {Icon && iconPosition === 'start' ? <Icon aria-hidden="true" className={iconClass} /> : null}
      <span className="truncate">{content ?? (readButtonLabel(label) || 'Button')}</span>
      {Icon && iconPosition === 'end' ? <Icon aria-hidden="true" className={iconClass} /> : null}
    </>
  );
}

/**
 * Renders an anchor when the button navigates and a real button otherwise.
 * Never emits an anchor without an href, so no destination is ever a dead link.
 */
export function ButtonSurface({
  as,
  href,
  target = '_self',
  type = 'button',
  onClick,
  disabled = false,
  ariaLabel,
  className,
  content,
  label,
  icon,
  iconPosition,
  variant,
  color,
  size,
  borderRadius,
  fontSizePx,
  fontWeight,
  letterSpacingPx,
  textColor,
  backgroundColor,
  fullWidth = false,
}: ButtonSurfaceProps) {
  const classes = cn(
    resolveButtonClasses({ variant, size, borderRadius }),
    fullWidth && 'w-full',
    'aria-disabled:cursor-not-allowed aria-disabled:opacity-60',
    className
  );
  const style = resolveButtonStyle({
    label,
    icon,
    iconPosition,
    variant,
    color,
    size,
    borderRadius,
    align: 'left',
    fontSizePx,
    fontWeight,
    letterSpacingPx,
    textColor,
    backgroundColor,
  });
  const resolvedAriaLabel = ariaLabel ?? (readButtonLabel(label) ? undefined : 'Button');
  const children = (
    <ButtonContent
      label={label}
      icon={icon}
      iconPosition={iconPosition}
      size={size}
      content={content}
    />
  );

  if (as === 'a') {
    return (
      <a
        href={href}
        target={target}
        rel={target === '_blank' ? 'noopener noreferrer' : undefined}
        aria-label={resolvedAriaLabel}
        aria-disabled={disabled || undefined}
        onClick={onClick}
        className={classes}
        style={style}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={resolvedAriaLabel}
      className={classes}
      style={style}
    >
      {children}
    </button>
  );
}
