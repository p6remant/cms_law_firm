import { useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

export type InlineTextEditorProps = {
  value: string;
  /** Accessible name for the editing control. */
  ariaLabel?: string;
  /** Shown when the value is empty; never committed as text. */
  placeholder?: string;
  onCommit: (value: string) => void;
  onCancel: () => void;
  className?: string;
};

/**
 * Plain-text inline editor for labels and headings. Enter or blur commits,
 * Escape cancels, and the current text is selected on mount so typing replaces
 * it. An empty value shows a placeholder via CSS instead of becoming real text,
 * so blurring an untouched empty label keeps it empty.
 */
export function InlineTextEditor({
  value,
  ariaLabel = 'Label',
  placeholder = 'Label',
  onCommit,
  onCancel,
  className,
}: InlineTextEditorProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const finishedRef = useRef(false);
  const isComposingRef = useRef(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    element.textContent = value;
    element.focus();

    const selection = element.ownerDocument.getSelection();
    if (!selection) return;

    const range = element.ownerDocument.createRange();
    range.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(range);
  }, [value]);

  const finish = (nextValue?: string) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (nextValue === undefined) {
      onCancel();
      return;
    }
    onCommit(nextValue.trim());
  };

  return (
    <span
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={ariaLabel}
      data-placeholder={placeholder}
      onPointerDown={(event) => {
        event.stopPropagation();
      }}
      onMouseDown={(event) => {
        event.stopPropagation();
      }}
      onClick={(event) => {
        event.stopPropagation();
      }}
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.nativeEvent.isComposing || isComposingRef.current) {
          return;
        }
        if (event.key === 'Enter') {
          event.preventDefault();
          finish(ref.current?.textContent ?? '');
        } else if (event.key === 'Escape') {
          event.preventDefault();
          finish();
        }
      }}
      onCompositionStart={() => {
        isComposingRef.current = true;
      }}
      onCompositionEnd={() => {
        isComposingRef.current = false;
      }}
      onBlur={() => {
        finish(ref.current?.textContent ?? '');
      }}
      className={cn('cms-inline-label-editor min-w-6 max-w-full outline-hidden', className)}
    />
  );
}
