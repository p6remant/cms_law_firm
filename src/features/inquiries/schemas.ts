import { z } from 'zod';

export const inquiryQueryParamsSchema = z.object({
  page: z.number().int().min(1).optional(),
  page_size: z.number().int().min(1).optional(),
  order_by: z.union([z.literal(1), z.literal(-1)]).optional(),
  search: z.string().optional(),
  replied: z.boolean().optional(),
});

export const inquiryContactDataSchema = z.object({
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable().optional(),
  message: z.string(),
});

export const inquirySchema = z.object({
  id: z.number().int(),
  data: inquiryContactDataSchema,
  replied: z.boolean().default(false),
  created_at: z.string(),
});

export const inquiryPatchPayloadSchema = z.object({
  replied: z.boolean(),
});

export const inquiryListResponseSchema = z.object({
  total: z.number().int().min(0),
  next: z.string().nullable(),
  previous: z.string().nullable(),
  data: z.array(inquirySchema),
});

export type InquiryQueryParamsValues = z.infer<typeof inquiryQueryParamsSchema>;
export type InquiryContactDataValues = z.infer<typeof inquiryContactDataSchema>;
export type InquiryValues = z.infer<typeof inquirySchema>;
export type InquiryListResponseValues = z.infer<typeof inquiryListResponseSchema>;
