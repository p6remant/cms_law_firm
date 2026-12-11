import { type ReactNode } from 'react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { FeatureIcon } from '@/features/editor/components/feature/feature-icon';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import type { FeatureCardProps } from '@/features/editor/types';

/** Card chrome shared by the editor and the published page. */
const CARD_CLASS =
  'flex h-full min-w-0 flex-col border border-neutral-200 bg-neutral-50 p-6 text-black sm:p-8';
const ICON_FRAME_CLASS =
  'mb-5 inline-flex h-10 w-10 shrink-0 items-center justify-center border border-neutral-200 bg-neutral-100 text-black';
const CARD_TEXT_CLASS = 'flex min-w-0 flex-col';

type FeatureCardContentProps = Omit<FeatureCardProps, 'items'> & {
  items?: SlotComponent;
};

type FeatureCardComponentProps = FeatureCardContentProps & {
  id: string;
  puck: PuckContext;
};

function FeatureCardFrame({
  icon,
  children,
}: {
  icon: FeatureCardProps['icon'];
  children: ReactNode;
}) {
  return (
    <article className={CARD_CLASS}>
      <div className={ICON_FRAME_CLASS}>
        <FeatureIcon icon={icon} className="h-5 w-5 shrink-0 text-black" />
      </div>
      {children}
    </article>
  );
}

function FeatureCardPublic({ icon, items }: FeatureCardContentProps) {
  const Items = items;
  return (
    <FeatureCardFrame icon={icon}>
      {Items ? <Items className={CARD_TEXT_CLASS} /> : null}
    </FeatureCardFrame>
  );
}

function FeatureCardEditor({ puck, icon }: FeatureCardComponentProps) {
  return (
    <FeatureCardFrame icon={icon}>
      <PuckSlot puck={puck} zone="items" className={CARD_TEXT_CLASS} minEmptyHeight={40} />
    </FeatureCardFrame>
  );
}

/**
 * One card of the Features Grid: a framed icon plus two inline Text blocks. The
 * icon is card data; the title and description are edited directly on the
 * canvas. The card is internal to the preset and stays out of both palettes.
 */
export function FeatureCard({ puck, ...props }: FeatureCardComponentProps) {
  if (!puck.isEditing) {
    return <FeatureCardPublic {...props} />;
  }
  return <FeatureCardEditor puck={puck} {...props} />;
}
