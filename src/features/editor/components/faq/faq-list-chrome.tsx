import { type CSSProperties, type ReactNode, type RefObject } from 'react';
import { cn } from '@/lib/utils';

const LIST_CLASS = 'border-t border-(--faq-line,#e5e5e5)';
const SEPARATED_CLASS = 'mt-10';

type FaqListChromeProps = {
  separated?: boolean;
  dividerColor?: string;
  iconColor?: string;
  children: ReactNode;
  rootRef?: RefObject<HTMLDivElement | null>;
};

/**
 * Visual frame of the list, shared by the editor and the published page, so the
 * separator and the centered preset's top gap never drift apart. Colours reach
 * the rows through CSS variables.
 */
export function FaqListChrome({
  separated,
  dividerColor,
  iconColor,
  children,
  rootRef,
}: FaqListChromeProps) {
  const style = {
    ...(dividerColor?.trim() ? { '--faq-line': dividerColor.trim() } : {}),
    ...(iconColor?.trim() ? { '--faq-icon': iconColor.trim() } : {}),
  } as CSSProperties;

  return (
    <div
      ref={rootRef}
      className={cn(LIST_CLASS, separated === true && SEPARATED_CLASS)}
      style={style}
      data-faq-list="true"
    >
      {children}
    </div>
  );
}
