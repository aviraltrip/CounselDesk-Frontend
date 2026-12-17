import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { adminApi } from '../../api/admin';
import { DataTable } from '../../components/DataTable';
import { ErrorState } from '../../components/ErrorState';
import { StatusBadge } from '../../components/StatusBadge';
import { formatOutcome, formatReason } from '../../lib/format';

export const AdminResults: React.FC = () => {
  const { n } = useParams();
  const roundNum = Number(n ?? 1);
  const [page, setPage] = useState(1);
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);

  const resultsQ = useQuery({
    queryKey: ['admin', 'e2', 'results', roundNum, page],
    queryFn: () => adminApi.e2Results(roundNum, page, 25),
  });

  const proposalQ = useQuery({
    queryKey: ['admin', 'e3', 'proposal', roundNum, selectedStudent],
    enabled: Boolean(selectedStudent),
    queryFn: () => adminApi.e3Proposal(roundNum, selectedStudent!),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">Round {roundNum} Results &amp; E3 Explainability</h1>
      {resultsQ.isError && <ErrorState message={resultsQ.error.message} onRetry={() => resultsQ.refetch()} />}

      <DataTable
        isLoading={resultsQ.isLoading}
        data={resultsQ.data?.items ?? []}
        page={page}
        hasMore={resultsQ.data?.hasMore}
        onPageChange={setPage}
        emptyTitle="No results recorded yet"
        columns={[
          { header: 'Student ID', accessorKey: 'studentId' },
          {
            header: 'Outcome',
            cell: ({ row }) => (
              <StatusBadge status={row.original.outcome} label={formatOutcome(row.original.outcome)} />
            ),
          },
          { header: 'Pool', cell: ({ row }) => row.original.poolId ?? '—' },
          {
            header: 'Explainability',
            cell: ({ row }) => (
              <button
                type="button"
                onClick={() => setSelectedStudent(row.original.studentId)}
                className="link text-xs font-semibold"
              >
                Inspect E3 proposal
              </button>
            ),
          },
        ]}
      />

      {selectedStudent && (
        <div className="rounded-[8px] border border-ink/15 bg-mist p-5 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-mist-ink">
              E3 Proposal for {selectedStudent}
            </h2>
            <button
              type="button"
              onClick={() => setSelectedStudent(null)}
              className="text-xs font-semibold text-ink-2 hover:text-ink"
            >
              Close
            </button>
          </div>
          {proposalQ.isLoading && <p className="text-xs text-ink-3">Loading E3 proposal…</p>}
          {proposalQ.isError && <ErrorState message={proposalQ.error.message} />}
          {proposalQ.data && (
            <div className="grid gap-3 text-sm sm:grid-cols-3">
              <div>
                <span className="text-xs text-ink-3">Outcome</span>
                <p className="font-semibold">{proposalQ.data.outcome}</p>
              </div>
              <div>
                <span className="text-xs text-ink-3">Proposed Pool</span>
                <p className="font-mono font-semibold">{proposalQ.data.poolId || 'None'}</p>
              </div>
              <div>
                <span className="text-xs text-ink-3">Reason</span>
                <p>{formatReason(proposalQ.data.reason)}</p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
