import { apiClient, PUBLIC_FORM_ENDPOINTS } from '../../../lib/api-client.ts';
import { validateEmail } from '../utils/form-utils.ts';

export interface ContactFormSubmitPayload {
  email: string;
  name?: string;
  message?: string;
}

export interface SubscribeFormSubmitPayload {
  email: string;
}

export interface FormSubmissionResult {
  success: boolean;
  message?: string;
  data?: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizeRequiredEmail(email: string): string {
  if (!validateEmail(email)) {
    throw new Error('A valid email address is required.');
  }
  return email.trim();
}

function extractResponseMessage(record: Record<string, unknown>): string | undefined {
  if (typeof record.message === 'string' && record.message.trim().length > 0) {
    return record.message.trim();
  }
  if (typeof record.detail === 'string' && record.detail.trim().length > 0) {
    return record.detail.trim();
  }
  return undefined;
}

function normalizeFormSubmissionResponse(response: unknown): FormSubmissionResult {
  if (!isRecord(response)) {
    return {
      success: true,
      data: response,
    };
  }

  const success = typeof response.success === 'boolean' ? response.success : true;
  const message = extractResponseMessage(response);
  const data = 'data' in response ? response.data : response;

  return {
    success,
    ...(message !== undefined ? { message } : {}),
    data,
  };
}

async function postPublicForm(
  endpoint: string,
  websiteId: string,
  payload: Record<string, unknown>
): Promise<FormSubmissionResult> {
  const trimmedWebsiteId = typeof websiteId === 'string' ? websiteId.trim() : '';
  if (!trimmedWebsiteId) {
    throw new Error('Website ID is required to submit this form.');
  }

  const response = await apiClient<unknown>(endpoint, {
    method: 'POST',
    skipAuth: true,
    skipAuthRefresh: true,
    headers: {
      'X-Website': trimmedWebsiteId,
    },
    body: JSON.stringify(payload),
  });

  return normalizeFormSubmissionResponse(response);
}

/**
 * Submits a public website contact form to the placeholder contact endpoint.
 */
export async function submitContactForm(
  websiteId: string,
  payload: ContactFormSubmitPayload
): Promise<FormSubmissionResult> {
  const email = normalizeRequiredEmail(payload.email);
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const message = typeof payload.message === 'string' ? payload.message.trim() : '';

  return postPublicForm(PUBLIC_FORM_ENDPOINTS.CONTACT, websiteId, {
    data: {
      name,
      email,
      message,
    },
  });
}

/**
 * Submits a public website newsletter subscription to the placeholder subscribe endpoint.
 */
export async function submitSubscribeForm(
  websiteId: string,
  payload: SubscribeFormSubmitPayload
): Promise<FormSubmissionResult> {
  const email = normalizeRequiredEmail(payload.email);

  return postPublicForm(PUBLIC_FORM_ENDPOINTS.SUBSCRIBE, websiteId, {
    email,
  });
}
