import { z } from 'zod';
import { apiFetch } from './client';
import { paginatedSchema } from './contracts/common';
import {
  auditEventSchema,
  reconciliationSchema,
  roundSchema,
} from './contracts/e1';
import {
  e2FailedJobSchema,
  e2ResultItemSchema,
  e2RoundStatusSchema,
} from './contracts/e2';
import { e3JobSchema, e3PlanSummarySchema, e3ProposalSchema } from './contracts/e3';

const engineHealthEntrySchema = z.object({
  ok: z.boolean(),
  data: z.unknown().nullable(),
  error: z.string().nullable(),
});

export const engineHealthSchema = z.object({
  e1: engineHealthEntrySchema,
  e2: engineHealthEntrySchema,
  e3: engineHealthEntrySchema,
});
export type EngineHealth = z.infer<typeof engineHealthSchema>;

export const adminApi = {
  engineHealth: () => apiFetch('/api/admin/health/engines', engineHealthSchema),

  createCollege: (data: Record<string, unknown>) =>
    apiFetch('/api/admin/colleges', z.record(z.unknown()), { method: 'POST', bodyJson: { data } }),

  createBranch: (data: Record<string, unknown>) =>
    apiFetch('/api/admin/branches', z.record(z.unknown()), { method: 'POST', bodyJson: { data } }),

  createRuleSet: (data: Record<string, unknown>) =>
    apiFetch('/api/admin/rule-sets', z.record(z.unknown()), { method: 'POST', bodyJson: { data } }),

  upsertSeatPool: (data: {
    academicYear: number;
    college: string;
    branch: string;
    category: string;
    totalSeats: number;
  }) => apiFetch('/api/admin/seat-pools', z.record(z.unknown()), { method: 'PUT', bodyJson: { data } }),

  verifyStudent: (
    studentId: string,
    body: { verificationStatus: 'VERIFIED' | 'REJECTED'; eligibilityGroups: string[] },
  ) =>
    apiFetch(
      `/api/admin/students/${encodeURIComponent(studentId)}/verification`,
      z.record(z.unknown()),
      { method: 'PATCH', bodyJson: body },
    ),

  createRound: (data: {
    academicYear: number;
    roundNumber: number;
    name: string;
    ruleSet: string;
    startDate: string;
    preferenceDeadline: string;
    endDate: string;
  }) => apiFetch('/api/admin/rounds', roundSchema, { method: 'POST', bodyJson: { data } }),

  transitionRound: (roundId: string, status: string) =>
    apiFetch(`/api/admin/rounds/${encodeURIComponent(roundId)}/status`, roundSchema, {
      method: 'PATCH',
      bodyJson: { status },
    }),

  e2Rounds: () => apiFetch('/api/admin/e2/rounds', z.array(e2RoundStatusSchema)),

  e2RoundStatus: (n: number) => apiFetch(`/api/admin/e2/rounds/${n}`, e2RoundStatusSchema),

  prepareAndStartRound: (n: number, body: { roundId: string; academicYear: number }) =>
    apiFetch(
      `/api/admin/e2/rounds/${n}/prepare-and-start`,
      z.object({
        snapshotId: z.string(),
        jobCount: z.number(),
        roundStatus: e2RoundStatusSchema,
      }),
      { method: 'POST', bodyJson: body },
    ),

  cancelRound: (n: number) =>
    apiFetch(`/api/admin/e2/rounds/${n}/cancel`, e2RoundStatusSchema, { method: 'POST' }),

  e2Results: (n: number, page = 1, limit = 25) =>
    apiFetch(
      `/api/admin/e2/rounds/${n}/results?page=${page}&limit=${limit}`,
      paginatedSchema(e2ResultItemSchema),
    ),

  e2FailedJobs: () => apiFetch('/api/admin/e2/jobs/failed', z.array(e2FailedJobSchema)),

  e3PlanSummary: (n: number, roundId?: string, academicYear?: number) => {
    const qs = new URLSearchParams();
    if (roundId) qs.set('roundId', roundId);
    if (academicYear) qs.set('academicYear', String(academicYear));
    return apiFetch(`/api/admin/e3/rounds/${n}?${qs.toString()}`, e3PlanSummarySchema);
  },

  e3Jobs: (n: number) => apiFetch(`/api/admin/e3/rounds/${n}/jobs`, z.array(e3JobSchema)),

  e3Proposal: (n: number, studentId: string) =>
    apiFetch(
      `/api/admin/e3/rounds/${n}/proposals/${encodeURIComponent(studentId)}`,
      e3ProposalSchema,
    ),

  auditEvents: (academicYear: number, page = 1, limit = 25) =>
    apiFetch(
      `/api/admin/audit-events?academicYear=${academicYear}&page=${page}&limit=${limit}`,
      paginatedSchema(auditEventSchema),
    ),

  reconciliation: (academicYear: number) =>
    apiFetch(`/api/admin/reconciliation?academicYear=${academicYear}`, reconciliationSchema),
};
