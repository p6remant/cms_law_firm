import { useRef } from 'react';
import { type PuckContext, type SlotComponent } from '@puckeditor/core';
import { EditorSlotBox } from '@/features/editor/components/EditorSlotBox';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { SectionBlockToolbar } from '@/features/editor/components/blocks/SectionBlockToolbar';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type {
  SectionBackground,
  SectionBlockProps,
  SectionBorderStyle,
  SectionHeightMode,
} from '@/features/editor/types';
import { sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';
import {
  clampSectionBorderRadius,
  clampSectionBorderWidth,
  normalizeSectionBackground,
  normalizeSectionBorderStyle,
  normalizeSectionHeightMode,
  resolveSectionStyle,
  resolveSectionSurfaceClass,
} from '@/features/editor/utils/section-utils';
import { cn } from '@/lib/utils';

/**
 * Puck replaces slot arrays with stable slot components at render time, so the
 * block consumes `items` as a component rather than as the stored array.
 */
type SectionBlockContentProps = Omit<SectionBlockProps, 'items'> & {
  items?: SlotComponent;
};

type SectionBlockComponentProps = SectionBlockContentProps & {
  id: string;
  puck: PuckContext;
};

type ResolvedSectionProps = {
  anchorId: string;
  background: SectionBackground;
  backgroundColor: string;
  borderWidth: number;
  borderStyle: SectionBorderStyle;
  borderColor: string;
  borderRadius: number;
  borderRadiusFull: boolean;
  heightMode: SectionHeightMode;
  position: NonNullable<SectionBlockProps['position']>;
  insetTop?: number;
  insetRight?: number;
  insetBottom?: number;
  insetLeft?: number;
  zIndex?: number;
  overflow: 'visible' | 'hidden';
  boxShadow: NonNullable<SectionBlockProps['boxShadow']>;
  widthMode: NonNullable<SectionBlockProps['widthMode']>;
};

/**
 * Normalizes stored props on read so pages saved before these properties existed
 * still render with the documented defaults.
 */
function resolveSectionProps(props: Partial<SectionBlockProps>): ResolvedSectionProps {
  return {
    anchorId: props.anchorId ?? '',
    background: normalizeSectionBackground(props.background),
    backgroundColor: props.backgroundColor ?? '',
    borderWidth: clampSectionBorderWidth(props.borderWidth),
    borderStyle: normalizeSectionBorderStyle(props.borderStyle),
    borderColor: props.borderColor ?? '',
    borderRadius: clampSectionBorderRadius(props.borderRadius),
    borderRadiusFull: props.borderRadiusFull === true,
    heightMode: normalizeSectionHeightMode(props.heightMode),
    position: props.position ?? 'static',
    insetTop: props.insetTop,
    insetRight: props.insetRight,
    insetBottom: props.insetBottom,
    insetLeft: props.insetLeft,
    zIndex: props.zIndex,
    overflow: props.overflow === 'hidden' ? 'hidden' : 'visible',
    boxShadow: props.boxShadow ?? 'none',
    widthMode: props.widthMode === 'fit' ? 'fit' : 'fill',
  };
}

function SectionBlockPublic({ items, layout, ...props }: SectionBlockContentProps) {
  const resolved = resolveSectionProps(props);
  const resolvedAnchorId = sanitizeAnchorId(resolved.anchorId);
  const Slot = items;

  return (
    <section
      id={resolvedAnchorId || undefined}
      className={cn(
        'relative',
        resolved.widthMode === 'fit' ? 'w-fit' : 'w-full',
        resolveSectionSurfaceClass(resolved.background)
      )}
      style={resolveSectionStyle({ ...resolved, layout })}
    >
      <div className="flex min-h-0 flex-1 flex-col">{Slot ? <Slot /> : null}</div>
    </section>
  );
}

function SectionBlockEditor({
  id,
  puck,
  layout,
  ...props
}: Omit<SectionBlockComponentProps, 'items'>) {
  const rootRef = useRef<HTMLElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const { isSelected, isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);

  const resolved = resolveSectionProps(props);
  const resolvedAnchorId = sanitizeAnchorId(resolved.anchorId);

  return (
    <>
      <section
        ref={rootRef}
        id={resolvedAnchorId || undefined}
        className={cn(
          'relative',
          resolved.widthMode === 'fit' ? 'w-fit' : 'w-full',
          resolveSectionSurfaceClass(resolved.background)
        )}
        style={resolveSectionStyle({ ...resolved, layout })}
      >
        {resolvedAnchorId && isSelected ? (
          <span className="pointer-events-none absolute -top-5 left-0 z-10 rounded bg-neutral-900/90 px-1.5 py-0.5 font-mono text-[10px] font-medium text-white select-none">
            #{resolvedAnchorId}
          </span>
        ) : null}

        <div className="flex min-h-0 flex-1 flex-col">
          <EditorSlotBox puck={puck} zone="items" isEditing={puck.isEditing} />
        </div>
      </section>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Section settings"
        label="Section"
        componentId={id}
        onDuplicate={canDuplicate ? duplicateBlock : undefined}
        onDelete={canDelete ? deleteBlock : undefined}
      >
        <SectionBlockToolbar
          componentId={id}
          anchorId={resolved.anchorId}
          background={resolved.background}
          backgroundColor={resolved.backgroundColor}
          borderWidth={resolved.borderWidth}
          borderStyle={resolved.borderStyle}
          borderColor={resolved.borderColor}
          borderRadius={resolved.borderRadius}
          heightMode={resolved.heightMode}
          layout={layout}
          onChange={(patch) => {
            updateProps(patch);
          }}
        />
      </FloatingBlockToolbar>
    </>
  );
}

/**
 * Section block: a full-width band with an optional anchor id, background,
 * border, radius and a minimum height. Published output is a plain `<section>`;
 * the editor adds the floating toolbar and an anchor chip.
 */
export function SectionBlock({ puck, id, items, ...props }: SectionBlockComponentProps) {
  if (!puck.isEditing) {
    return <SectionBlockPublic {...props} items={items} />;
  }

  return <SectionBlockEditor id={id} puck={puck} {...props} />;
}
