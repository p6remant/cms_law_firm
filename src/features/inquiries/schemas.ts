import { z } from 'zod';

export const inquiryQueryParamsSchema = z.object({
  page: z.number().int().min(1).optional(),
  page_size: z.number().int().min(1).optional(),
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
  created_at: z.string(),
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
