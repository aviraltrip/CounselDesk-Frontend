import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/DataTable';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeleton } from '../../components/Skeletons';
import { StatusBadge } from '../../components/StatusBadge';

export const AdminMonitor: React.FC = () => {
  const { n } = useParams();
  const roundNum = Number(n ?? 1);
  const qc = useQueryClient();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [tabVisible, setTabVisible] = useState(() => document.visibilityState === 'visible');

  useEffect(() => {
    const onVis = () => setTabVisible(document.visibilityState === 'visible');
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, []);

  const statusQ = useQuery({
    queryKey: ['admin', 'e2', 'round', roundNum],
    queryFn: () => adminApi.e2RoundStatus(roundNum),
    refetchInterval: (q) => {
      const state = q.state.data?.state;
      if (!tabVisible) return false;
      return state === 'RUNNING' ? 1500 : false;
    },
  });

  const failedQ = useQuery({
    queryKey: ['admin', 'e2', 'failed'],
    queryFn: () => adminApi.e2FailedJobs(),
  });

  const cancelMut = useMutation({
    mutationFn: () => adminApi.cancelRound(roundNum),
    onSuccess: () => {
      setCancelOpen(false);
      qc.invalidateQueries({ queryKey: ['admin', 'e2', 'round', roundNum] });
    },
  });

  const d = statusQ.data;
  const pct = d && d.total > 0 ? Math.round((d.processed / d.total) * 100) : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-ink">Round {roundNum} Live Monitor</h1>
          {d && <StatusBadge status={d.state} />}
        </div>
        {d?.state === 'RUNNING' && (
          <button
            type="button"
            onClick={() => setCancelOpen(true)}
            className="rounded-[6px] border border-bad bg-bad-50 px-4 py-2 text-sm font-semibold text-bad"
          >
            Cancel Round
          </button>
        )}
      </div>

      {statusQ.isLoading && <CardSkeleton lines={3} />}
      {statusQ.isError && <ErrorState message={statusQ.error.message} onRetry={() => statusQ.refetch()} />}

      {d && (
        <div className="rounded-[8px] border border-ink/15 bg-paper p-6 space-y-5">
          <div>
            <div className="flex justify-between text-xs font-semibold text-ink-3 tabular-nums">
              <span>Progress: {d.processed} / {d.total}</span>
              <span>{pct}%</span>
            </div>
            <div className="mt-2 h-3 w-full overflow-hidden rounded-full bg-mist-50">
              <div className="h-full bg-cornflower transition-[width]" style={{ width: `${pct}%` }} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div className="rounded-[6px] bg-canvas p-3">
              <p className="text-xs text-ink-3">Allotted</p>
              <p className="text-xl font-bold tabular-nums text-ok">{d.allotted}</p>
            </div>
            <div className="rounded-[6px] bg-canvas p-3">
              <p className="text-xs text-ink-3">Unallocated</p>
              <p className="text-xl font-bold tabular-nums text-warn">{d.unallocated}</p>
            </div>
            <div className="rounded-[6px] bg-canvas p-3">
              <p className="text-xs text-ink-3">Failed</p>
              <p className="text-xl font-bold tabular-nums text-bad">{d.failed}</p>
            </div>
            <div className="rounded-[6px] bg-canvas p-3">
              <p className="text-xs text-ink-3">Queue Depth</p>
              <p className="text-xl font-bold tabular-nums text-ink">{d.queueDepth}</p>
            </div>
          </div>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Failed Jobs Registry</h2>
        <DataTable
          isLoading={failedQ.isLoading}
          data={(failedQ.data ?? []).filter((j) => j.round === roundNum)}
          emptyTitle="No permanent job failures"
          columns={[
            { header: 'Student ID', accessorKey: 'studentId' },
            { header: 'Attempts', accessorKey: 'attempts' },
            { header: 'Error', accessorKey: 'error' },
          ]}
        />
      </section>

      <ConfirmDialog
        open={cancelOpen}
        danger
        busy={cancelMut.isPending}
        title={`Cancel Round ${roundNum}?`}
        description="In-flight worker jobs will drain cleanly and remaining queued items will be cancelled."
        confirmLabel="Cancel allocation"
        onConfirm={() => cancelMut.mutate()}
        onCancel={() => setCancelOpen(false)}
      />
    </div>
  );
};
