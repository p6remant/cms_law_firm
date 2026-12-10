import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
  useCallback,
  useRef,
} from 'react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { FormBlockContext } from '@/features/editor/components/form-block-context';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { SectionBlockToolbar } from '@/features/editor/components/blocks/SectionBlockToolbar';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { FormBlockProps, LayoutFieldProps } from '@/features/editor/types';
import { resolveFormGap } from '@/features/editor/utils/form-style-utils';
import {
  normalizeSectionBackground,
  resolveSectionStyle,
  resolveSectionSurfaceClass,
} from '@/features/editor/utils/section-utils';
import { cn } from '@/lib/utils';

type FormBlockSurfaceProps = Omit<FormBlockProps, 'items' | 'layout'> & {
  items?: SlotComponent;
  layout?: LayoutFieldProps;
};

type FormBlockViewProps = FormBlockSurfaceProps & {
  id?: string;
  puck: PuckContext;
};

type FormBlockEditorProps = FormBlockSurfaceProps & {
  id: string;
  puck: PuckContext;
};

function useFormOwner() {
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

  const handleSubmit = useCallback((event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    // Implicit submission (Enter) runs the first registered Submit button;
    // direct clicks run their own button's action instead.
    const [firstHandler] = Array.from(submitHandlersRef.current ?? []);
    firstHandler?.();
  }, []);

  return { formRef, registerSubmitHandler, handleSubmit };
}

function resolveFormSurface(props: FormBlockSurfaceProps) {
  const style = resolveSectionStyle({ ...props, layout: props.layout });
  const surfaceClass = resolveSectionSurfaceClass(props.background);

  return {
    style,
    className: cn('cms-form-shell', surfaceClass),
    fieldGap: resolveFormGap(props.gap),
  };
}

function FormSurface({
  formRef,
  onSubmit,
  style,
  className,
  children,
}: {
  formRef: RefObject<HTMLFormElement | null>;
  onSubmit: (event: SyntheticEvent<HTMLFormElement>) => void;
  style: CSSProperties;
  className: string;
  children: ReactNode;
}) {
  return (
    <form ref={formRef} aria-label="Form" className={className} style={style} onSubmit={onSubmit}>
      {children}
    </form>
  );
}

function FormBlockPublic({ items, ...props }: FormBlockSurfaceProps) {
  const { formRef, registerSubmitHandler, handleSubmit } = useFormOwner();
  const surface = resolveFormSurface(props);
  const Items = items;

  return (
    <FormBlockContext.Provider value={{ formRef, registerSubmitHandler }}>
      <FormSurface
        formRef={formRef}
        onSubmit={handleSubmit}
        style={surface.style}
        className={surface.className}
      >
        {Items ? (
          <Items className="cms-form-fields" style={{ gap: `${String(surface.fieldGap)}px` }} />
        ) : null}
      </FormSurface>
    </FormBlockContext.Provider>
  );
}

function FormBlockEditor({ id, items, puck, ...props }: FormBlockEditorProps) {
  const { formRef, registerSubmitHandler, handleSubmit } = useFormOwner();
  const updateProps = useBlockPropsUpdater(id);
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const surface = resolveFormSurface(props);
  const Items = items;

  return (
    <FormBlockContext.Provider value={{ formRef, registerSubmitHandler }}>
      <FormSurface
        formRef={formRef}
        onSubmit={handleSubmit}
        style={surface.style}
        className={surface.className}
      >
        {puck.isEditing ? (
          <PuckSlot
            puck={puck}
            zone="items"
            className="cms-form-fields"
            style={{ gap: `${String(surface.fieldGap)}px` }}
          />
        ) : Items ? (
          <Items className="cms-form-fields" style={{ gap: `${String(surface.fieldGap)}px` }} />
        ) : null}
      </FormSurface>

      <FloatingBlockToolbar
        anchorRef={formRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Form settings"
        label="Form"
        componentId={id}
        onDuplicate={canDuplicate ? duplicateBlock : undefined}
        onDelete={canDelete ? deleteBlock : undefined}
      >
        <SectionBlockToolbar
          componentId={id}
          anchorId=""
          background={normalizeSectionBackground(props.background)}
          backgroundColor={props.backgroundColor ?? ''}
          showAnchor={false}
          showContentAlign={false}
          onChange={updateProps}
        />
      </FloatingBlockToolbar>
    </FormBlockContext.Provider>
  );
}

/**
 * Real `<form>` wrapper for the form primitive blocks. The wrapper owns the
 * Section-like surface styling (minus the anchor) and the submit-handler
 * context shared by every Submit button inside it.
 *
 * Edit mode uses Puck's stable dropzone element; published output renders the
 * slot component so the form fields are part of the live page.
 */
export function FormBlockView({ id, puck, ...props }: FormBlockViewProps) {
  if (!puck.isEditing) {
    return <FormBlockPublic {...props} />;
  }

  return <FormBlockEditor id={id ?? ''} puck={puck} {...props} />;
}
