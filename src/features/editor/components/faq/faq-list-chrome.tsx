import { type ReactNode, type RefObject } from 'react';
import { cn } from '@/lib/utils';

const LIST_CLASS = 'border-t border-neutral-200';
const SEPARATED_CLASS = 'mt-10';

type FaqListChromeProps = {
  separated?: boolean;
  children: ReactNode;
  rootRef?: RefObject<HTMLDivElement | null>;
};

/**
 * Visual frame of the list, shared by the editor and the published page, so the
 * separator and the centered preset's top gap never drift apart.
 */
export function FaqListChrome({ separated, children, rootRef }: FaqListChromeProps) {
  return (
    <div
      ref={rootRef}
      className={cn(LIST_CLASS, separated === true && SEPARATED_CLASS)}
      data-faq-list="true"
    >
      {children}
    </div>
  );
}
