import { submitContactForm, submitSubscribeForm } from '../api/form-api.ts';
import type { FormActionType } from '../types.ts';
import {
  isPreviewOrEditorContext,
  resolveFormActionType,
  resolveFormSubmitMode,
  resolveFormWebsiteId,
  sanitizeRedirectUrl,
  type FormPreviewGuardContext,
} from './form-utils.ts';

export type FormActionFeedbackStatus = 'success' | 'error' | 'preview';

export interface ExecuteFormButtonActionParams extends FormPreviewGuardContext {
  submitMode?: unknown;
  actionType?: unknown;
  redirectUrl?: string | null;
  websiteId?: unknown;
  payload: {
    email: string;
    name?: string;
    message?: string;
  };
  defaultActionType?: FormActionType;
  navigate?: (url: string) => void;
}

export interface ExecuteFormButtonActionResult {
  status: FormActionFeedbackStatus;
  message: string;
  shouldResetForm: boolean;
  didRedirect: boolean;
  redirectedTo?: string;
}

const DEFAULT_SUBMIT_ERROR_MESSAGE = 'Unable to submit form. Please try again.';

/**
 * Executes a CMS form button action (API submission or safe redirect) while blocking live
 * network calls and browser navigation inside CMS preview and editor contexts.
 */
export async function executeFormButtonAction(
  params: ExecuteFormButtonActionParams
): Promise<ExecuteFormButtonActionResult> {
  const mode = resolveFormSubmitMode(params.submitMode, 'action');
  const actionType = resolveFormActionType(
    params.actionType,
    params.defaultActionType ?? 'contact'
  );
  const inPreviewOrEditor = isPreviewOrEditorContext({
    puck: params.puck,
    isPreview: params.isPreview,
    pathname: params.pathname,
  });

  if (mode === 'redirect') {
    const safeUrl = sanitizeRedirectUrl(params.redirectUrl);
    if (!safeUrl) {
      return {
        status: 'error',
        message: 'Please configure a valid redirect URL for this form.',
        shouldResetForm: false,
        didRedirect: false,
      };
    }

    if (inPreviewOrEditor) {
      return {
        status: 'preview',
        message: `Preview mode: Redirect to "${safeUrl}" is disabled in CMS preview and editor.`,
        shouldResetForm: false,
        didRedirect: false,
      };
    }

    if (params.navigate) {
      params.navigate(safeUrl);
    } else if (typeof window !== 'undefined') {
      window.location.assign(safeUrl);
    }

    return {
      status: 'success',
      message: `Redirecting to ${safeUrl}...`,
      shouldResetForm: false,
      didRedirect: true,
      redirectedTo: safeUrl,
    };
  }

  if (inPreviewOrEditor) {
    const actionLabel = actionType === 'subscribe' ? 'newsletter subscribe' : 'contact';
    return {
      status: 'preview',
      message: `Preview mode: Live ${actionLabel} submissions are disabled in CMS preview and editor.`,
      shouldResetForm: false,
      didRedirect: false,
    };
  }

  const websiteId = resolveFormWebsiteId({
    websiteId: params.websiteId,
    puck: params.puck,
  });

  try {
    const result =
      actionType === 'subscribe'
        ? await submitSubscribeForm(websiteId, { email: params.payload.email })
        : await submitContactForm(websiteId, params.payload);

    if (result.success) {
      return {
        status: 'success',
        message: result.message ?? '',
        shouldResetForm: true,
        didRedirect: false,
      };
    }

    return {
      status: 'error',
      message:
        typeof result.message === 'string' && result.message.trim().length > 0
          ? result.message
          : DEFAULT_SUBMIT_ERROR_MESSAGE,
      shouldResetForm: false,
      didRedirect: false,
    };
  } catch (err: unknown) {
    return {
      status: 'error',
      message:
        err instanceof Error && err.message.trim().length > 0
          ? err.message
          : DEFAULT_SUBMIT_ERROR_MESSAGE,
      shouldResetForm: false,
      didRedirect: false,
    };
  }
}
