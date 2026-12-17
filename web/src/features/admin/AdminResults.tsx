import React, { useMemo, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { adminApi } from '../../api/admin';
import { catalogueApi } from '../../api/student';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DataTable } from '../../components/DataTable';
import { ErrorState } from '../../components/ErrorState';
import { StatusBadge } from '../../components/StatusBadge';
import { formatOutcome, formatReason } from '../../lib/format';

const DEFAULT_YEAR = new Date().getFullYear();

export const AdminResults: React.FC = () => {
  const { n } = useParams();
  const roundNum = Number(n ?? 1);
  const qc = useQueryClient();
  const [page, setPage] = useState(1);
  const [outcomeFilter, setOutcomeFilter] = useState('ALL');
  const [selectedStudent, setSelectedStudent] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishErr, setPublishErr] = useState<string | null>(null);

  const roundsQ = useQuery({
    queryKey: ['catalogue', 'rounds', DEFAULT_YEAR],
    queryFn: () => catalogueApi.rounds(DEFAULT_YEAR),
  });
  const e1Round = roundsQ.data?.items.find((r) => r.roundNumber === roundNum);

  const e2StatusQ = useQuery({
    queryKey: ['admin', 'e2', 'round', roundNum],
    queryFn: () => adminApi.e2RoundStatus(roundNum),
  });

  const resultsQ = useQuery({
    queryKey: ['admin', 'e2', 'results', roundNum, page],
    queryFn: () => adminApi.e2Results(roundNum, page, 25),
  });

  const proposalQ = useQuery({
    queryKey: ['admin', 'e3', 'proposal', roundNum, selectedStudent],
    enabled: Boolean(selectedStudent),
    queryFn: () => adminApi.e3Proposal(roundNum, selectedStudent!),
  });

  const publishMut = useMutation({
    mutationFn: () => adminApi.transitionRound(e1Round!._id, 'PUBLISHED'),
    onSuccess: () => {
      setPublishOpen(false);
      setPublishErr(null);
      qc.invalidateQueries({ queryKey: ['catalogue', 'rounds'] });
    },
    onError: (e) => {
      setPublishOpen(false);
      setPublishErr(e instanceof Error ? e.message : 'Failed to publish round');
    },
  });

  const filteredItems = useMemo(() => {
    const items = resultsQ.data?.items ?? [];
    if (outcomeFilter === 'ALL') return items;
    return items.filter((i) => i.outcome === outcomeFilter);
  }, [resultsQ.data?.items, outcomeFilter]);

  const canPublish =
    e1Round?.status === 'COMPLETED' && (e2StatusQ.data?.failed ?? 0) === 0;

  const chartData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of resultsQ.data?.items ?? []) {
      counts[item.outcome] = (counts[item.outcome] ?? 0) + 1;
    }
    return Object.entries(counts).map(([outcome, count]) => ({ outcome, count }));
  }, [resultsQ.data?.items]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold text-ink">Round {roundNum} Results &amp; E3 Explainability</h1>
          {e1Round && <StatusBadge status={e1Round.status} />}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by outcome"
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="rounded-[6px] border border-ink/25 bg-paper px-3 py-2 text-sm"
          >
            <option value="ALL">All outcomes</option>
            <option value="ALLOTTED">Allotted</option>
            <option value="UPGRADED">Upgraded</option>
            <option value="RETAINED">Retained</option>
            <option value="UNALLOCATED">Unallocated</option>
            <option value="SKIPPED">Skipped</option>
          </select>

          <button
            type="button"
            disabled={!canPublish || publishMut.isPending}
            onClick={() => setPublishOpen(true)}
            className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-40"
          >
            Publish Round
          </button>
        </div>
      </div>

      {publishErr && <ErrorState message={publishErr} />}
      {resultsQ.isError && <ErrorState message={resultsQ.error.message} onRetry={() => resultsQ.refetch()} />}

      {chartData.length > 0 && (
        <div className="rounded-[8px] border border-ink/15 bg-paper p-5">
          <h2 className="mb-3 text-sm font-bold uppercase tracking-wide text-ink-3">
            Outcome Breakdown (Current Page)
          </h2>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="outcome" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#6aa6da" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      <DataTable
        isLoading={resultsQ.isLoading}
        data={filteredItems}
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

      <ConfirmDialog
        open={publishOpen}
        busy={publishMut.isPending}
        title={`Publish Round ${roundNum} results?`}
        description="Once published, students can view their round outcomes and submit seat decisions."
        confirmLabel="Publish now"
        onConfirm={() => publishMut.mutate()}
        onCancel={() => setPublishOpen(false)}
      />
    </div>
  );
};
