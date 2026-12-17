import { z } from 'zod';

export const gatewayErrorSchema = z.object({
  code: z.string(),
  message: z.string(),
  status: z.number(),
  upstreamCode: z.string().optional(),
  requestId: z.string(),
});

export type GatewayErrorInfo = z.infer<typeof gatewayErrorSchema>;

export function gatewayEnvelopeSchema<T extends z.ZodTypeAny>(dataSchema: T) {
  return z.object({
    success: z.boolean(),
    data: dataSchema.nullable(),
    error: gatewayErrorSchema.nullable(),
    meta: z.object({
      requestId: z.string(),
      upstream: z.enum(['e1', 'e2', 'e3', 'e4']),
    }),
  });
}

export function paginatedSchema<T extends z.ZodTypeAny>(itemSchema: T) {
  return z.object({
    items: z.array(itemSchema),
    page: z.number(),
    limit: z.number(),
    hasMore: z.boolean(),
  });
}
