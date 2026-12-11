import { type SyntheticEvent, useCallback, useEffect, useId, useRef, useState } from 'react';
import { Link2 } from 'lucide-react';
import {
  FLOATING_TOOLBAR_SUBMIT_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import type { MediaUrlInputResult } from '@/features/editor/utils/media-utils';
import { cn } from '@/lib/utils';

export type MediaUrlFieldProps = {
  /** Accessible name for the field, e.g. "Image URL". */
  label: string;
  /** Media URL currently stored on the block. An empty value clears the media. */
  value?: string;
  placeholder?: string;
  /** Validator shared with the inspector, so both paths accept the same URLs. */
  validate: (rawUrl: string | undefined) => MediaUrlInputResult;
  onCommit: (url: string) => void;
  className?: string;
};

/**
 * URL entry inside the floating media toolbars, for both pasting and typing a
 * link. A pasted URL is applied immediately, so the canvas previews the media
 * and closing the toolbar can never lose a paste; typed URLs commit on Enter,
 * the Apply button or blur. Incomplete or unsafe values are only reported on
 * submit or blur, so the message does not flash while a URL is half typed.
 * Escape reverts the draft without applying it.
 */
export function MediaUrlField({
  label,
  value,
  placeholder,
  validate,
  onCommit,
  className,
}: MediaUrlFieldProps) {
  const inputId = useId();
  const errorId = `${inputId}-error`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [draft, setDraft] = useState(value ?? '');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  // Value last sent to the block. Dedupes the live apply with the submit/blur
  // path so one edit never records two history entries.
  const committedRef = useRef(value ?? '');
  // Escape reverts the draft; the blur that follows must not re-apply it.
  const skipBlurCommitRef = useRef(false);

  // Follow the stored value (media picker, inspector, undo) unless the field is
  // the thing being edited — that would fight the user's typing.
  useEffect(() => {
    committedRef.current = value ?? '';
    if (inputRef.current?.ownerDocument.activeElement === inputRef.current) return;
    setDraft(value ?? '');
    setErrorMessage(null);
  }, [value]);

  const apply = useCallback(
    (rawUrl: string, reportError: boolean): boolean => {
      const result = validate(rawUrl);
      if (!result.valid) {
        if (reportError) {
          setErrorMessage(result.errorMessage ?? `Enter a valid ${label.toLowerCase()}.`);
        }
        return false;
      }

      setErrorMessage(null);
      if (result.url !== committedRef.current) {
        committedRef.current = result.url;
        onCommit(result.url);
      }
      return true;
    },
    [label, onCommit, validate]
  );

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (apply(draft, true)) {
      inputRef.current?.blur();
    }
  };

  return (
    <form onSubmit={handleSubmit} className={cn('flex flex-col gap-1', className)}>
      <div className="flex items-center gap-1">
        <div className="relative">
          <Link2
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-neutral-500"
          />
          <input
            ref={inputRef}
            id={inputId}
            type="url"
            inputMode="url"
            autoComplete="off"
            spellCheck={false}
            aria-label={label}
            aria-invalid={errorMessage ? true : undefined}
            aria-describedby={errorMessage ? errorId : undefined}
            value={draft}
            placeholder={placeholder}
            onChange={(event) => {
              setDraft(event.target.value);
              setErrorMessage(null);
            }}
            onPaste={(event) => {
              // Apply the pasted text right away: a paste is a complete URL, and
              // the toolbar can close before the input ever blurs.
              const text = event.clipboardData.getData('text');
              if (!text) return;
              const input = event.currentTarget;
              const start = input.selectionStart ?? input.value.length;
              const end = input.selectionEnd ?? input.value.length;
              const nextValue = `${input.value.slice(0, start)}${text}${input.value.slice(end)}`;
              apply(nextValue, false);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Escape') {
                // Revert the draft; the blur it triggers must not apply it.
                event.preventDefault();
                event.stopPropagation();
                skipBlurCommitRef.current = true;
                setDraft(value ?? '');
                setErrorMessage(null);
                inputRef.current?.blur();
              }
            }}
            onBlur={() => {
              if (skipBlurCommitRef.current) {
                skipBlurCommitRef.current = false;
                setDraft(value ?? '');
                setErrorMessage(null);
                return;
              }
              apply(draft, true);
            }}
            className={cn(
              FLOATING_TOOLBAR_FIELD_CLASS,
              'w-52 pl-7 placeholder:text-neutral-500',
              errorMessage && 'border-rose-500 focus:border-rose-400'
            )}
          />
        </div>
        <button
          type="submit"
          aria-label={`Apply ${label}`}
          title="Apply"
          className={FLOATING_TOOLBAR_SUBMIT_CLASS}
        >
          Apply
        </button>
      </div>
      {errorMessage ? (
        <p
          id={errorId}
          role="status"
          className="max-w-60 px-1 text-[11px] leading-tight text-rose-400"
        >
          {errorMessage}
        </p>
      ) : null}
    </form>
  );
}
