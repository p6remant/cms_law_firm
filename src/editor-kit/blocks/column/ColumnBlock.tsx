import { type CSSProperties, useRef } from 'react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { BackgroundLayers } from '@/features/editor/components/BackgroundLayers';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { useBlockClickSelection } from '@/features/editor/hooks/useBlockClickSelection';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { ColumnBlockProps, ColumnsAlignItems } from '@/features/editor/types';
import { cn } from '@/lib/utils';
import { ColumnBoxControls } from '@/editor-kit/blocks/column/ColumnBoxControls';
import {
  EDITOR_CELL_CONTROLS_STRIP_PX,
  EDITOR_CELL_MIN_PX,
} from '@/editor-kit/blocks/column/box-defaults';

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
  between: 'items-stretch',
};

const JUSTIFY_CLASS: Record<ColumnsAlignItems, string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  stretch: 'justify-start',
  between: 'justify-between',
};

/** Positioned so the content paints above the background layers. */
const CELL_FRAME_CLASS = 'cms-cell-frame relative';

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
  return value === 'start' ||
    value === 'center' ||
    value === 'end' ||
    value === 'stretch' ||
    value === 'between'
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
    'cms-cell-content flex w-full min-w-0 flex-col',
    ITEMS_CLASS[horizontalAlign],
    JUSTIFY_CLASS[verticalAlign]
  );

  return (
    <div
      className={cn('relative h-full w-full min-w-0', SHADOW_CLASS[props.boxShadow ?? 'none'])}
      style={cardStyle(props as ColumnBlockComponentProps)}
    >
      <BackgroundLayers {...props} />
      <BlockLayout layout={props.layout} className={CELL_FRAME_CLASS}>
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
  const { isSelected, isToolbarOpen, closeToolbar, openToolbar, selectBlock } =
    useSelectedBlockToolbar(id);
  const activate = () => {
    selectBlock();
    openToolbar();
  };
  // Clicking the cell's surface selects it and opens its toolbar, the same way
  // Section, Button and Logo behave. Nested blocks keep priority because their
  // own click guards stop the press first.
  useBlockClickSelection({ rootRef, onActivate: activate });
  const resolvedGap = resolveGap(props.gap);
  const horizontalAlign = resolveAlign(props.horizontalAlign);
  const verticalAlign = resolveAlign(props.verticalAlign);
  const className = cn(
    // `cms-cell-content` lets the cell own where its blocks sit: fit-width
    // children carry auto margins that would otherwise ignore the alignment.
    'cms-cell-content flex w-full min-w-0 flex-col',
    ITEMS_CLASS[horizontalAlign],
    JUSTIFY_CLASS[verticalAlign]
  );

  return (
    <div
      ref={rootRef}
      className={cn(
        'group/box relative h-full w-full min-w-0',
        SHADOW_CLASS[props.boxShadow ?? 'none']
      )}
      style={cardStyle(props)}
    >
      <BackgroundLayers {...props} />
      <ColumnBoxControls
        id={id}
        anchorRef={rootRef}
        selected={isSelected}
        toolbarOpen={isToolbarOpen}
        onOpenToolbar={activate}
        onCloseToolbar={closeToolbar}
        horizontalAlign={props.horizontalAlign}
        verticalAlign={props.verticalAlign}
        layout={layout}
      />

      <BlockLayout layout={layout} className={CELL_FRAME_CLASS}>
        <PuckSlot
          puck={puck}
          zone="items"
          className={className}
          // The top strip keeps nested blocks below the pinned corner controls
          // instead of underneath them. The minimum height gives the vertical
          // alignment options free space to distribute.
          style={{
            gap: `${String(resolvedGap)}px`,
            paddingTop: `${String(EDITOR_CELL_CONTROLS_STRIP_PX)}px`,
            minHeight: `${String(EDITOR_CELL_MIN_PX)}px`,
          }}
          minEmptyHeight={48}
        />
      </BlockLayout>
    </div>
  );
}

/**
 * Box: one cell inside a Column collection. The block is a flex item so its
 * layout width (equal share, percentage, or fit) decides how much of the row it
 * takes. While editing it shows a pinned drag handle in the top-left corner and
 * an action menu in the top-right; content stays underneath both.
 */
export function ColumnBlock({ puck, ...props }: ColumnBlockComponentProps) {
  if (!puck.isEditing) {
    return <ColumnBlockPublic {...props} />;
  }
  return <ColumnBlockEditor puck={puck} {...props} />;
}
