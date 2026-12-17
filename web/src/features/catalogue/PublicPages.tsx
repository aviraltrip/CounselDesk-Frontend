import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ArrowRight, Building2, Calendar, Layers } from 'lucide-react';
import { catalogueApi } from '../../api/student';
import { DataTable } from '../../components/DataTable';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeleton } from '../../components/Skeletons';
import { StatusBadge } from '../../components/StatusBadge';
import { formatDateTime } from '../../lib/format';

const DEFAULT_YEAR = new Date().getFullYear();

const STEPS = [
  { num: '01', title: 'Verification', desc: 'Confirm your rank, category, and eligibility status before choice filling opens.' },
  { num: '02', title: 'Choice filling', desc: 'Order preferred colleges and branches by priority and lock before the deadline.' },
  { num: '03', title: 'Seat allotment', desc: 'Merit-order allocation runs across verified seat pools with strict vacancy checks.' },
  { num: '04', title: 'Your decision', desc: 'Accept your seat, request an upgrade for the next round, or release.' },
];

export const HomePage: React.FC = () => {
  const roundsQ = useQuery({
    queryKey: ['catalogue', 'rounds', DEFAULT_YEAR],
    queryFn: () => catalogueApi.rounds(DEFAULT_YEAR),
  });

  return (
    <div className="space-y-12">
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="flex flex-col justify-between rounded-[8px] border border-ink/15 bg-paper p-6 sm:p-8 lg:col-span-7">
          <div>
            <div className="flex items-center gap-2">
              <span className="inline-block rounded-[4px] bg-cornflower px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-ink">
                COUNSELLING {DEFAULT_YEAR}–{String(DEFAULT_YEAR + 1).slice(-2)}
              </span>
              <span className="text-xs font-medium text-ink-3">Official seat allocation portal</span>
            </div>
            <h1 className="mt-4 text-3xl font-bold tracking-[-0.02em] text-ink sm:text-[2.5rem] sm:leading-[1.15]">
              Centralized seat allocation, verified end to end.
            </h1>
            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-ink-2">
              Browse participating institutions and live seat pools, order your branch preferences, and track round allotments in real time.
            </p>
          </div>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-[6px] bg-ink px-4 py-2.5 text-sm font-semibold text-canvas hover:bg-ink-2"
            >
              Candidate login
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              to="/seat-matrix"
              className="rounded-[6px] border border-ink/25 bg-paper px-4 py-2.5 text-sm font-semibold text-ink hover:bg-mist-50"
            >
              View seat matrix
            </Link>
            <Link
              to="/colleges"
              className="rounded-[6px] border border-ink/25 bg-paper px-4 py-2.5 text-sm font-semibold text-ink hover:bg-mist-50"
            >
              Browse colleges
            </Link>
          </div>
        </div>

        <aside className="rounded-[8px] border border-ink/15 bg-mist p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-mist-ink">Counselling Calendar</h2>
            <Link to="/schedule" className="link text-xs font-semibold">Full schedule</Link>
          </div>

          <div className="mt-4 space-y-3">
            {roundsQ.isLoading && <CardSkeleton lines={3} />}
            {roundsQ.isError && <ErrorState message={roundsQ.error.message} onRetry={() => roundsQ.refetch()} />}
            {roundsQ.data?.items.map((r, idx) => (
              <div key={r._id} className="rounded-[8px] border border-ink/15 bg-paper p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wide text-ink-3">
                      Round {r.roundNumber}
                    </span>
                    {(r.status === 'OPEN' || (idx === 0 && r.status === 'DRAFT')) && (
                      <span className="rounded-[4px] bg-cornflower px-1.5 py-0.5 text-[10px] font-bold uppercase text-ink">
                        {r.status === 'OPEN' ? 'NOW' : 'NEXT'}
                      </span>
                    )}
                  </div>
                  <StatusBadge status={r.status} />
                </div>
                <p className="mt-1 text-sm font-bold text-ink">{r.name}</p>
                <p className="mt-1 text-xs text-ink-3 tabular-nums">
                  Preference deadline: {formatDateTime(r.preferenceDeadline)}
                </p>
              </div>
            ))}
          </div>
        </aside>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold tracking-tight text-ink">How counselling works</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((step, i) => (
            <div key={step.num} className="rounded-[8px] border border-ink/15 bg-paper p-5">
              <span
                className={`inline-flex h-6 w-6 items-center justify-center rounded-[4px] font-mono text-xs font-bold ${
                  i === 0 ? 'bg-cornflower text-ink' : 'bg-ink text-canvas'
                }`}
              >
                {step.num}
              </span>
              <h3 className="mt-3 text-sm font-bold text-ink">{step.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-ink-3">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        <Link
          to="/colleges"
          className="group rounded-[8px] border border-ink/15 bg-paper p-5 transition-shadow hover:shadow-slip"
        >
          <Building2 className="h-5 w-5 text-cornflower-ink" aria-hidden="true" />
          <h3 className="mt-3 text-base font-bold text-ink group-hover:underline">Participating Colleges</h3>
          <p className="mt-1 text-xs text-ink-3">Explore institution codes, types, locations, and offered branches.</p>
        </Link>
        <Link
          to="/seat-matrix"
          className="group rounded-[8px] border border-ink/15 bg-paper p-5 transition-shadow hover:shadow-slip"
        >
          <Layers className="h-5 w-5 text-cornflower-ink" aria-hidden="true" />
          <h3 className="mt-3 text-base font-bold text-ink group-hover:underline">Live Seat Matrix</h3>
          <p className="mt-1 text-xs text-ink-3">Check category-wise total and available seat counts for {DEFAULT_YEAR}.</p>
        </Link>
        <Link
          to="/schedule"
          className="group rounded-[8px] border border-ink/15 bg-paper p-5 transition-shadow hover:shadow-slip"
        >
          <Calendar className="h-5 w-5 text-cornflower-ink" aria-hidden="true" />
          <h3 className="mt-3 text-base font-bold text-ink group-hover:underline">Round Schedule</h3>
          <p className="mt-1 text-xs text-ink-3">View opening dates, preference lock deadlines, and round end dates.</p>
        </Link>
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
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Counselling Schedule</h1>
          <p className="mt-1 text-sm text-ink-3">Round dates and preference locking windows for {year}.</p>
        </div>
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
          { header: 'Opens', cell: ({ row }) => <span className="tabular-nums">{formatDateTime(row.original.startDate)}</span> },
          { header: 'Preference Deadline', cell: ({ row }) => <span className="tabular-nums">{formatDateTime(row.original.preferenceDeadline)}</span> },
          { header: 'Ends', cell: ({ row }) => <span className="tabular-nums">{formatDateTime(row.original.endDate)}</span> },
        ]}
      />
    </div>
  );
};

export const CollegesPage: React.FC = () => {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const q = useQuery({
    queryKey: ['catalogue', 'colleges', page],
    queryFn: () => catalogueApi.colleges({ academicYear: DEFAULT_YEAR, page, limit: 25 }),
  });

  const filtered = useMemo(() => {
    const items = q.data?.items ?? [];
    const term = search.trim().toLowerCase();
    if (!term) return items;
    return items.filter(
      (c) =>
        c.name.toLowerCase().includes(term) ||
        (c.collegeCode ?? c.code ?? '').toLowerCase().includes(term) ||
        (c.location ?? '').toLowerCase().includes(term),
    );
  }, [q.data?.items, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Participating Colleges</h1>
          <p className="mt-1 text-sm text-ink-3">Select an institution to view offered branches and seat pools.</p>
        </div>
        <input
          type="search"
          aria-label="Filter colleges"
          placeholder="Filter by name, code, or city…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full rounded-[6px] border border-ink/25 bg-paper px-3 py-2 text-sm sm:w-72"
        />
      </div>

      {q.isError && <ErrorState message={q.error.message} onRetry={() => q.refetch()} />}
      <DataTable
        isLoading={q.isLoading}
        data={filtered}
        page={page}
        hasMore={q.data?.hasMore}
        onPageChange={setPage}
        emptyTitle="No colleges found"
        columns={[
          {
            header: 'Code',
            cell: ({ row }) => (
              <span className="rounded-[4px] bg-mist-50 px-2 py-0.5 font-mono text-xs font-semibold text-ink">
                {row.original.collegeCode ?? row.original.code ?? '—'}
              </span>
            ),
          },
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
  const [category, setCategory] = useState('');
  const q = useQuery({
    queryKey: ['catalogue', 'seat-pools', DEFAULT_YEAR, page, category],
    queryFn: () =>
      catalogueApi.seatPools({
        academicYear: DEFAULT_YEAR,
        category: category || undefined,
        page,
        limit: 25,
      }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Seat Matrix ({DEFAULT_YEAR})</h1>
          <p className="mt-1 text-sm text-ink-3">Verified seat pools and real-time vacancy counts.</p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['', 'OPEN', 'OBC', 'SC', 'ST', 'EWS'].map((cat) => (
            <button
              key={cat || 'ALL'}
              type="button"
              onClick={() => { setCategory(cat); setPage(1); }}
              className={`rounded-[6px] border px-3 py-1.5 text-xs font-semibold ${
                category === cat
                  ? 'border-ink bg-ink text-canvas'
                  : 'border-ink/20 bg-paper text-ink-2 hover:bg-mist-50'
              }`}
            >
              {cat || 'All'}
            </button>
          ))}
        </div>
      </div>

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
          {
            header: 'Category',
            cell: ({ row }) => <StatusBadge status={row.original.category} />,
          },
          {
            header: 'Available / Total',
            cell: ({ row }) => (
              <span className="font-mono text-xs font-semibold tabular-nums">
                {row.original.availableSeats ?? row.original.totalSeats} / {row.original.totalSeats}
              </span>
            ),
          },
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
