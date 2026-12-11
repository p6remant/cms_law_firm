import { Eye, EyeOff } from 'lucide-react';
import { FLOATING_TOOLBAR_ICON_BUTTON_CLASS } from '@/features/editor/components/FloatingBlockToolbar';
import { cn } from '@/lib/utils';

export type SectionVisibilityToggleProps = {
  /** True when the section is currently dropped from preview and the site. */
  hidden: boolean;
  /** Block name used in the accessible labels, e.g. `Section` or `Team`. */
  label?: string;
  onToggle: () => void;
};

/**
 * Canvas-only visibility switch: the section keeps rendering in the editor, so
 * it can still be edited, but a hidden one is dropped from preview and the
 * published page. Icon-only so it can sit beside duplicate and delete.
 */
export function SectionVisibilityToggle({
  hidden,
  label = 'Section',
  onToggle,
}: SectionVisibilityToggleProps) {
  const noun = label.toLowerCase();

  return (
    <button
      type="button"
      aria-label={hidden ? `Show ${noun} on site` : `Hide ${noun} on site`}
      aria-pressed={hidden}
      title={hidden ? 'Hidden on preview and site' : 'Visible on preview and site'}
      onClick={onToggle}
      className={cn(
        FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
        hidden && 'bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 hover:text-amber-200'
      )}
    >
      {hidden ? (
        <EyeOff aria-hidden="true" className="h-4 w-4" />
      ) : (
        <Eye aria-hidden="true" className="h-4 w-4" />
      )}
    </button>
  );
}
