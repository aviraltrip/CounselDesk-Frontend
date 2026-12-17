import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { adminApi } from '../../api/admin';
import { DataTable } from '../../components/DataTable';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeleton } from '../../components/Skeletons';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateTime } from '../../lib/format';

const DEFAULT_YEAR = new Date().getFullYear();

export const AdminAudit: React.FC = () => {
  const [page, setPage] = useState(1);

  const reconQ = useQuery({
    queryKey: ['admin', 'reconciliation', DEFAULT_YEAR],
    queryFn: () => adminApi.reconciliation(DEFAULT_YEAR),
  });

  const auditQ = useQuery({
    queryKey: ['admin', 'audit-events', DEFAULT_YEAR, page],
    queryFn: () => adminApi.auditEvents(DEFAULT_YEAR, page, 25),
  });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-ink">Reconciliation &amp; Audit Trail</h1>

      <section className="rounded-[8px] border border-ink/15 bg-paper p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-ink">Read-only Seat Reconciliation ({DEFAULT_YEAR})</h2>
          <button
            type="button"
            onClick={() => reconQ.refetch()}
            className="rounded-[6px] border border-ink/25 bg-paper px-3 py-1.5 text-xs font-semibold hover:bg-mist-50"
          >
            Re-run check
          </button>
        </div>
        {reconQ.isLoading && <CardSkeleton lines={2} />}
        {reconQ.isError && <ErrorState message={reconQ.error.message} />}
        {reconQ.data && (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-[6px] bg-canvas p-3">
              <p className="text-xs text-ink-3">Capacity Mismatches</p>
              <p className="text-xl font-bold tabular-nums">{reconQ.data.capacityMismatches.length}</p>
            </div>
            <div className="rounded-[6px] bg-canvas p-3">
              <p className="text-xs text-ink-3">Missing Pools</p>
              <p className="text-xl font-bold tabular-nums">{reconQ.data.missingPools.length}</p>
            </div>
            <div className="rounded-[6px] bg-canvas p-3">
              <p className="text-xs text-ink-3">Holding Mismatches</p>
              <p className="text-xl font-bold tabular-nums">{reconQ.data.holdingMismatches.length}</p>
            </div>
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Audit Events</h2>
        {auditQ.isError && <ErrorState message={auditQ.error.message} />}
        <DataTable
          isLoading={auditQ.isLoading}
          data={auditQ.data?.items ?? []}
          page={page}
          hasMore={auditQ.data?.hasMore}
          onPageChange={setPage}
          emptyTitle="No audit events recorded"
          columns={[
            { header: 'Timestamp', cell: ({ row }) => formatDateTime(row.original.createdAt) },
            { header: 'Action', accessorKey: 'action' },
            {
              header: 'Actor Role',
              cell: ({ row }) =>
                row.original.actorRole ? <StatusBadge status={row.original.actorRole} /> : '—',
            },
            {
              header: 'Request ID',
              cell: ({ row }) => <span className="font-mono text-xs">{row.original.requestId ?? '—'}</span>,
            },
          ]}
        />
      </section>
    </div>
  );
};
