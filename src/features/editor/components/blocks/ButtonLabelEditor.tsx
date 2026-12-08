import { useEffect, useRef } from 'react';

export type ButtonLabelEditorProps = {
  value: string;
  fallback: string;
  ariaLabel?: string;
  onCommit: (value: string) => void;
  onCancel: () => void;
};

/**
 * Plain-text inline label editor for the Button and Submit button blocks.
 * Enter or blur commits, Escape cancels, and the whole label is selected on
 * mount so typing replaces the previous text.
 */
export function ButtonLabelEditor({
  value,
  fallback,
  ariaLabel = 'Button label',
  onCommit,
  onCancel,
}: ButtonLabelEditorProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const finishedRef = useRef(false);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    element.textContent = value || fallback;
    element.focus();

    const selection = element.ownerDocument.getSelection();
    if (!selection) return;

    const range = element.ownerDocument.createRange();
    range.selectNodeContents(element);
    selection.removeAllRanges();
    selection.addRange(range);
  }, [fallback, value]);

  const finish = (nextValue?: string) => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    if (nextValue === undefined) {
      onCancel();
      return;
    }
    onCommit(nextValue);
  };

  return (
    <span
      ref={ref}
      contentEditable
      suppressContentEditableWarning
      role="textbox"
      aria-label={ariaLabel}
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
        if (event.key === 'Enter') {
          event.preventDefault();
          finish((ref.current?.textContent ?? '').trim());
        } else if (event.key === 'Escape') {
          event.preventDefault();
          finish();
        }
      }}
      onBlur={() => {
        finish((ref.current?.textContent ?? '').trim());
      }}
      className="min-w-6 max-w-full outline-hidden"
    />
  );
}
