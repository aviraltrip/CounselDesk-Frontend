import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { catalogueApi } from '../../api/student';
import { DataTable } from '../../components/DataTable';
import { ErrorState } from '../../components/ErrorState';
import {
  AddBranchForm,
  AddCollegeForm,
  CreateRuleSetForm,
  UpsertPoolForm,
} from './CatalogueForms';

const DEFAULT_YEAR = new Date().getFullYear();

export const AdminCatalogue: React.FC = () => {
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const collegesQ = useQuery({
    queryKey: ['catalogue', 'colleges', 1],
    queryFn: () => catalogueApi.colleges({ academicYear: DEFAULT_YEAR }),
  });

  const poolsQ = useQuery({
    queryKey: ['catalogue', 'seat-pools', DEFAULT_YEAR, 1],
    queryFn: () => catalogueApi.seatPools({ academicYear: DEFAULT_YEAR }),
  });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-ink">Catalogue &amp; Seat Pools</h1>
      {errMsg && <ErrorState message={errMsg} />}

      <div className="grid gap-6 md:grid-cols-2">
        <AddCollegeForm onError={setErrMsg} />
        <AddBranchForm onError={setErrMsg} />
        <CreateRuleSetForm onError={setErrMsg} />
        <UpsertPoolForm onError={setErrMsg} />
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Participating Colleges</h2>
        <DataTable
          isLoading={collegesQ.isLoading}
          data={collegesQ.data?.items ?? []}
          emptyTitle="No colleges configured"
          columns={[
            { header: 'ObjectId', cell: ({ row }) => <span className="font-mono text-xs">{row.original._id}</span> },
            { header: 'Code', cell: ({ row }) => <span className="font-mono text-xs">{row.original.collegeCode ?? row.original.code ?? '—'}</span> },
            { header: 'Name', accessorKey: 'name' },
          ]}
        />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Seat Pools</h2>
        <DataTable
          isLoading={collegesQ.isLoading || poolsQ.isLoading}
          data={poolsQ.data?.items ?? []}
          emptyTitle="No seat pools configured"
          columns={[
            { header: 'Pool ID', cell: ({ row }) => <span className="font-mono text-xs">{row.original._id}</span> },
            { header: 'Category', accessorKey: 'category' },
            { header: 'Total Seats', accessorKey: 'totalSeats' },
          ]}
        />
      </section>
    </div>
  );
};
