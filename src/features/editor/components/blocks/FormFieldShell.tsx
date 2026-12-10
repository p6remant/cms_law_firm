import { type CSSProperties, type ReactNode, type Ref, useCallback, useRef, useState } from 'react';
import type { PuckContext } from '@puckeditor/core';
import { Pencil } from 'lucide-react';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import {
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
  FloatingBlockToolbar,
} from '@/features/editor/components/FloatingBlockToolbar';
import { InlineTextEditor } from '@/features/editor/components/InlineTextEditor';
import { useBlockClickSelection } from '@/features/editor/hooks/useBlockClickSelection';
import { useBlockDoubleClick } from '@/features/editor/hooks/useBlockDoubleClick';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { LayoutFieldProps, TextAlign } from '@/features/editor/types';

type FormControlAria = {
  id: string;
  describedBy?: string;
  required: boolean;
};

export type FormFieldShellProps = {
  id: string;
  label: string;
  description?: string;
  required?: boolean;
  /** Only used by the standalone Label block. */
  align?: TextAlign;
  layout: LayoutFieldProps;
  labelStyle: CSSProperties;
  descriptionStyle: CSSProperties;
  puck: PuckContext;
  toolbarLabel: string;
  /** Prop written by the inline label editor. */
  labelPropKey?: 'label' | 'text';
  /** The field control. Omit for the standalone Label block. */
  renderControl?: (aria: FormControlAria) => ReactNode;
  renderToolbar: (updateProps: (patch: Record<string, unknown>) => void) => ReactNode;
};

type FormFieldContentProps = Pick<
  FormFieldShellProps,
  | 'id'
  | 'label'
  | 'description'
  | 'required'
  | 'align'
  | 'labelStyle'
  | 'descriptionStyle'
  | 'labelPropKey'
  | 'renderControl'
> & {
  rootRef?: Ref<HTMLDivElement>;
  isEditingLabel?: boolean;
  onCommitLabel?: (value: string) => void;
  onCancelLabel?: () => void;
};

function FormFieldContent({
  id,
  label,
  description,
  required = false,
  align,
  labelStyle,
  descriptionStyle,
  labelPropKey = 'label',
  renderControl,
  rootRef,
  isEditingLabel = false,
  onCommitLabel,
  onCancelLabel,
}: FormFieldContentProps) {
  const controlId = `${id}-control`;
  const descriptionId = `${id}-description`;
  const trimmedDescription = description?.trim() ?? '';
  const labelText = typeof label === 'string' ? label : '';
  const hasLabel = labelText.trim().length > 0;
  const showLabel = hasLabel || isEditingLabel;
  const requiredMarker = required ? (
    <span aria-hidden="true" className="cms-form-required">
      *
    </span>
  ) : null;
  const labelPlaceholder = labelPropKey === 'text' ? 'Text' : 'Label';
  const labelContent = isEditingLabel ? (
    <InlineTextEditor
      value={labelText}
      placeholder={labelPlaceholder}
      ariaLabel={labelPropKey === 'text' ? 'Label text' : 'Field label'}
      onCommit={(next) => {
        onCommitLabel?.(next);
      }}
      onCancel={() => {
        onCancelLabel?.();
      }}
    />
  ) : (
    labelText
  );

  return (
    <div
      ref={rootRef}
      className="cms-form-field"
      data-align={align ?? undefined}
      data-form-field={renderControl ? 'control' : 'label'}
    >
      {showLabel ? (
        renderControl ? (
          <label htmlFor={controlId} className="cms-form-label" style={labelStyle}>
            {labelContent}
            {requiredMarker}
          </label>
        ) : (
          <span className="cms-form-label" style={labelStyle}>
            {labelContent}
            {requiredMarker}
          </span>
        )
      ) : null}

      {renderControl?.({
        id: controlId,
        describedBy: trimmedDescription ? descriptionId : undefined,
        required,
      })}

      {trimmedDescription ? (
        <p id={descriptionId} className="cms-form-description" style={descriptionStyle}>
          {description}
        </p>
      ) : null}
    </div>
  );
}

type FormFieldEditorProps = Omit<FormFieldShellProps, 'puck'>;

function FormFieldEditor({
  id,
  labelPropKey = 'label',
  layout,
  toolbarLabel,
  renderToolbar,
  ...contentProps
}: FormFieldEditorProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const { isToolbarOpen, closeToolbar, openToolbar, selectBlock } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const [isEditingLabel, setIsEditingLabel] = useState(false);

  const activate = useCallback(() => {
    selectBlock();
    openToolbar();
  }, [openToolbar, selectBlock]);

  const beginLabelEdit = useCallback(() => {
    selectBlock();
    closeToolbar();
    setIsEditingLabel(true);
  }, [closeToolbar, selectBlock]);

  const commitLabel = useCallback(
    (nextLabel: string) => {
      updateProps({ [labelPropKey]: nextLabel });
      setIsEditingLabel(false);
    },
    [labelPropKey, updateProps]
  );

  useBlockClickSelection({ rootRef, onActivate: activate });
  useBlockDoubleClick(rootRef, beginLabelEdit);

  return (
    <BlockLayout layout={layout}>
      <FormFieldContent
        id={id}
        rootRef={rootRef}
        labelPropKey={labelPropKey}
        isEditingLabel={isEditingLabel}
        onCommitLabel={commitLabel}
        onCancelLabel={() => {
          setIsEditingLabel(false);
        }}
        {...contentProps}
      />

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel={`${toolbarLabel} settings`}
        label={toolbarLabel}
        componentId={id}
        onDuplicate={canDuplicate ? duplicateBlock : undefined}
        onDelete={canDelete ? deleteBlock : undefined}
      >
        <button
          type="button"
          aria-label={labelPropKey === 'text' ? 'Edit text' : 'Edit label'}
          title={labelPropKey === 'text' ? 'Edit text' : 'Edit label'}
          onClick={beginLabelEdit}
          className={FLOATING_TOOLBAR_ICON_BUTTON_CLASS}
        >
          <Pencil aria-hidden="true" className="h-4 w-4" />
        </button>
        <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />
        {renderToolbar(updateProps)}
      </FloatingBlockToolbar>
    </BlockLayout>
  );
}

/**
 * Shared editor/public shell for the form primitives. The public branch renders
 * only the field; the editor branch adds selection, inline label editing and the
 * floating toolbar. Input, Select and Textarea keep their native controls so
 * browser validation, Enter-to-submit and form reset continue to work inside a
 * Form block.
 */
export function FormFieldShell({ puck, ...props }: FormFieldShellProps) {
  if (!puck.isEditing) {
    return (
      <BlockLayout layout={props.layout}>
        <FormFieldContent
          id={props.id}
          label={props.label}
          description={props.description}
          required={props.required}
          align={props.align}
          labelStyle={props.labelStyle}
          descriptionStyle={props.descriptionStyle}
          labelPropKey={props.labelPropKey}
          renderControl={props.renderControl}
        />
      </BlockLayout>
    );
  }

  return <FormFieldEditor {...props} />;
}
