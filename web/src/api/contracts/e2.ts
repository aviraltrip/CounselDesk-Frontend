import { z } from 'zod';

export const e2HealthSchema = z.object({
  engine: z.literal('e2'),
  status: z.string(),
});

export const e2RoundStateSchema = z.enum([
  'NOT_STARTED',
  'RUNNING',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
]);
export type E2RoundState = z.infer<typeof e2RoundStateSchema>;

export const e2RoundStatusSchema = z.object({
  round: z.number().int().min(1).max(3),
  state: e2RoundStateSchema,
  total: z.number(),
  processed: z.number(),
  allotted: z.number(),
  unallocated: z.number(),
  failed: z.number(),
  queueDepth: z.number(),
});
export type E2RoundStatus = z.infer<typeof e2RoundStatusSchema>;

export const e2ResultItemSchema = z.object({
  studentId: z.string(),
  outcome: z.string(),
  poolId: z.string().optional(),
});
export type E2ResultItem = z.infer<typeof e2ResultItemSchema>;

export const e2FailedJobSchema = z.object({
  studentId: z.string(),
  round: z.number(),
  attempts: z.number(),
  error: z.string(),
});
export type E2FailedJob = z.infer<typeof e2FailedJobSchema>;
