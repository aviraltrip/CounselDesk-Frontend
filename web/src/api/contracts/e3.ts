import { z } from 'zod';

export const e3HealthSchema = z.object({
  engine: z.literal('e3'),
  status: z.string(),
  version: z.string().optional(),
});

export const e3PlanSummarySchema = z.object({
  snapshotId: z.string().optional(),
  jobCount: z.number().optional(),
  allotted: z.number().optional(),
  upgraded: z.number().optional(),
  retained: z.number().optional(),
  unallocated: z.number().optional(),
  skipped: z.number().optional(),
});
export type E3PlanSummary = z.infer<typeof e3PlanSummarySchema>;

export const e3JobSchema = z.object({
  sequence: z.number(),
  rank: z.number(),
  studentId: z.string(),
});
export type E3Job = z.infer<typeof e3JobSchema>;

export const e3ProposalSchema = z.object({
  poolId: z.string().optional(),
  previousPoolId: z.string().optional(),
  outcome: z.string(),
  reason: z.string(),
  seat: z.record(z.unknown()).optional(),
});
export type E3Proposal = z.infer<typeof e3ProposalSchema>;
