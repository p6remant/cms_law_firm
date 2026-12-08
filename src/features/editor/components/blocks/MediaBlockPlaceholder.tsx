import { cn } from '@/lib/utils';

export type MediaBlockPlaceholderProps = {
  /** Uppercase word shown in the empty frame, e.g. `IMAGE` or `VIDEO`. */
  label: string;
  /** Noun used in the accessible hint and title, e.g. `image` or `video`. */
  mediaNoun?: string;
  className?: string;
};

/**
 * Empty-state placeholder shared by the media blocks so Image Box and Video Box
 * look identical before media is chosen: a dashed neutral frame with an
 * uppercase label. Only ever rendered in the editor.
 */
export function MediaBlockPlaceholder({
  label,
  mediaNoun = label.toLowerCase(),
  className,
}: MediaBlockPlaceholderProps) {
  return (
    <div
      title={`Double-click to choose a ${mediaNoun}`}
      aria-label={`${label} placeholder. Double-click to choose a ${mediaNoun}.`}
      className={cn(
        'flex min-h-[220px] w-full flex-1 items-center justify-center border border-dashed border-slate-300 bg-slate-100 p-8 text-center',
        className
      )}
    >
      <span className="text-sm font-semibold tracking-[0.25em] text-slate-400 uppercase select-none">
        {label}
      </span>
    </div>
  );
}
