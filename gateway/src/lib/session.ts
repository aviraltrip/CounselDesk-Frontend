import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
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

function storePath(): string | null {
  if (config.SESSION_STORE_PATH) return config.SESSION_STORE_PATH;
  if (config.NODE_ENV === 'test') return null;
  return path.resolve(process.cwd(), '.sessions.json');
}

function loadFromDisk(): void {
  const file = storePath();
  if (!file || !fs.existsSync(file)) return;
  try {
    const raw = JSON.parse(fs.readFileSync(file, 'utf8')) as Record<string, SessionRecord>;
    const now = Date.now();
    for (const [sid, rec] of Object.entries(raw)) {
      const exp = Date.parse(rec.refreshExpiresAt);
      if (Number.isNaN(exp) || exp > now) {
        sessions.set(sid, rec);
      }
    }
  } catch {
    // Ignore corrupt cache file on boot
  }
}

function persistToDisk(): void {
  const file = storePath();
  if (!file) return;
  try {
    fs.writeFileSync(file, JSON.stringify(Object.fromEntries(sessions.entries())), 'utf8');
  } catch {
    // Non-fatal in read-only environments
  }
}

loadFromDisk();

export function reloadSessionsFromDisk(customPath?: string): void {
  sessions.clear();
  if (customPath) {
    try {
      const raw = JSON.parse(fs.readFileSync(customPath, 'utf8')) as Record<string, SessionRecord>;
      for (const [sid, rec] of Object.entries(raw)) {
        sessions.set(sid, rec);
      }
    } catch {
      // Ignore
    }
    return;
  }
  loadFromDisk();
}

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
  persistToDisk();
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
  persistToDisk();
}

export function clearAllSessions(): void {
  sessions.clear();
  inflightRefreshes.clear();
  persistToDisk();
}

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
      persistToDisk();
      return updated;
    } catch {
      sessions.delete(sid);
      persistToDisk();
      return null;
    } finally {
      inflightRefreshes.delete(sid);
    }
  })();

  inflightRefreshes.set(sid, task);
  return task;
}
