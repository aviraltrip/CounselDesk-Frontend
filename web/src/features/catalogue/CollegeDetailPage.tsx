import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { catalogueApi } from '../../api/student';
import { DataTable } from '../../components/DataTable';
import { ErrorState } from '../../components/ErrorState';
import { CardSkeleton } from '../../components/Skeletons';

const DEFAULT_YEAR = new Date().getFullYear();

export const CollegeDetailPage: React.FC = () => {
  const { collegeId = '' } = useParams();

  const collegeQ = useQuery({
    queryKey: ['catalogue', 'college', collegeId],
    enabled: Boolean(collegeId),
    queryFn: () => catalogueApi.college(collegeId),
  });

  const branchesQ = useQuery({
    queryKey: ['catalogue', 'college-branches', collegeId],
    enabled: Boolean(collegeId),
    queryFn: () => catalogueApi.branches(collegeId),
  });

  const poolsQ = useQuery({
    queryKey: ['catalogue', 'college-pools', collegeId, DEFAULT_YEAR],
    enabled: Boolean(collegeId),
    queryFn: () => catalogueApi.seatPools({ academicYear: DEFAULT_YEAR, college: collegeId, limit: 100 }),
  });

  if (collegeQ.isLoading) return <CardSkeleton lines={4} />;
  if (collegeQ.isError) return <ErrorState message={collegeQ.error.message} onRetry={() => collegeQ.refetch()} />;
  if (!collegeQ.data) return <ErrorState message="College not found." />;

  const c = collegeQ.data;

  return (
    <div className="space-y-8">
      <div>
        <Link to="/colleges" className="link text-xs font-semibold">
          ← Back to all colleges
        </Link>
        <div className="mt-3 rounded-[8px] border border-ink/15 bg-paper p-6">
          <div className="flex flex-wrap items-center gap-3">
            {(c.collegeCode ?? c.code) && (
              <span className="rounded-[4px] bg-cornflower-50 px-2 py-0.5 font-mono text-xs font-bold text-cornflower-ink">
                {c.collegeCode ?? c.code}
              </span>
            )}
            <h1 className="text-2xl font-bold text-ink">{c.name}</h1>
          </div>
          <p className="mt-2 text-sm text-ink-3">
            {[c.type, c.location].filter(Boolean).join(' · ') || 'Participating institution'}
          </p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Programmes / Branches</h2>
        {branchesQ.isError && <ErrorState message={branchesQ.error.message} />}
        <DataTable
          isLoading={branchesQ.isLoading}
          data={branchesQ.data?.items ?? []}
          emptyTitle="No branches listed"
          columns={[
            { header: 'Code', cell: ({ row }) => <span className="font-mono text-xs">{row.original.programCode ?? row.original.code ?? '—'}</span> },
            { header: 'Branch', accessorKey: 'name' },
          ]}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Seat Pools ({DEFAULT_YEAR})</h2>
        {poolsQ.isError && <ErrorState message={poolsQ.error.message} />}
        <DataTable
          isLoading={poolsQ.isLoading}
          data={poolsQ.data?.items ?? []}
          emptyTitle="No seat pools published for this institution"
          emptyDescription="Official institution metadata may exist without imported seat pools for this year. View Seat Matrix for active pools."
          columns={[
            {
              header: 'Branch',
              cell: ({ row }) =>
                typeof row.original.branch === 'object' ? row.original.branch.name : row.original.branch,
            },
            { header: 'Category', accessorKey: 'category' },
            {
              header: 'Total Seats',
              cell: ({ row }) => <span className="tabular-nums">{row.original.totalSeats}</span>,
            },
          ]}
        />
      </section>
    </div>
  );
};
