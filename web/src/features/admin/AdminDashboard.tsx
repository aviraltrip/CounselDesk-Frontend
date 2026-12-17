import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import { catalogueApi } from '../../api/student';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeleton } from '../../components/Skeletons';
import { StatusBadge } from '../../components/StatusBadge';

const DEFAULT_YEAR = new Date().getFullYear();

export const AdminDashboard: React.FC = () => {
  const healthQ = useQuery({
    queryKey: ['admin', 'health'],
    queryFn: () => adminApi.engineHealth(),
    refetchInterval: 30_000,
  });
  const e1RoundsQ = useQuery({
    queryKey: ['catalogue', 'rounds', DEFAULT_YEAR],
    queryFn: () => catalogueApi.rounds(DEFAULT_YEAR),
  });
  const e2RoundsQ = useQuery({
    queryKey: ['admin', 'e2', 'rounds'],
    queryFn: () => adminApi.e2Rounds(),
  });
  const failedQ = useQuery({
    queryKey: ['admin', 'e2', 'failed'],
    queryFn: () => adminApi.e2FailedJobs(),
  });

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">Admin Pipeline Dashboard</h1>
        <Link
          to="/admin/rounds"
          className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2"
        >
          Manage Rounds &amp; Run
        </Link>
      </div>

      <section className="rounded-[8px] border border-ink/15 bg-paper p-5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-ink-3">Engine Health</h2>
        {healthQ.isLoading && <p className="mt-2 text-xs text-ink-3">Checking E1, E2, and E3 (Render services may take up to 45s to wake from cold start)…</p>}
        {healthQ.isError && <ErrorState message={healthQ.error.message} onRetry={() => healthQ.refetch()} />}
        {healthQ.data && (
          <div className="mt-3 grid gap-4 sm:grid-cols-3">
            {(['e1', 'e2', 'e3'] as const).map((k) => {
              const entry = healthQ.data[k];
              return (
                <div key={k} className="flex items-center justify-between rounded-[6px] border border-rule p-3">
                  <span className="font-mono text-sm font-bold uppercase">{k}</span>
                  <StatusBadge status={entry.ok ? 'VERIFIED' : 'FAILED'} label={entry.ok ? 'Healthy' : 'Unavailable'} />
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Rounds 1–3 Pipeline (E1 + E2)</h2>
        {(e1RoundsQ.isLoading || e2RoundsQ.isLoading) && <CardSkeleton lines={3} />}
        {e1RoundsQ.isError && <ErrorState message={e1RoundsQ.error.message} />}
        {e2RoundsQ.isError && <ErrorState message={e2RoundsQ.error.message} />}
        <div className="grid gap-4 md:grid-cols-3">
          {[1, 2, 3].map((n) => {
            const e1r = e1RoundsQ.data?.items.find((r) => r.roundNumber === n);
            const e2r = e2RoundsQ.data?.find((r) => r.round === n);
            return (
              <div key={n} className="rounded-[8px] border border-ink/15 bg-paper p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-ink">Round {n}</span>
                  {e1r && <StatusBadge status={e1r.status} />}
                </div>
                <div className="text-xs text-ink-3 space-y-1">
                  <p>E1: {e1r ? e1r.name : 'Not created'}</p>
                  <p>
                    E2 Worker: <StatusBadge status={e2r?.state ?? 'NOT_STARTED'} />
                  </p>
                  {e2r && e2r.total > 0 && (
                    <p className="tabular-nums">
                      Processed {e2r.processed}/{e2r.total} (Failed: {e2r.failed})
                    </p>
                  )}
                </div>
                <div className="flex gap-3 pt-1 text-xs font-semibold">
                  <Link to={`/admin/monitor/${n}`} className="link">Live monitor</Link>
                  <Link to={`/admin/results/${n}`} className="link">Results</Link>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {failedQ.data && failedQ.data.length > 0 && (
        <ErrorState
          title={`${failedQ.data.length} failed allocation job(s)`}
          message="Some student jobs exhausted retries in E2. Inspect the live monitor failed-jobs panel."
        />
      )}
    </div>
  );
};
