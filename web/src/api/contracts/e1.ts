import { z } from 'zod';

export const accountRoleSchema = z.enum(['STUDENT', 'SUPER_ADMIN', 'COUNSELLING_ADMIN', 'AUDITOR']);
export type AccountRole = z.infer<typeof accountRoleSchema>;

export const accountSchema = z.object({
  id: z.string(),
  role: accountRoleSchema,
  email: z.string().optional(),
  name: z.string().optional(),
  academicYear: z.number().optional(),
  studentCode: z.string().optional(),
  status: z.string().optional(),
  verificationStatus: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).optional(),
  verificationReason: z.string().optional(),
});
export type Account = z.infer<typeof accountSchema>;

export const authSessionSchema = z.object({
  account: accountSchema,
  csrfToken: z.string().optional(),
});

export const roundStatusSchema = z.enum([
  'DRAFT',
  'OPEN',
  'LOCKED',
  'PROCESSING',
  'COMPLETED',
  'PUBLISHED',
]);
export type E1RoundStatus = z.infer<typeof roundStatusSchema>;

export const roundSchema = z.object({
  _id: z.string(),
  academicYear: z.number(),
  roundNumber: z.number().int().min(1).max(3),
  name: z.string(),
  status: roundStatusSchema,
  startDate: z.string(),
  preferenceDeadline: z.string(),
  endDate: z.string(),
  decisionWindowOpen: z.boolean().optional(),
  allowUpgrade: z.boolean().optional(),
});
export type Round = z.infer<typeof roundSchema>;

export const collegeSchema = z.object({
  _id: z.string(),
  code: z.string().optional(),
  collegeCode: z.string().optional(),
  name: z.string(),
  type: z.string().optional(),
  location: z.string().optional(),
});
export type College = z.infer<typeof collegeSchema>;

export const branchSchema = z.object({
  _id: z.string(),
  code: z.string().optional(),
  programCode: z.string().optional(),
  name: z.string(),
  college: z.string().optional(),
});
export type Branch = z.infer<typeof branchSchema>;

export const seatPoolSchema = z.object({
  _id: z.string(),
  academicYear: z.number(),
  college: z.union([z.string(), collegeSchema]),
  branch: z.union([z.string(), branchSchema]),
  category: z.string(),
  totalSeats: z.number(),
  availableSeats: z.number().optional(),
  heldSeats: z.number().optional(),
  occupiedSeats: z.number().optional(),
});
export type SeatPool = z.infer<typeof seatPoolSchema>;

export const preferenceChoiceSchema = z.object({
  college: z.string(),
  branch: z.string(),
  collegeName: z.string().optional(),
  branchName: z.string().optional(),
});
export type PreferenceChoice = z.infer<typeof preferenceChoiceSchema>;

export const preferencesDocSchema = z.object({
  __v: z.number(),
  locked: z.boolean().optional(),
  choices: z.array(preferenceChoiceSchema),
});
export type PreferencesDoc = z.infer<typeof preferencesDocSchema>;

export const allocationSchema = z.object({
  _id: z.string(),
  roundId: z.string().optional(),
  roundNumber: z.number().optional(),
  outcome: z.string(),
  reason: z.string().optional(),
  collegeName: z.string().optional(),
  branchName: z.string().optional(),
  category: z.string().optional(),
  decision: z.enum(['ACCEPT', 'RELEASE', 'REQUEST_UPGRADE']).optional(),
});
export type Allocation = z.infer<typeof allocationSchema>;

export const auditEventSchema = z.object({
  _id: z.string(),
  action: z.string(),
  actorRole: z.string().optional(),
  createdAt: z.string(),
  requestId: z.string().optional(),
  details: z.record(z.unknown()).optional(),
});
export type AuditEvent = z.infer<typeof auditEventSchema>;

export const reconciliationSchema = z.object({
  consistent: z.boolean().optional(),
  capacities: z
    .array(
      z.object({
        pool: z.string(),
        total: z.number(),
        available: z.number(),
        held: z.number(),
      }),
    )
    .default([]),
  issues: z.array(z.unknown()).default([]),
});
export type ReconciliationReport = z.infer<typeof reconciliationSchema>;
