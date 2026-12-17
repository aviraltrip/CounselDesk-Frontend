import { apiFetch } from './client';
import { paginatedSchema } from './contracts/common';
import {
  allocationSchema,
  branchSchema,
  collegeSchema,
  preferencesDocSchema,
  roundSchema,
  seatPoolSchema,
} from './contracts/e1';

export const catalogueApi = {
  colleges: (params?: { academicYear?: number; type?: string; location?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams();
    if (params?.academicYear) qs.set('academicYear', String(params.academicYear));
    if (params?.type) qs.set('type', params.type);
    if (params?.location) qs.set('location', params.location);
    if (params?.page) qs.set('page', String(params.page));
    if (params?.limit) qs.set('limit', String(params.limit));
    return apiFetch(`/api/catalogue/colleges?${qs.toString()}`, paginatedSchema(collegeSchema));
  },

  college: (collegeId: string) =>
    apiFetch(`/api/catalogue/colleges/${encodeURIComponent(collegeId)}`, collegeSchema),

  branches: (collegeId: string, page = 1, limit = 50) =>
    apiFetch(
      `/api/catalogue/colleges/${encodeURIComponent(collegeId)}/branches?page=${page}&limit=${limit}`,
      paginatedSchema(branchSchema),
    ),

  seatPools: (params: { academicYear: number; college?: string; branch?: string; category?: string; page?: number; limit?: number }) => {
    const qs = new URLSearchParams({ academicYear: String(params.academicYear) });
    if (params.college) qs.set('college', params.college);
    if (params.branch) qs.set('branch', params.branch);
    if (params.category) qs.set('category', params.category);
    if (params.page) qs.set('page', String(params.page));
    if (params.limit) qs.set('limit', String(params.limit));
    return apiFetch(`/api/catalogue/seat-pools?${qs.toString()}`, paginatedSchema(seatPoolSchema));
  },

  rounds: (academicYear: number, page = 1, limit = 25) =>
    apiFetch(
      `/api/catalogue/rounds?academicYear=${academicYear}&page=${page}&limit=${limit}`,
      paginatedSchema(roundSchema),
    ),
};

export const studentApi = {
  getPreferences: (roundId: string) =>
    apiFetch(`/api/student/rounds/${encodeURIComponent(roundId)}/preferences`, preferencesDocSchema),

  savePreferences: (
    roundId: string,
    body: { choices: Array<{ college: string; branch: string }>; expectedVersion?: number },
  ) =>
    apiFetch(`/api/student/rounds/${encodeURIComponent(roundId)}/preferences`, preferencesDocSchema, {
      method: 'PUT',
      bodyJson: body,
    }),

  lockPreferences: (roundId: string) =>
    apiFetch(`/api/student/rounds/${encodeURIComponent(roundId)}/preferences/lock`, preferencesDocSchema, {
      method: 'POST',
    }),

  getResult: (roundId: string) =>
    apiFetch(`/api/student/rounds/${encodeURIComponent(roundId)}/result`, allocationSchema),

  getAllocations: (page = 1, limit = 25) =>
    apiFetch(`/api/student/allocations?page=${page}&limit=${limit}`, paginatedSchema(allocationSchema)),

  submitDecision: (
    allocationId: string,
    body: { roundId: string; action: 'ACCEPT' | 'RELEASE' | 'REQUEST_UPGRADE' },
  ) =>
    apiFetch(
      `/api/student/allocations/${encodeURIComponent(allocationId)}/decisions`,
      allocationSchema,
      { method: 'POST', bodyJson: body },
    ),
};
