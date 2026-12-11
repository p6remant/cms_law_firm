import { type RefObject, useEffect, useRef, useState } from 'react';
import {
  FAQ_NO_OPEN_ITEM,
  type FaqAccordionContextValue,
} from '@/features/editor/components/faq/faq-accordion-context';

/**
 * Shared single-open state for the FAQ lists. The first row opens once the list
 * has mounted, so the default expansion does not depend on the preset knowing
 * generated ids. The published page reaches the same state after hydration.
 */
export function useFaqAccordionState(): {
  rootRef: RefObject<HTMLDivElement | null>;
  value: FaqAccordionContextValue;
} {
  const rootRef = useRef<HTMLDivElement>(null);
  const [openId, setOpenId] = useState<string>(FAQ_NO_OPEN_ITEM);

  useEffect(() => {
    const first = rootRef.current?.querySelector<HTMLElement>('[data-faq-item]');
    const firstId = first?.getAttribute('data-faq-item');
    if (firstId) {
      setOpenId(firstId);
    }
  }, []);

  return { rootRef, value: { openId, setOpenId } };
}
