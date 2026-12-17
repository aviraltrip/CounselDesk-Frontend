import { config } from '../config.js';
import { GatewayError } from '../lib/envelope.js';
import { fetchUpstream } from '../lib/http.js';

export interface E3SeatPool {
  poolId: string;
  seatMatrixId: string;
  collegeCode: string;
  branchCode: string;
  category: string;
  availableSeats: number;
}

export interface E3StudentInput {
  studentId: string;
  e1StudentId: string;
  rank: number;
  dateOfBirth: string;
  verified: boolean;
  withdrawn: boolean;
  currentPoolId?: string;
  upgradeRequested: boolean;
  preferencesLocked: boolean;
  preferences: string[];
}

export interface E3RoundSnapshot {
  snapshotId: string;
  academicYear: number;
  round: number;
  roundId: string;
  seatPools: E3SeatPool[];
  students: E3StudentInput[];
  idMap: {
    roundNumberToId: Record<number, string>;
    studentCodeToId: Record<string, string>;
    poolIdToSeatMatrixId: Record<string, string>;
  };
}

interface E1Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  hasMore: boolean;
}

interface E1SeatPoolDoc {
  _id: string;
  college?: { code?: string; _id?: string } | string;
  branch?: { code?: string; _id?: string } | string;
  category: string;
  totalSeats: number;
  heldSeats?: number;
  occupiedSeats?: number;
}

interface E1PendingStudentDoc {
  _id: string;
  studentCode?: string;
  rank: number;
  dateOfBirth: string;
  verificationStatus: string;
  withdrawn?: boolean;
  currentPoolId?: string;
  upgradeRequested?: boolean;
  preferencesLocked?: boolean;
  preferences?: Array<{ poolId?: string; college?: string; branch?: string }>;
}

/**
 * Builds the E3 planner snapshot from authoritative E1 data without inferring
 * missing fields. Uses INTERNAL_API_TOKEN for pending-students and public/admin
 * E1 endpoints for seat pools.
 */
export async function buildRoundSnapshot(opts: {
  roundId: string;
  roundNumber: number;
  academicYear: number;
  requestId: string;
}): Promise<E3RoundSnapshot> {
  const { roundId, roundNumber, academicYear, requestId } = opts;

  const poolsPage = await fetchUpstream<E1Paginated<E1SeatPoolDoc>>(
    `${config.E1_BASE_URL}/api/v1/seat-pools?academicYear=${academicYear}&limit=100`,
    { requestId, upstream: 'e1' },
  );

  const poolIdToSeatMatrixId: Record<string, string> = {};
  const seatPools: E3SeatPool[] = (poolsPage.items ?? []).map((p) => {
    const collegeCode = typeof p.college === 'object' ? (p.college?.code ?? String(p.college?._id ?? '')) : String(p.college ?? '');
    const branchCode = typeof p.branch === 'object' ? (p.branch?.code ?? String(p.branch?._id ?? '')) : String(p.branch ?? '');
    const poolId = `${collegeCode}:${branchCode}:${p.category}`;
    poolIdToSeatMatrixId[poolId] = p._id;
    const held = (p.heldSeats ?? 0) + (p.occupiedSeats ?? 0);
    return {
      poolId,
      seatMatrixId: p._id,
      collegeCode,
      branchCode,
      category: p.category,
      availableSeats: Math.max(0, p.totalSeats - held),
    };
  });

  const students: E3StudentInput[] = [];
  const studentCodeToId: Record<string, string> = {};
  let afterRank = 0;
  let hasMore = true;

  while (hasMore) {
    const page = await fetchUpstream<{
      items: E1PendingStudentDoc[];
      hasMore: boolean;
      nextAfterRank?: number;
    }>(
      `${config.E1_BASE_URL}/internal/v1/rounds/${encodeURIComponent(roundId)}/pending-students?afterRank=${afterRank}&limit=100`,
      {
        headers: { Authorization: `Bearer ${config.INTERNAL_API_TOKEN}` },
        requestId,
        upstream: 'e1',
      },
    );

    for (const s of page.items ?? []) {
      const code = s.studentCode ?? s._id;
      studentCodeToId[code] = s._id;
      students.push({
        studentId: code,
        e1StudentId: s._id,
        rank: s.rank,
        dateOfBirth: s.dateOfBirth,
        verified: s.verificationStatus === 'VERIFIED',
        withdrawn: Boolean(s.withdrawn),
        currentPoolId: s.currentPoolId,
        upgradeRequested: Boolean(s.upgradeRequested),
        preferencesLocked: Boolean(s.preferencesLocked),
        preferences: (s.preferences ?? []).map((pref) => pref.poolId ?? `${pref.college}:${pref.branch}`),
      });
    }

    hasMore = Boolean(page.hasMore);
    if (hasMore && page.nextAfterRank !== undefined) {
      afterRank = page.nextAfterRank;
    } else {
      hasMore = false;
    }
  }

  return {
    snapshotId: `snap-${academicYear}-r${roundNumber}-${Date.now()}`,
    academicYear,
    round: roundNumber,
    roundId,
    seatPools,
    students,
    idMap: {
      roundNumberToId: { [roundNumber]: roundId },
      studentCodeToId,
      poolIdToSeatMatrixId,
    },
  };
}

export async function loadSnapshotIntoE3(
  roundNumber: number,
  snapshot: E3RoundSnapshot,
  requestId: string,
): Promise<unknown> {
  if (roundNumber < 1 || roundNumber > 3) {
    throw new GatewayError({
      status: 400,
      code: 'INVALID_ROUND',
      message: 'Round number must be 1, 2, or 3',
      upstream: 'e4',
    });
  }

  return fetchUpstream(`${config.E3_BASE_URL}/api/v1/rounds/${roundNumber}/context`, {
    method: 'PUT',
    body: {
      snapshotId: snapshot.snapshotId,
      academicYear: snapshot.academicYear,
      round: snapshot.round,
      seatPools: snapshot.seatPools,
      students: snapshot.students,
    },
    timeoutMs: 60_000,
    requestId,
    upstream: 'e3',
  });
}
