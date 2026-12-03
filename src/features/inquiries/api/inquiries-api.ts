import { z } from 'zod';
import { apiClient, INQUIRY_ENDPOINTS } from '../../../lib/api-client.ts';
import {
  inquiryListResponseSchema,
  inquiryPatchPayloadSchema,
  inquiryQueryParamsSchema,
  inquirySchema,
} from '../schemas.ts';
import type {
  Inquiry,
  InquiryListQueryParams,
  InquiryListResponse,
  InquiryPatchPayload,
} from '../types.ts';

/**
 * Fetches paginated contact-us inquiries for the authenticated admin user.
 * Validates query params before sending the request and validates the full
 * top-level paginated envelope (`{ total, next, previous, data }`) with Zod.
 */
export async function listInquiries(
  params: InquiryListQueryParams = {}
): Promise<InquiryListResponse> {
  const validatedParams = inquiryQueryParamsSchema.parse(params);

  const searchParams = new URLSearchParams();
  if (validatedParams.page !== undefined) {
    searchParams.append('page', String(validatedParams.page));
  }
  if (validatedParams.page_size !== undefined) {
    searchParams.append('page_size', String(validatedParams.page_size));
  }
  if (validatedParams.order_by !== undefined) {
    searchParams.append('order_by', String(validatedParams.order_by));
  }
  if (validatedParams.search !== undefined && validatedParams.search.trim().length > 0) {
    searchParams.append('search', validatedParams.search.trim());
  }
  if (validatedParams.replied !== undefined) {
    searchParams.append('replied', String(validatedParams.replied));
  }

  const query = searchParams.toString();
  const endpoint = query ? `${INQUIRY_ENDPOINTS.LIST}?${query}` : INQUIRY_ENDPOINTS.LIST;

  const response = await apiClient<unknown>(endpoint, {
    method: 'GET',
  });

  const parsed = inquiryListResponseSchema.safeParse(response);
  if (!parsed.success) {
    throw new Error('Inquiries API returned an invalid response.');
  }

  return parsed.data;
}

const inquiryIdSchema = z.number().int().min(1);
const wrappedInquirySchema = z.object({ data: inquirySchema });

/**
 * Updates the `replied` status of a contact-us inquiry by ID.
 */
export async function patchInquiryReplied(
  id: number,
  payload: InquiryPatchPayload
): Promise<Inquiry | null> {
  const validatedId = inquiryIdSchema.parse(id);
  const validatedPayload = inquiryPatchPayloadSchema.parse(payload);

  const response = await apiClient<unknown>(INQUIRY_ENDPOINTS.DETAIL(validatedId), {
    method: 'PATCH',
    body: JSON.stringify(validatedPayload),
  });

  const directParsed = inquirySchema.safeParse(response);
  if (directParsed.success) {
    return directParsed.data;
  }

  const wrappedParsed = wrappedInquirySchema.safeParse(response);
  if (wrappedParsed.success) {
    return wrappedParsed.data.data;
  }

  return null;
}
