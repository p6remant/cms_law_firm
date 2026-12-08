import { type CSSProperties, useRef } from 'react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { ColumnBlockProps, ColumnsAlignItems } from '@/features/editor/types';
import { cn } from '@/lib/utils';
import { ColumnBlockToolbar } from '@/editor-kit/blocks/column/ColumnBlockToolbar';

type ColumnBlockContentProps = Omit<ColumnBlockProps, 'items'> & {
  items?: SlotComponent;
};

type ColumnBlockComponentProps = ColumnBlockContentProps & {
  id: string;
  puck: PuckContext;
};

const ITEMS_CLASS: Record<ColumnsAlignItems, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
};

const JUSTIFY_CLASS: Record<ColumnsAlignItems, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  stretch: 'justify-start',
};

const SHADOW_CLASS: Record<NonNullable<ColumnBlockProps['boxShadow']>, string> = {
  none: '',
  sm: 'shadow-sm',
  md: 'shadow-md',
  lg: 'shadow-lg',
  xl: 'shadow-xl',
};

function resolveGap(gap: unknown): number {
  if (typeof gap !== 'number' || !Number.isFinite(gap)) return 0;
  return Math.min(64, Math.max(0, Math.round(gap)));
}

function resolveAlign(value: unknown): ColumnsAlignItems {
  return value === 'start' || value === 'center' || value === 'end' || value === 'stretch'
    ? value
    : 'stretch';
}

function cardStyle(props: ColumnBlockComponentProps): CSSProperties {
  const borderWidth =
    typeof props.borderWidth === 'number' && Number.isFinite(props.borderWidth)
      ? Math.min(8, Math.max(0, Math.round(props.borderWidth)))
      : 0;
  const radius =
    typeof props.borderRadius === 'number' && Number.isFinite(props.borderRadius)
      ? Math.min(32, Math.max(0, Math.round(props.borderRadius)))
      : 0;

  return {
    backgroundColor: props.backgroundColor?.trim() || undefined,
    borderWidth: borderWidth > 0 ? `${String(borderWidth)}px` : undefined,
    borderStyle: borderWidth > 0 ? 'solid' : undefined,
    borderColor: borderWidth > 0 ? props.borderColor?.trim() || 'transparent' : undefined,
    borderRadius: radius > 0 ? `${String(radius)}px` : undefined,
  };
}

function ColumnContent({
  items,
  className,
  style,
}: ColumnBlockContentProps & { className: string; style: CSSProperties }) {
  const Items = items;
  return Items ? <Items className={className} style={style} /> : null;
}

function ColumnBlockPublic(props: ColumnBlockContentProps) {
  const resolvedGap = resolveGap(props.gap);
  const horizontalAlign = resolveAlign(props.horizontalAlign);
  const verticalAlign = resolveAlign(props.verticalAlign);
  const className = cn(
    'flex w-full min-w-0 flex-col',
    ITEMS_CLASS[horizontalAlign],
    JUSTIFY_CLASS[verticalAlign]
  );

  return (
    <div
      className={cn('w-full min-w-0', SHADOW_CLASS[props.boxShadow ?? 'none'])}
      style={cardStyle(props as ColumnBlockComponentProps)}
    >
      <BlockLayout layout={props.layout}>
        <ColumnContent
          {...props}
          className={className}
          style={{ gap: `${String(resolvedGap)}px` }}
        />
      </BlockLayout>
    </div>
  );
}

function ColumnBlockEditor(props: ColumnBlockComponentProps) {
  const { id, puck, layout } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const resolvedGap = resolveGap(props.gap);
  const className = cn(
    'flex w-full min-w-0 flex-col',
    ITEMS_CLASS[resolveAlign(props.horizontalAlign)],
    JUSTIFY_CLASS[resolveAlign(props.verticalAlign)]
  );

  return (
    <>
      <div
        ref={rootRef}
        className={cn('w-full min-w-0', SHADOW_CLASS[props.boxShadow ?? 'none'])}
        style={cardStyle(props)}
      >
        <BlockLayout layout={layout}>
          <PuckSlot
            puck={puck}
            zone="items"
            className={className}
            style={{ gap: `${String(resolvedGap)}px` }}
            minEmptyHeight={40}
          />
        </BlockLayout>
      </div>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Column settings"
        label="Column"
        componentId={id}
        onDuplicate={canDuplicate ? duplicateBlock : undefined}
        onDelete={canDelete ? deleteBlock : undefined}
      >
        <ColumnBlockToolbar
          horizontalAlign={props.horizontalAlign}
          verticalAlign={props.verticalAlign}
          gap={resolvedGap}
          layout={layout}
          onChange={(patch) => {
            updateProps(patch);
          }}
        />
      </FloatingBlockToolbar>
    </>
  );
}

export function ColumnBlock({ puck, ...props }: ColumnBlockComponentProps) {
  if (!puck.isEditing) {
    return <ColumnBlockPublic {...props} />;
  }
  return <ColumnBlockEditor puck={puck} {...props} />;
}
