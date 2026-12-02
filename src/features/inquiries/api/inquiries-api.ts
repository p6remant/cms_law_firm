import { apiClient, INQUIRY_ENDPOINTS } from '../../../lib/api-client.ts';
import { inquiryListResponseSchema, inquiryQueryParamsSchema } from '../schemas.ts';
import type { InquiryListQueryParams, InquiryListResponse } from '../types.ts';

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
