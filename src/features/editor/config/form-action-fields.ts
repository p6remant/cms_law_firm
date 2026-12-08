import { FORM_ACTION_TYPE_OPTIONS, FORM_SUBMIT_MODE_OPTIONS } from './field-options';
import { resolveFormSubmitMode } from '../utils/form-utils';

const FORM_BUTTON_ACTION_FIELD_KEYS = new Set(['submitMode', 'actionType', 'redirectUrl']);

/**
 * Shared Puck inspector fields for form submit mode, action type, and redirect
 * link. Used by the Submit button and by the form sections that own a submit
 * action (Contact, Footer newsletter, CTA newsletter).
 */
export function createFormButtonActionFields() {
  return {
    submitMode: {
      type: 'radio' as const,
      label: 'Submit Mode',
      options: FORM_SUBMIT_MODE_OPTIONS,
    },
    actionType: {
      type: 'select' as const,
      label: 'Action Type',
      options: FORM_ACTION_TYPE_OPTIONS,
    },
    redirectUrl: {
      type: 'text' as const,
      label: 'Custom Redirect Link',
      placeholder: 'https://example.com/thank-you or /thank-you',
    },
  };
}

/**
 * Hides the redirect field in action mode and the action type in redirect mode,
 * and removes them entirely when the owning form is not shown.
 */
export function resolveFormButtonActionFields<TFields extends Record<string, unknown>>(
  fields: TFields,
  submitMode: unknown,
  showControls = true
): TFields {
  if (!showControls) {
    return Object.fromEntries(
      Object.entries(fields).filter(([key]) => !FORM_BUTTON_ACTION_FIELD_KEYS.has(key))
    ) as TFields;
  }

  const mode = resolveFormSubmitMode(submitMode);
  const hiddenFieldKey = mode === 'redirect' ? 'actionType' : 'redirectUrl';

  return Object.fromEntries(
    Object.entries(fields).filter(([key]) => key !== hiddenFieldKey)
  ) as TFields;
}
