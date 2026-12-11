import { type ReactNode } from 'react';
import { User } from 'lucide-react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import type { TeamMemberProps } from '@/features/editor/types';

type TeamMemberContentProps = Omit<TeamMemberProps, 'name' | 'role' | 'bio'> & {
  name?: SlotComponent;
  role?: SlotComponent;
  bio?: SlotComponent;
};

type TeamMemberComponentProps = TeamMemberContentProps & {
  id: string;
  puck: PuckContext;
};

/**
 * Card chrome shared by the editor and the published page. The width classes
 * make the card one carousel page on mobile, two on tablet and three on
 * desktop; `snap-start` aligns it with the track's snap points.
 */
const CARD_CLASS =
  'flex h-full min-w-0 shrink-0 snap-start flex-col border border-neutral-200 bg-neutral-50 p-5 text-black w-full sm:w-[calc((100%_-_1.5rem)/2)] lg:w-[calc((100%_-_3rem)/3)]';
const IMAGE_CLASS = 'mb-4 aspect-square w-full object-cover';
const IMAGE_PLACEHOLDER_CLASS =
  'mb-4 flex aspect-square w-full items-center justify-center bg-neutral-200 text-neutral-500';
const TEXT_SLOT_CLASS = 'flex min-w-0 flex-col';

function TeamMemberFrame({
  imageUrl,
  alt,
  children,
}: {
  imageUrl?: string;
  alt?: string;
  children: ReactNode;
}) {
  return (
    <article className={CARD_CLASS}>
      {imageUrl ? (
        <img src={imageUrl} alt={alt ?? ''} className={IMAGE_CLASS} />
      ) : (
        <div className={IMAGE_PLACEHOLDER_CLASS} aria-hidden="true">
          <User className="h-10 w-10" />
        </div>
      )}
      {children}
    </article>
  );
}

function TeamMemberPublic({ imageUrl, alt, name, role, bio }: TeamMemberContentProps) {
  const Name = name;
  const Role = role;
  const Bio = bio;

  return (
    <TeamMemberFrame imageUrl={imageUrl} alt={alt}>
      {Name ? <Name className={TEXT_SLOT_CLASS} /> : null}
      {Role ? <Role className={TEXT_SLOT_CLASS} /> : null}
      {Bio ? <Bio className={TEXT_SLOT_CLASS} /> : null}
    </TeamMemberFrame>
  );
}

function TeamMemberEditor({ imageUrl, alt, puck }: TeamMemberComponentProps) {
  return (
    <TeamMemberFrame imageUrl={imageUrl} alt={alt}>
      <PuckSlot puck={puck} zone="name" className={TEXT_SLOT_CLASS} minEmptyHeight={28} />
      <PuckSlot puck={puck} zone="role" className={TEXT_SLOT_CLASS} minEmptyHeight={20} />
      <PuckSlot puck={puck} zone="bio" className={TEXT_SLOT_CLASS} minEmptyHeight={40} />
    </TeamMemberFrame>
  );
}

/**
 * One card of the Team carousel: a square photo plus name, role and bio inline
 * Text blocks. The photo is card data, so it is picked from the inspector while
 * the copy is edited on the canvas. The card is internal to the preset and stays
 * out of both palettes.
 */
export function TeamMember({ puck, ...props }: TeamMemberComponentProps) {
  if (!puck.isEditing) {
    return <TeamMemberPublic {...props} />;
  }
  return <TeamMemberEditor puck={puck} {...props} />;
}
