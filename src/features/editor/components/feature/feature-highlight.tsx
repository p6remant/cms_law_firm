import { type ReactNode } from 'react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { FeatureIcon } from '@/features/editor/components/feature/feature-icon';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import type { FeatureHighlightProps } from '@/features/editor/types';

/** Row chrome shared by the editor and the published page. */
const ROW_CLASS = 'flex items-start gap-4';
const ICON_FRAME_CLASS =
  'inline-flex h-10 w-10 shrink-0 items-center justify-center border border-neutral-200 bg-neutral-100 text-black';
const ROW_TEXT_CLASS = 'min-w-0 flex-1';

type FeatureHighlightContentProps = Omit<FeatureHighlightProps, 'items'> & {
  items?: SlotComponent;
};

type FeatureHighlightComponentProps = FeatureHighlightContentProps & {
  id: string;
  puck: PuckContext;
};

function FeatureHighlightFrame({
  icon,
  children,
}: {
  icon: FeatureHighlightProps['icon'];
  children: ReactNode;
}) {
  return (
    <div className={ROW_CLASS}>
      <div className={ICON_FRAME_CLASS}>
        <FeatureIcon icon={icon} className="h-5 w-5 shrink-0 text-black" />
      </div>
      <div className={ROW_TEXT_CLASS}>{children}</div>
    </div>
  );
}

function FeatureHighlightPublic({ icon, items }: FeatureHighlightContentProps) {
  const Items = items;
  return <FeatureHighlightFrame icon={icon}>{Items ? <Items /> : null}</FeatureHighlightFrame>;
}

function FeatureHighlightEditor({ puck, icon }: FeatureHighlightComponentProps) {
  return (
    <FeatureHighlightFrame icon={icon}>
      <PuckSlot puck={puck} zone="items" minEmptyHeight={40} />
    </FeatureHighlightFrame>
  );
}

/**
 * One row of the Features Split list: a framed icon plus two inline Text blocks.
 * The icon is row data; the title and description are edited directly on the
 * canvas. The row is internal to the preset and stays out of both palettes.
 */
export function FeatureHighlight({ puck, ...props }: FeatureHighlightComponentProps) {
  if (!puck.isEditing) {
    return <FeatureHighlightPublic {...props} />;
  }
  return <FeatureHighlightEditor puck={puck} {...props} />;
}
