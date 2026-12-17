import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import { E1RoundStatus } from '../../api/contracts/e1';
import { catalogueApi } from '../../api/student';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeleton } from '../../components/Skeletons';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateTime } from '../../lib/format';

const DEFAULT_YEAR = new Date().getFullYear();

const NEXT_STATUS: Partial<Record<E1RoundStatus, E1RoundStatus>> = {
  DRAFT: 'OPEN',
  OPEN: 'LOCKED',
  LOCKED: 'PROCESSING',
  PROCESSING: 'COMPLETED',
  COMPLETED: 'PUBLISHED',
};

export const AdminRounds: React.FC = () => {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const roundsQ = useQuery({
    queryKey: ['catalogue', 'rounds', DEFAULT_YEAR],
    queryFn: () => catalogueApi.rounds(DEFAULT_YEAR),
  });
  const healthQ = useQuery({
    queryKey: ['admin', 'health'],
    queryFn: () => adminApi.engineHealth(),
  });

  const transitionMut = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => adminApi.transitionRound(id, status),
    onSuccess: () => {
      setErrMsg(null);
      qc.invalidateQueries({ queryKey: ['catalogue', 'rounds'] });
    },
    onError: (e) => setErrMsg(e instanceof Error ? e.message : 'Transition failed'),
  });

  const startMut = useMutation({
    mutationFn: ({ n, roundId }: { n: number; roundId: string }) =>
      adminApi.prepareAndStartRound(n, { roundId, academicYear: DEFAULT_YEAR }),
    onSuccess: (_data, vars) => {
      setErrMsg(null);
      navigate(`/admin/monitor/${vars.n}`);
    },
    onError: (e) => setErrMsg(e instanceof Error ? e.message : 'Failed to start allocation'),
  });

  const allHealthy = Boolean(healthQ.data?.e1.ok && healthQ.data?.e2.ok && healthQ.data?.e3.ok);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">Rounds &amp; Run Allocation Wizard</h1>
      {errMsg && <ErrorState message={errMsg} />}
      {roundsQ.isLoading && <CardSkeleton lines={4} />}
      {roundsQ.isError && <ErrorState message={roundsQ.error.message} onRetry={() => roundsQ.refetch()} />}

      <div className="space-y-4">
        {(roundsQ.data?.items ?? []).map((r) => {
          const next = NEXT_STATUS[r.status];
          const canStart = r.status === 'LOCKED' && allHealthy;
          return (
            <div key={r._id} className="rounded-[8px] border border-ink/15 bg-paper p-5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-3">
                    <h2 className="text-lg font-bold text-ink">
                      Round {r.roundNumber}: {r.name}
                    </h2>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 text-xs text-ink-3">
                    Opens {formatDateTime(r.startDate)} · Deadline {formatDateTime(r.preferenceDeadline)}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {next && (
                    <button
                      type="button"
                      disabled={transitionMut.isPending}
                      onClick={() => transitionMut.mutate({ id: r._id, status: next })}
                      className="rounded-[6px] border border-ink/25 bg-paper px-3.5 py-2 text-xs font-semibold text-ink hover:bg-mist-50 disabled:opacity-40"
                    >
                      Advance to {next}
                    </button>
                  )}
                  {r.status === 'LOCKED' && (
                    <button
                      type="button"
                      disabled={!canStart || startMut.isPending}
                      onClick={() => startMut.mutate({ n: r.roundNumber, roundId: r._id })}
                      className="rounded-[6px] bg-ink px-4 py-2 text-xs font-semibold text-canvas hover:bg-ink-2 disabled:opacity-40"
                    >
                      {startMut.isPending ? 'Loading E3 & Starting…' : 'Load E3 Snapshot & Run E2'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
