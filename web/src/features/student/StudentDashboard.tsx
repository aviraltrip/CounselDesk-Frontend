import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { catalogueApi } from '../../api/student';
import { useAuth } from '../../app/AuthContext';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeleton } from '../../components/Skeletons';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateTime } from '../../lib/format';

export const StudentDashboard: React.FC = () => {
  const { account } = useAuth();
  const year = account?.academicYear ?? new Date().getFullYear();

  const roundsQ = useQuery({
    queryKey: ['catalogue', 'rounds', year],
    queryFn: () => catalogueApi.rounds(year),
  });

  const activeRound =
    roundsQ.data?.items.find((r) => ['OPEN', 'LOCKED', 'PROCESSING', 'PUBLISHED'].includes(r.status)) ??
    roundsQ.data?.items[0];

  const verification = account?.verificationStatus ?? 'PENDING';
  const isVerified = verification === 'VERIFIED';

  return (
    <div className="space-y-8">
      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-[8px] border border-ink/15 bg-paper p-6 md:col-span-2">
          <p className="text-xs font-bold uppercase tracking-wide text-ink-3">Current Round</p>
          {roundsQ.isLoading && <CardSkeleton lines={2} />}
          {roundsQ.isError && <ErrorState message={roundsQ.error.message} onRetry={() => roundsQ.refetch()} />}
          {!roundsQ.isLoading && !activeRound && (
            <p className="mt-2 text-sm text-ink-3">No counselling rounds have been scheduled for {year}.</p>
          )}
          {activeRound && (
            <div className="mt-3 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <h1 className="text-xl font-bold text-ink">
                  Round {activeRound.roundNumber}: {activeRound.name}
                </h1>
                <StatusBadge status={activeRound.status} />
              </div>
              <div className="grid gap-3 text-sm text-ink-2 sm:grid-cols-2">
                <div>
                  <span className="text-xs text-ink-3">Preference Deadline</span>
                  <p className="font-semibold tabular-nums">{formatDateTime(activeRound.preferenceDeadline)}</p>
                </div>
                <div>
                  <span className="text-xs text-ink-3">Round Ends</span>
                  <p className="font-semibold tabular-nums">{formatDateTime(activeRound.endDate)}</p>
                </div>
              </div>
              <div className="pt-2">
                {activeRound.status === 'OPEN' && isVerified && (
                  <Link
                    to="/candidate/choices"
                    className="inline-block rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2"
                  >
                    Edit &amp; Lock Preferences
                  </Link>
                )}
                {activeRound.status === 'PUBLISHED' && (
                  <Link
                    to="/candidate/allotment"
                    className="inline-block rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2"
                  >
                    View Result &amp; Submit Decision
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-[8px] border border-ink/15 bg-mist p-6">
          <p className="text-xs font-bold uppercase tracking-wide text-mist-ink">Verification Status</p>
          <div className="mt-3">
            <StatusBadge status={verification} />
          </div>
          <p className="mt-3 text-sm text-ink-2">
            {isVerified
              ? 'Your documents and eligibility are verified. Preference editing is enabled during open rounds.'
              : account?.verificationReason ?? 'Preference submission and locking stay disabled until an administrator verifies your record.'}
          </p>
        </div>
      </div>
    </div>
  );
};
