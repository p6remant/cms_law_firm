import { z } from 'zod';

export const websiteStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']);

export const createWebsiteSchema = z.object({
  name: z.string().optional(),
  status: z.string().max(20).optional(),
  template: z.string().nullable().optional(),
  version: z.number().int().optional(),
});

export const updateWebsiteSchema = z.object({
  name: z.string().optional(),
  status: z.string().max(20).optional(),
  template: z.string().nullable().optional(),
  version: z.number().int().optional(),
  is_deleted: z.boolean().optional(),
  deleted_at: z.iso.datetime({ offset: true }).nullable().optional(),
});

export const publishWebsiteSchema = z.object({
  name: z.string().optional(),
  status: websiteStatusSchema.default('PUBLISHED'),
  content: z.record(z.string(), z.unknown()).optional(),
  version: z.number().int().optional(),
  template: z.string().nullable().optional(),
  is_deleted: z.boolean().optional(),
  deleted_at: z.iso.datetime({ offset: true }).nullable().optional(),
});

export type CreateWebsiteFormValues = z.infer<typeof createWebsiteSchema>;
export type UpdateWebsiteFormValues = z.infer<typeof updateWebsiteSchema>;
export type PublishWebsiteFormValues = z.infer<typeof publishWebsiteSchema>;
