import { useCallback, useRef } from 'react';
import type { PuckContext } from '@puckeditor/core';
import { FormBlockContext } from '@/features/editor/components/form-block-context';
import { PuckSlot } from '@/features/editor/components/PuckSlot';

type FormBlockViewProps = {
  items?: unknown;
  puck: PuckContext;
};

/**
 * Real `<form>` wrapper for the form primitive blocks. The Submit button inside
 * it registers its action here, so button clicks, Enter-to-submit, and
 * assistive-tech submission all share one path.
 */
export function FormBlockView({ puck }: FormBlockViewProps) {
  const formRef = useRef<HTMLFormElement>(null);
  const submitHandlersRef = useRef<Set<() => void> | null>(null);
  if (submitHandlersRef.current == null) {
    submitHandlersRef.current = new Set();
  }

  const registerSubmitHandler = useCallback((handler: () => void) => {
    submitHandlersRef.current?.add(handler);
    return () => {
      submitHandlersRef.current?.delete(handler);
    };
  }, []);

  return (
    <FormBlockContext.Provider value={{ formRef, registerSubmitHandler }}>
      <form
        ref={formRef}
        aria-label="Form"
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          // Implicit submission (Enter) runs the first registered Submit
          // button; direct clicks run their own button's action instead.
          const [firstHandler] = Array.from(submitHandlersRef.current ?? []);
          firstHandler?.();
        }}
      >
        <PuckSlot puck={puck} zone="items" />
      </form>
    </FormBlockContext.Provider>
  );
}
