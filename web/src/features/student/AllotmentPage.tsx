import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Allocation } from '../../api/contracts/e1';
import { catalogueApi, studentApi } from '../../api/student';
import { useAuth } from '../../app/AuthContext';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeleton } from '../../components/Skeletons';
import { StatusBadge } from '../../components/StatusBadge';
import { formatOutcome, formatReason } from '../../lib/format';

type DecisionAction = 'ACCEPT' | 'RELEASE' | 'REQUEST_UPGRADE';

const AllotmentDetailCard: React.FC<{
  res: Allocation;
  canDecide: boolean;
  allowUpgrade: boolean;
  onSelectAction: (action: DecisionAction) => void;
}> = ({ res, canDecide, allowUpgrade, onSelectAction }) => (
  <div className="space-y-4 rounded-[8px] border border-ink/15 bg-paper p-6">
    <div className="grid gap-4 sm:grid-cols-3">
      <div>
        <p className="text-xs font-semibold uppercase text-ink-3">Institution</p>
        <p className="mt-1 font-semibold text-ink">{res.collegeName ?? 'Unallocated'}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase text-ink-3">Branch</p>
        <p className="mt-1 font-semibold text-ink">{res.branchName ?? '—'}</p>
      </div>
      <div>
        <p className="text-xs font-semibold uppercase text-ink-3">Category</p>
        <p className="mt-1 font-semibold text-ink">{res.category ?? '—'}</p>
      </div>
    </div>

    <div className="border-t border-rule pt-4">
      <p className="text-xs font-semibold uppercase text-ink-3">Outcome Explanation</p>
      <p className="mt-1 text-sm text-ink-2">{formatReason(res.reason)}</p>
    </div>

    {res.decision && (
      <div className="rounded-[6px] bg-ok-50 px-4 py-3 text-sm font-semibold text-ok">
        Submitted decision: {res.decision}
      </div>
    )}

    {canDecide && (
      <div className="space-y-3 border-t border-rule pt-4">
        <p className="text-xs text-ink-3">
          Requesting an upgrade retains your current seat until a higher-preference seat is allotted in a later round.
        </p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onSelectAction('ACCEPT')}
            className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2"
          >
            Accept &amp; Freeze
          </button>
          <button
            type="button"
            disabled={!allowUpgrade}
            onClick={() => onSelectAction('REQUEST_UPGRADE')}
            className="rounded-[6px] border border-ink/25 bg-paper px-4 py-2 text-sm font-semibold text-ink hover:bg-mist-50 disabled:opacity-40"
          >
            Request Upgrade
          </button>
          <button
            type="button"
            onClick={() => onSelectAction('RELEASE')}
            className="rounded-[6px] border border-bad bg-bad-50 px-4 py-2 text-sm font-semibold text-bad hover:opacity-90"
          >
            Release Seat
          </button>
        </div>
      </div>
    )}
  </div>
);

export const AllotmentPage: React.FC = () => {
  const { account } = useAuth();
  const qc = useQueryClient();
  const year = account?.academicYear ?? new Date().getFullYear();

  const roundsQ = useQuery({
    queryKey: ['catalogue', 'rounds', year],
    queryFn: () => catalogueApi.rounds(year),
  });

  const publishedRound = [...(roundsQ.data?.items ?? [])]
    .reverse()
    .find((r) => r.status === 'PUBLISHED');
  const activeRound = publishedRound ?? roundsQ.data?.items[0];
  const isPublished = activeRound?.status === 'PUBLISHED';

  const resultQ = useQuery({
    queryKey: ['student', 'result', activeRound?._id],
    enabled: Boolean(activeRound?._id && isPublished),
    queryFn: () => studentApi.getResult(activeRound!._id),
  });

  const [pendingAction, setPendingAction] = useState<DecisionAction | null>(null);
  const [actionErr, setActionErr] = useState<string | null>(null);

  const decisionMut = useMutation({
    mutationFn: (action: DecisionAction) =>
      studentApi.submitDecision(resultQ.data!._id, {
        roundId: activeRound!._id,
        action,
      }),
    onSuccess: () => {
      setPendingAction(null);
      setActionErr(null);
      qc.invalidateQueries({ queryKey: ['student', 'result', activeRound?._id] });
      qc.invalidateQueries({ queryKey: ['student', 'allocations'] });
    },
    onError: (e) => {
      setPendingAction(null);
      setActionErr(e instanceof Error ? e.message : 'Decision submission failed');
    },
  });

  if (roundsQ.isLoading) return <CardSkeleton lines={4} />;
  if (roundsQ.isError) return <ErrorState message={roundsQ.error.message} />;
  if (!activeRound || !isPublished) {
    return (
      <EmptyState
        title="Waiting for result publication"
        description="Results remain hidden until the current round reaches PUBLISHED status."
      />
    );
  }
  if (resultQ.isLoading) return <CardSkeleton lines={4} />;
  if (resultQ.isError) return <ErrorState message={resultQ.error.message} onRetry={() => resultQ.refetch()} />;
  if (!resultQ.data) return <EmptyState title="No result available" />;

  const res = resultQ.data;
  const canDecide = Boolean(activeRound.decisionWindowOpen) && !res.decision;
  const allowUpgrade = activeRound.allowUpgrade !== false;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-ink">
          Round {activeRound.roundNumber} Allotment &amp; Decision
        </h1>
        <StatusBadge status={res.outcome} label={formatOutcome(res.outcome)} />
      </div>

      {actionErr && <ErrorState message={actionErr} />}

      <AllotmentDetailCard
        res={res}
        canDecide={canDecide}
        allowUpgrade={allowUpgrade}
        onSelectAction={setPendingAction}
      />

      <ConfirmDialog
        open={pendingAction !== null}
        danger={pendingAction === 'RELEASE'}
        busy={decisionMut.isPending}
        title={`Confirm ${pendingAction ?? ''}?`}
        description="Your decision will be recorded in E1 for this published round."
        confirmLabel="Submit decision"
        onConfirm={() => pendingAction && decisionMut.mutate(pendingAction)}
        onCancel={() => setPendingAction(null)}
      />
    </div>
  );
};
