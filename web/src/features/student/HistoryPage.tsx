import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { studentApi } from '../../api/student';
import { DataTable } from '../../components/DataTable';
import { ErrorState } from '../../components/ErrorState';
import { StatusBadge } from '../../components/StatusBadge';
import { formatOutcome, formatReason } from '../../lib/format';

export const HistoryPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['student', 'allocations', page],
    queryFn: () => studentApi.getAllocations(page, 25),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">Allocation History</h1>
      {q.isError && <ErrorState message={q.error.message} onRetry={() => q.refetch()} />}
      <DataTable
        isLoading={q.isLoading}
        data={q.data?.items ?? []}
        page={page}
        hasMore={q.data?.hasMore}
        onPageChange={setPage}
        emptyTitle="No published allocations yet"
        columns={[
          { header: 'Round', cell: ({ row }) => row.original.roundNumber ?? '—' },
          {
            header: 'Outcome',
            cell: ({ row }) => (
              <StatusBadge status={row.original.outcome} label={formatOutcome(row.original.outcome)} />
            ),
          },
          { header: 'College', cell: ({ row }) => row.original.collegeName ?? '—' },
          { header: 'Branch', cell: ({ row }) => row.original.branchName ?? '—' },
          { header: 'Decision', cell: ({ row }) => row.original.decision ?? '—' },
          { header: 'Reason', cell: ({ row }) => formatReason(row.original.reason) },
        ]}
      />
    </div>
  );
};
