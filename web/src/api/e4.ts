import { z } from 'zod';
import { apiFetch } from './client';
import { accountSchema, authSessionSchema } from './contracts/e1';

export const authApi = {
  studentLogin: (body: { academicYear: number; email: string; password: string }) =>
    apiFetch('/api/auth/students/login', authSessionSchema, { method: 'POST', bodyJson: body }),

  adminLogin: (body: { email: string; password: string }) =>
    apiFetch('/api/auth/admins/login', authSessionSchema, { method: 'POST', bodyJson: body }),

  refresh: () =>
    apiFetch('/api/auth/refresh', z.object({ account: accountSchema }), { method: 'POST' }),

  logout: () => apiFetch('/api/auth/logout', z.undefined(), { method: 'POST' }),

  me: () => apiFetch('/api/auth/me', accountSchema),
};
