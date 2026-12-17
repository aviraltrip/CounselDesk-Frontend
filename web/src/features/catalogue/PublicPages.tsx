import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { catalogueApi } from '../../api/student';
import { DataTable } from '../../components/DataTable';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeleton } from '../../components/Skeletons';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateTime } from '../../lib/format';

const DEFAULT_YEAR = new Date().getFullYear();

export const HomePage: React.FC = () => {
  const roundsQ = useQuery({
    queryKey: ['catalogue', 'rounds', DEFAULT_YEAR],
    queryFn: () => catalogueApi.rounds(DEFAULT_YEAR),
  });

  return (
    <div className="space-y-10">
      <section className="rounded-[8px] border border-ink/15 bg-paper p-6 sm:p-8">
        <span className="inline-block rounded-[4px] bg-cornflower px-2 py-0.5 text-[11px] font-bold uppercase text-ink">
          COUNSELLING {DEFAULT_YEAR}–{String(DEFAULT_YEAR + 1).slice(-2)}
        </span>
        <h1 className="mt-3 text-3xl font-bold tracking-[-0.02em] text-ink sm:text-[2.5rem] sm:leading-tight">
          Centralized seat allocation, verified end to end.
        </h1>
        <p className="mt-3 max-w-2xl text-base text-ink-2">
          Browse participating institutions and live seat pools, lock your ordered branch preferences, and track round allotments in real time.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/login"
            className="rounded-[6px] bg-ink px-4 py-2.5 text-sm font-semibold text-canvas hover:bg-ink-2"
          >
            Candidate & Admin Sign in
          </Link>
          <Link
            to="/seat-matrix"
            className="rounded-[6px] border border-ink/25 bg-paper px-4 py-2.5 text-sm font-semibold text-ink hover:bg-mist-50"
          >
            View Seat Matrix
          </Link>
        </div>
      </section>

      <section className="rounded-[8px] border border-ink/15 bg-mist p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-mist-ink">Counselling Calendar</h2>
          <Link to="/schedule" className="link text-sm font-semibold">Full schedule</Link>
        </div>
        <div className="mt-4">
          {roundsQ.isLoading && <CardSkeleton lines={2} />}
          {roundsQ.isError && <ErrorState message={roundsQ.error.message} onRetry={() => roundsQ.refetch()} />}
          {roundsQ.data && (
            <div className="grid gap-4 md:grid-cols-3">
              {roundsQ.data.items.map((r) => (
                <div key={r._id} className="rounded-[8px] border border-ink/15 bg-paper p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-ink-3">Round {r.roundNumber}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="mt-1 font-semibold text-ink">{r.name}</p>
                  <p className="mt-2 text-xs text-ink-3">Deadline: {formatDateTime(r.preferenceDeadline)}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

export const SchedulePage: React.FC = () => {
  const [year, setYear] = useState(DEFAULT_YEAR);
  const q = useQuery({
    queryKey: ['catalogue', 'rounds', year],
    queryFn: () => catalogueApi.rounds(year),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold text-ink">Counselling Schedule</h1>
        <input
          type="number"
          aria-label="Academic year"
          value={year}
          onChange={(e) => setYear(Number(e.target.value) || DEFAULT_YEAR)}
          className="w-28 rounded-[6px] border border-ink/25 bg-paper px-3 py-1.5 text-sm tabular-nums"
        />
      </div>
      {q.isError && <ErrorState message={q.error.message} onRetry={() => q.refetch()} />}
      <DataTable
        isLoading={q.isLoading}
        data={q.data?.items ?? []}
        emptyTitle="No rounds scheduled"
        columns={[
          { header: 'Round', accessorKey: 'roundNumber' },
          { header: 'Name', accessorKey: 'name' },
          { header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          { header: 'Opens', cell: ({ row }) => formatDateTime(row.original.startDate) },
          { header: 'Preference Deadline', cell: ({ row }) => formatDateTime(row.original.preferenceDeadline) },
          { header: 'Ends', cell: ({ row }) => formatDateTime(row.original.endDate) },
        ]}
      />
    </div>
  );
};

export const CollegesPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['catalogue', 'colleges', page],
    queryFn: () => catalogueApi.colleges({ academicYear: DEFAULT_YEAR, page, limit: 25 }),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">Participating Colleges</h1>
      {q.isError && <ErrorState message={q.error.message} onRetry={() => q.refetch()} />}
      <DataTable
        isLoading={q.isLoading}
        data={q.data?.items ?? []}
        page={page}
        hasMore={q.data?.hasMore}
        onPageChange={setPage}
        emptyTitle="No colleges found"
        columns={[
          { header: 'Code', cell: ({ row }) => <span className="font-mono text-xs">{row.original.collegeCode ?? row.original.code ?? '—'}</span> },
          {
            header: 'Institution',
            cell: ({ row }) => (
              <Link to={`/colleges/${row.original._id}`} className="link font-semibold">
                {row.original.name}
              </Link>
            ),
          },
          { header: 'Type', cell: ({ row }) => row.original.type ?? '—' },
          { header: 'Location', cell: ({ row }) => row.original.location ?? '—' },
        ]}
      />
    </div>
  );
};

export const SeatMatrixPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const q = useQuery({
    queryKey: ['catalogue', 'seat-pools', DEFAULT_YEAR, page],
    queryFn: () => catalogueApi.seatPools({ academicYear: DEFAULT_YEAR, page, limit: 25 }),
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">Seat Matrix ({DEFAULT_YEAR})</h1>
      {q.isError && <ErrorState message={q.error.message} onRetry={() => q.refetch()} />}
      <DataTable
        isLoading={q.isLoading}
        data={q.data?.items ?? []}
        page={page}
        hasMore={q.data?.hasMore}
        onPageChange={setPage}
        emptyTitle="No seat pools published"
        columns={[
          {
            header: 'College',
            cell: ({ row }) =>
              typeof row.original.college === 'object' ? row.original.college.name : row.original.college,
          },
          {
            header: 'Branch',
            cell: ({ row }) =>
              typeof row.original.branch === 'object' ? row.original.branch.name : row.original.branch,
          },
          { header: 'Category', accessorKey: 'category' },
          { header: 'Total Seats', cell: ({ row }) => <span className="tabular-nums">{row.original.totalSeats}</span> },
        ]}
      />
    </div>
  );
};

export const ForbiddenPage: React.FC = () => (
  <div className="mx-auto max-w-lg py-10">
    <ErrorState
      title="Access denied (403)"
      message="Your signed-in role does not have permission to open this portal."
    />
  </div>
);
