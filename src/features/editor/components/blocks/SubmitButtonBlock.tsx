import { useCallback, useEffect, useRef, useState } from 'react';
import { type PuckContext } from '@puckeditor/core';
import { ButtonBlockToolbar } from '@/features/editor/components/blocks/ButtonBlockToolbar';
import { ButtonLabelEditor } from '@/features/editor/components/blocks/ButtonLabelEditor';
import { ButtonContent, ButtonSurface } from '@/features/editor/components/blocks/ButtonSurface';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { useFormBlockContext } from '@/features/editor/components/form-block-context';
import {
  getButtonAlignClass,
  resolveButtonClasses,
  resolveButtonStyle,
} from '@/features/editor/config/button-styles';
import { useBlockClickSelection } from '@/features/editor/hooks/useBlockClickSelection';
import { useBlockDoubleClick } from '@/features/editor/hooks/useBlockDoubleClick';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { FormButtonBlockProps } from '@/features/editor/types';
import { executeFormButtonAction } from '@/features/editor/utils/form-submission';
import { collectFormPayload } from '@/features/editor/utils/form-payload';
import { cn } from '@/lib/utils';

type SubmitButtonComponentProps = FormButtonBlockProps & {
  id: string;
  puck: PuckContext;
};

type SubmitStatus = {
  type: 'success' | 'error' | 'preview';
  message: string;
};

const DEFAULT_SUCCESS_MESSAGE = 'Thank you for your submission.';
const DEFAULT_ERROR_MESSAGE = 'Unable to submit form. Please try again.';

function statusClassName(type: SubmitStatus['type']): string {
  if (type === 'success') return 'text-emerald-700';
  if (type === 'error') return 'text-red-700';
  return 'text-slate-500';
}

/** Collects the surrounding form and runs the configured submit action. */
function useSubmitButtonAction({
  submitMode,
  actionType,
  redirectUrl,
  successMessage,
  errorMessage,
  puck,
}: Pick<
  SubmitButtonComponentProps,
  'submitMode' | 'actionType' | 'redirectUrl' | 'successMessage' | 'errorMessage' | 'puck'
>) {
  const formBlock = useFormBlockContext();
  const [status, setStatus] = useState<SubmitStatus | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleClick = async () => {
    const form = formBlock?.formRef.current;
    if (!form) {
      setStatus({
        type: 'error',
        message: 'Place this Submit button inside a Form block.',
      });
      return;
    }

    if (!form.reportValidity()) return;

    setIsSubmitting(true);
    setStatus(null);

    try {
      const result = await executeFormButtonAction({
        submitMode,
        actionType,
        redirectUrl,
        puck,
        defaultActionType: 'contact',
        payload: collectFormPayload(new FormData(form)),
      });

      if (result.status === 'success') {
        setStatus({
          type: 'success',
          message: result.didRedirect
            ? result.message
            : successMessage || result.message || DEFAULT_SUCCESS_MESSAGE,
        });
        if (result.shouldResetForm) {
          form.reset();
        }
      } else if (result.status === 'preview') {
        setStatus({ type: 'preview', message: result.message });
      } else {
        setStatus({
          type: 'error',
          message: result.message || errorMessage || DEFAULT_ERROR_MESSAGE,
        });
      }
    } catch {
      setStatus({ type: 'error', message: errorMessage || DEFAULT_ERROR_MESSAGE });
    } finally {
      setIsSubmitting(false);
    }
  };

  return { status, isSubmitting, handleClick };
}

function SubmitStatusLine({ status }: { status: SubmitStatus | null }) {
  if (!status) return null;
  return (
    <p role="status" className={cn('text-sm', statusClassName(status.type))}>
      {status.message}
    </p>
  );
}

type SubmitButtonVisualProps = Pick<
  SubmitButtonComponentProps,
  | 'label'
  | 'icon'
  | 'iconPosition'
  | 'variant'
  | 'color'
  | 'size'
  | 'borderRadius'
  | 'align'
  | 'fontSizePx'
  | 'fontWeight'
  | 'letterSpacingPx'
  | 'textColor'
  | 'backgroundColor'
  | 'fullWidth'
>;

function SubmitButtonEditor({
  id,
  label,
  icon,
  iconPosition,
  variant,
  color,
  size,
  borderRadius,
  align,
  fontSizePx,
  fontWeight,
  letterSpacingPx,
  textColor,
  backgroundColor,
  fullWidth = false,
  status,
}: SubmitButtonVisualProps & {
  id: string;
  status: SubmitStatus | null;
}) {
  const rootRef = useRef<HTMLDivElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const { isToolbarOpen, closeToolbar, openToolbar, selectBlock } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const [isEditingLabel, setIsEditingLabel] = useState(false);

  const activate = useCallback(() => {
    selectBlock();
    openToolbar();
  }, [openToolbar, selectBlock]);

  useBlockClickSelection({ rootRef, onActivate: activate, activateOnInteractive: true });
  useBlockDoubleClick(rootRef, () => {
    activate();
    setIsEditingLabel(true);
  });

  return (
    <div ref={rootRef} className={cn('relative flex w-full flex-col', getButtonAlignClass(align))}>
      {isEditingLabel ? (
        <div
          className={cn(
            resolveButtonClasses({ variant, size, borderRadius }),
            fullWidth && 'w-full',
            'cursor-text'
          )}
          style={resolveButtonStyle({
            label,
            icon,
            iconPosition,
            variant,
            color,
            size,
            borderRadius,
            align,
            fontSizePx,
            fontWeight,
            letterSpacingPx,
            textColor,
            backgroundColor,
          })}
        >
          <ButtonContent
            label={label}
            icon={icon}
            iconPosition={iconPosition}
            size={size}
            content={
              <ButtonLabelEditor
                value={label}
                fallback="Submit"
                onCommit={(nextLabel) => {
                  updateProps({ label: nextLabel || 'Submit' });
                  setIsEditingLabel(false);
                }}
                onCancel={() => {
                  setIsEditingLabel(false);
                }}
              />
            }
          />
        </div>
      ) : (
        <ButtonSurface
          as="button"
          type="submit"
          label={label}
          icon={icon}
          iconPosition={iconPosition}
          variant={variant}
          color={color}
          size={size}
          borderRadius={borderRadius}
          align={align}
          fontSizePx={fontSizePx}
          fontWeight={fontWeight}
          letterSpacingPx={letterSpacingPx}
          textColor={textColor}
          backgroundColor={backgroundColor}
          fullWidth={fullWidth}
        />
      )}

      <SubmitStatusLine status={status} />

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Submit button settings"
        label="Submit button"
        componentId={id}
        onDuplicate={canDuplicate ? duplicateBlock : undefined}
        onDelete={canDelete ? deleteBlock : undefined}
      >
        <ButtonBlockToolbar
          variant={variant}
          color={color}
          size={size}
          borderRadius={borderRadius}
          fullWidth={fullWidth}
          showLinkControls={false}
          onChange={(patch) => {
            updateProps(patch);
          }}
        />
      </FloatingBlockToolbar>
    </div>
  );
}

/**
 * Form Submit button. Styling matches the basic Button; clicking it (or
 * pressing Enter inside the form) submits the surrounding Form block with this
 * button's configured action.
 */
export function SubmitButtonBlock({
  puck,
  id,
  label,
  icon,
  iconPosition,
  variant,
  color,
  size,
  borderRadius,
  align,
  fontSizePx,
  fontWeight,
  letterSpacingPx,
  textColor,
  backgroundColor,
  fullWidth = false,
  submitMode,
  actionType,
  redirectUrl,
  successMessage,
  errorMessage,
}: SubmitButtonComponentProps) {
  const { status, isSubmitting, handleClick } = useSubmitButtonAction({
    submitMode,
    actionType,
    redirectUrl,
    successMessage,
    errorMessage,
    puck,
  });
  const formBlock = useFormBlockContext();

  // Register with the form so implicit submissions (Enter) reuse this action.
  // The latest-ref pattern keeps the registration stable across prop changes.
  const handleClickRef = useRef(handleClick);
  useEffect(() => {
    handleClickRef.current = handleClick;
  });

  useEffect(() => {
    if (!formBlock) return;
    return formBlock.registerSubmitHandler(() => {
      void handleClickRef.current();
    });
  }, [formBlock]);

  const visualProps: SubmitButtonVisualProps = {
    label,
    icon,
    iconPosition,
    variant,
    color,
    size,
    borderRadius,
    align,
    fontSizePx,
    fontWeight,
    letterSpacingPx,
    textColor,
    backgroundColor,
    fullWidth,
  };

  if (puck.isEditing) {
    return <SubmitButtonEditor {...visualProps} id={id} status={status} />;
  }

  return (
    <div className="space-y-2">
      <div className={cn('flex w-full', getButtonAlignClass(align))}>
        <ButtonSurface
          as="button"
          type="submit"
          {...visualProps}
          label={isSubmitting ? 'Sending…' : label}
          disabled={isSubmitting}
          // Preventing the click's default action stops the browser from also
          // firing the form's submit event, so the action runs exactly once.
          onClick={(event) => {
            event.preventDefault();
            void handleClick();
          }}
        />
      </div>
      <SubmitStatusLine status={status} />
    </div>
  );
}
