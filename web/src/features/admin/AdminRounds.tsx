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
  const [roundNumber, setRoundNumber] = useState(1);
  const [roundName, setRoundName] = useState('');
  const [ruleSetId, setRuleSetId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [preferenceDeadline, setPreferenceDeadline] = useState('');
  const [endDate, setEndDate] = useState('');

  const roundsQ = useQuery({
    queryKey: ['catalogue', 'rounds', DEFAULT_YEAR],
    queryFn: () => catalogueApi.rounds(DEFAULT_YEAR),
  });
  const healthQ = useQuery({
    queryKey: ['admin', 'health'],
    queryFn: () => adminApi.engineHealth(),
  });

  const createRoundMut = useMutation({
    mutationFn: () =>
      adminApi.createRound({
        academicYear: DEFAULT_YEAR,
        roundNumber,
        name: roundName,
        ruleSet: ruleSetId,
        startDate: new Date(startDate).toISOString(),
        preferenceDeadline: new Date(preferenceDeadline).toISOString(),
        endDate: new Date(endDate).toISOString(),
      }),
    onSuccess: () => {
      setRoundName('');
      setErrMsg(null);
      qc.invalidateQueries({ queryKey: ['catalogue', 'rounds'] });
    },
    onError: (e) => setErrMsg(e instanceof Error ? e.message : 'Failed to create round'),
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
      qc.invalidateQueries({ queryKey: ['admin', 'e2'] });
      navigate(`/admin/monitor/${vars.n}`);
    },
    onError: (e) => setErrMsg(e instanceof Error ? e.message : 'Failed to start allocation'),
  });

  const allHealthy = Boolean(healthQ.data?.e1.ok && healthQ.data?.e2.ok && healthQ.data?.e3.ok);

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">Rounds &amp; Run Allocation Wizard</h1>
      {errMsg && <ErrorState message={errMsg} />}

      <form
        onSubmit={(e) => { e.preventDefault(); createRoundMut.mutate(); }}
        className="grid gap-3 rounded-[8px] border border-ink/15 bg-paper p-5 sm:grid-cols-3"
      >
        <h2 className="text-base font-bold text-ink sm:col-span-3">Create Round ({DEFAULT_YEAR})</h2>
        <div>
          <label htmlFor="rnd-num" className="block text-xs font-semibold text-ink-3">Round Number</label>
          <select
            id="rnd-num"
            value={roundNumber}
            onChange={(e) => setRoundNumber(Number(e.target.value))}
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          >
            <option value={1}>Round 1</option>
            <option value={2}>Round 2</option>
            <option value={3}>Round 3</option>
          </select>
        </div>
        <div>
          <label htmlFor="rnd-name" className="block text-xs font-semibold text-ink-3">Round Name</label>
          <input
            id="rnd-name"
            required
            placeholder="e.g. Round 1"
            value={roundName}
            onChange={(e) => setRoundName(e.target.value)}
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="rnd-rs" className="block text-xs font-semibold text-ink-3">RuleSet ObjectId</label>
          <input
            id="rnd-rs"
            required
            placeholder="67a1..."
            value={ruleSetId}
            onChange={(e) => setRuleSetId(e.target.value)}
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm font-mono"
          />
        </div>
        <div>
          <label htmlFor="rnd-start" className="block text-xs font-semibold text-ink-3">Start Date</label>
          <input
            id="rnd-start"
            required
            type="datetime-local"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="rnd-dead" className="block text-xs font-semibold text-ink-3">Preference Deadline</label>
          <input
            id="rnd-dead"
            required
            type="datetime-local"
            value={preferenceDeadline}
            onChange={(e) => setPreferenceDeadline(e.target.value)}
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label htmlFor="rnd-end" className="block text-xs font-semibold text-ink-3">End Date</label>
          <input
            id="rnd-end"
            required
            type="datetime-local"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
        </div>
        <div className="sm:col-span-3">
          <button
            type="submit"
            disabled={createRoundMut.isPending}
            className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50"
          >
            {createRoundMut.isPending ? 'Creating…' : 'Create Round'}
          </button>
        </div>
      </form>

      {roundsQ.isLoading && <CardSkeleton lines={4} />}
      {roundsQ.isError && <ErrorState message={roundsQ.error.message} onRetry={() => roundsQ.refetch()} />}

      <div className="space-y-4">
        {(roundsQ.data?.items ?? []).map((r) => {
          const next = NEXT_STATUS[r.status];
          const canStart = r.status === 'PROCESSING' && allHealthy;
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
                  {r.status === 'PROCESSING' && (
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
