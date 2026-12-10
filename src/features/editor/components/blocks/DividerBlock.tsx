import { useRef } from 'react';
import { type PuckContext } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { DividerBlockToolbar } from '@/features/editor/components/blocks/DividerBlockToolbar';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { DividerBlockProps, DividerStyle } from '@/features/editor/types';
import {
  clampDividerSpacing,
  clampDividerThickness,
  normalizeDividerStyle,
  resolveDividerStyle,
} from '@/features/editor/utils/divider-utils';

type DividerBlockComponentProps = DividerBlockProps & {
  id: string;
  puck: PuckContext;
};

type ResolvedDividerProps = {
  style: DividerStyle;
  thicknessPx: number;
  color: string;
  spaceAbovePx: number;
  spaceBelowPx: number;
};

function resolveDividerProps(props: Partial<DividerBlockProps>): ResolvedDividerProps {
  return {
    style: normalizeDividerStyle(props.style),
    thicknessPx: clampDividerThickness(props.thicknessPx),
    color: props.color ?? '',
    spaceAbovePx: clampDividerSpacing(props.spaceAbovePx),
    spaceBelowPx: clampDividerSpacing(props.spaceBelowPx),
  };
}

function DividerBlockPublic({ layout, ...props }: DividerBlockProps) {
  const resolved = resolveDividerProps(props);

  return (
    <BlockLayout layout={layout}>
      <hr style={resolveDividerStyle(resolved)} />
    </BlockLayout>
  );
}

function DividerBlockEditor({ id, layout, ...props }: Omit<DividerBlockComponentProps, 'puck'>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);

  const resolved = resolveDividerProps(props);

  return (
    <BlockLayout layout={layout}>
      <div ref={rootRef} className="relative">
        <hr style={resolveDividerStyle(resolved)} />

        {/*
          A 1px rule is almost impossible to hit with a pointer. This invisible
          band widens the click target without adding layout height, so the
          editor and the published page keep identical geometry.
        */}
        <div
          aria-hidden="true"
          data-divider-hit-area="true"
          className="absolute inset-x-0 -top-2 -bottom-2"
        />

        <FloatingBlockToolbar
          anchorRef={rootRef}
          open={isToolbarOpen}
          onClose={closeToolbar}
          ariaLabel="Divider settings"
          label="Divider"
          componentId={id}
          onDuplicate={canDuplicate ? duplicateBlock : undefined}
          onDelete={canDelete ? deleteBlock : undefined}
        >
          <DividerBlockToolbar
            style={resolved.style}
            thicknessPx={resolved.thicknessPx}
            color={resolved.color}
            layout={layout}
            onChange={(patch) => {
              updateProps(patch);
            }}
          />
        </FloatingBlockToolbar>
      </div>
    </BlockLayout>
  );
}

/**
 * Divider block: a single rule whose weight, stroke style and colour are
 * configurable. It resizes horizontally like every other layout block, is never
 * vertically resizable, and an empty colour inherits the surrounding text colour
 * so it stays visible on dark sections.
 */
export function DividerBlock({ puck, id, ...props }: DividerBlockComponentProps) {
  if (!puck.isEditing) {
    return <DividerBlockPublic {...props} />;
  }

  return <DividerBlockEditor id={id} {...props} />;
}
