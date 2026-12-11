import { type ReactNode } from 'react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { FeatureIcon } from '@/features/editor/components/feature/feature-icon';
import {
  type FeatureHighlightVariant,
  useFeatureHighlightVariant,
} from '@/features/editor/components/feature/feature-highlight-context';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import type { FeatureHighlightProps } from '@/features/editor/types';
import { cn } from '@/lib/utils';

/** Framed row chrome: the 40px icon tile used by Features Split. */
const FRAMED_ROW_CLASS = 'flex items-start gap-4';
const FRAMED_ICON_CLASS =
  'inline-flex h-10 w-10 shrink-0 items-center justify-center border border-neutral-200 bg-neutral-100 text-black';
/** Inline row chrome: a bare icon beside one line of copy, used by CTA Split. */
const INLINE_ROW_CLASS = 'flex items-start gap-3';
const INLINE_ICON_CLASS = 'mt-0.5 h-4 w-4 shrink-0 text-black';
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
  variant,
  children,
}: {
  icon: FeatureHighlightProps['icon'];
  variant: FeatureHighlightVariant;
  children: ReactNode;
}) {
  const inline = variant === 'inline';

  return (
    <div className={inline ? INLINE_ROW_CLASS : FRAMED_ROW_CLASS}>
      {inline ? (
        <FeatureIcon icon={icon} className={INLINE_ICON_CLASS} />
      ) : (
        <div className={FRAMED_ICON_CLASS}>
          <FeatureIcon icon={icon} className="h-5 w-5 shrink-0 text-black" />
        </div>
      )}
      <div className={cn(ROW_TEXT_CLASS, inline && 'text-sm leading-relaxed')}>{children}</div>
    </div>
  );
}

function FeatureHighlightPublic({ icon, items }: FeatureHighlightContentProps) {
  const variant = useFeatureHighlightVariant();
  const Items = items;
  return (
    <FeatureHighlightFrame icon={icon} variant={variant}>
      {Items ? <Items /> : null}
    </FeatureHighlightFrame>
  );
}

function FeatureHighlightEditor({ puck, icon }: FeatureHighlightComponentProps) {
  const variant = useFeatureHighlightVariant();
  return (
    <FeatureHighlightFrame icon={icon} variant={variant}>
      <PuckSlot puck={puck} zone="items" minEmptyHeight={40} />
    </FeatureHighlightFrame>
  );
}

/**
 * One row of a highlight list: an icon plus inline Text copy. The icon is row
 * data and the row style comes from the surrounding list; the copy is edited
 * directly on the canvas. The row is internal to its preset and stays out of
 * both palettes.
 */
export function FeatureHighlight({ puck, ...props }: FeatureHighlightComponentProps) {
  if (!puck.isEditing) {
    return <FeatureHighlightPublic {...props} />;
  }
  return <FeatureHighlightEditor puck={puck} {...props} />;
}
