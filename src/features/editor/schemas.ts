import { z } from 'zod';

export const createWebsiteSchema = z.object({
  status: z.string().max(20).optional(),
  template: z.string().nullable().optional(),
  version: z.number().int().optional(),
});

export const updateWebsiteSchema = z.object({
  status: z.string().max(20).optional(),
  template: z.string().nullable().optional(),
  version: z.number().int().optional(),
  is_deleted: z.boolean().optional(),
  deleted_at: z.iso.datetime({ offset: true }).nullable().optional(),
});

export type CreateWebsiteFormValues = z.infer<typeof createWebsiteSchema>;
export type UpdateWebsiteFormValues = z.infer<typeof updateWebsiteSchema>;
