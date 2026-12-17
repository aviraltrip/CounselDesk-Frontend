import crypto from 'node:crypto';
import { config } from '../config.js';
import { fetchUpstream } from '../lib/http.js';

export type AccountRole = 'STUDENT' | 'SUPER_ADMIN' | 'COUNSELLING_ADMIN' | 'AUDITOR';

export interface AccountIdentity {
  id: string;
  role: AccountRole;
  email?: string;
  name?: string;
  academicYear?: number;
  studentCode?: string;
  status?: string;
}

export interface SessionRecord {
  sid: string;
  csrfToken: string;
  accessToken: string;
  refreshToken: string;
  accessExpiresAt: string;
  refreshExpiresAt: string;
  account: AccountIdentity;
}

export interface LoginUpstreamResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  accessExpiresAt: string;
  refreshExpiresAt: string;
  account: AccountIdentity;
}

const sessions = new Map<string, SessionRecord>();
const inflightRefreshes = new Map<string, Promise<SessionRecord | null>>();

export function createSession(payload: LoginUpstreamResponse): SessionRecord {
  const sid = crypto.randomBytes(32).toString('hex');
  const csrfToken = crypto.randomBytes(24).toString('hex');
  const record: SessionRecord = {
    sid,
    csrfToken,
    accessToken: payload.accessToken,
    refreshToken: payload.refreshToken,
    accessExpiresAt: payload.accessExpiresAt,
    refreshExpiresAt: payload.refreshExpiresAt,
    account: payload.account,
  };
  sessions.set(sid, record);
  return record;
}

export function getSession(sid: string | undefined): SessionRecord | null {
  if (!sid) return null;
  return sessions.get(sid) ?? null;
}

export function deleteSession(sid: string | undefined): void {
  if (!sid) return;
  sessions.delete(sid);
  inflightRefreshes.delete(sid);
}

export function clearAllSessions(): void {
  sessions.clear();
  inflightRefreshes.clear();
}

/**
 * Serializes refresh calls per session so rotated E1 refresh tokens are never
 * reused concurrently (which would trigger E1 session revocation).
 */
export async function refreshSessionSingleFlight(
  sid: string,
  requestId: string,
): Promise<SessionRecord | null> {
  const existing = inflightRefreshes.get(sid);
  if (existing) {
    return existing;
  }

  const current = sessions.get(sid);
  if (!current) return null;

  const task = (async (): Promise<SessionRecord | null> => {
    try {
      const refreshed = await fetchUpstream<LoginUpstreamResponse>(
        `${config.E1_BASE_URL}/api/v1/auth/refresh`,
        {
          method: 'POST',
          body: { refreshToken: current.refreshToken },
          requestId,
          upstream: 'e1',
        },
      );
      const updated: SessionRecord = {
        ...current,
        accessToken: refreshed.accessToken,
        refreshToken: refreshed.refreshToken,
        accessExpiresAt: refreshed.accessExpiresAt,
        refreshExpiresAt: refreshed.refreshExpiresAt,
        account: refreshed.account ?? current.account,
      };
      sessions.set(sid, updated);
      return updated;
    } catch {
      sessions.delete(sid);
      return null;
    } finally {
      inflightRefreshes.delete(sid);
    }
  })();

  inflightRefreshes.set(sid, task);
  return task;
}
