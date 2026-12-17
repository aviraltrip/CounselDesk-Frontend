import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api/admin';
import { catalogueApi } from '../../api/student';
import { DataTable } from '../../components/DataTable';
import { ErrorState } from '../../components/ErrorState';

const DEFAULT_YEAR = new Date().getFullYear();

export const AdminCatalogue: React.FC = () => {
  const qc = useQueryClient();
  const [collegeName, setCollegeName] = useState('');
  const [collegeCode, setCollegeCode] = useState('');
  const [branchCollege, setBranchCollege] = useState('');
  const [branchCode, setBranchCode] = useState('');
  const [branchName, setBranchName] = useState('');
  const [ruleName, setRuleName] = useState('');
  const [ruleVersion, setRuleVersion] = useState(1);
  const [ruleCategories, setRuleCategories] = useState('GEN, OBC, SC, ST');
  const [poolCollege, setPoolCollege] = useState('');
  const [poolBranch, setPoolBranch] = useState('');
  const [poolCategory, setPoolCategory] = useState('GEN');
  const [poolSeats, setPoolSeats] = useState(30);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const collegesQ = useQuery({
    queryKey: ['catalogue', 'colleges', 1],
    queryFn: () => catalogueApi.colleges({ academicYear: DEFAULT_YEAR }),
  });

  const poolsQ = useQuery({
    queryKey: ['catalogue', 'seat-pools', DEFAULT_YEAR, 1],
    queryFn: () => catalogueApi.seatPools({ academicYear: DEFAULT_YEAR }),
  });

  const createCollegeMut = useMutation({
    mutationFn: () => adminApi.createCollege({ name: collegeName, code: collegeCode }),
    onSuccess: () => {
      setCollegeName('');
      setCollegeCode('');
      setErrMsg(null);
      qc.invalidateQueries({ queryKey: ['catalogue', 'colleges'] });
    },
    onError: (e) => setErrMsg(e instanceof Error ? e.message : 'Failed to create college'),
  });

  const createBranchMut = useMutation({
    mutationFn: () =>
      adminApi.createBranch({ college: branchCollege, code: branchCode, name: branchName }),
    onSuccess: () => {
      setBranchCode('');
      setBranchName('');
      setErrMsg(null);
    },
    onError: (e) => setErrMsg(e instanceof Error ? e.message : 'Failed to create branch'),
  });

  const createRuleSetMut = useMutation({
    mutationFn: () =>
      adminApi.createRuleSet({
        academicYear: DEFAULT_YEAR,
        version: ruleVersion,
        name: ruleName,
        seatCategories: ruleCategories.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    onSuccess: () => {
      setRuleName('');
      setErrMsg(null);
    },
    onError: (e) => setErrMsg(e instanceof Error ? e.message : 'Failed to create rule set'),
  });

  const upsertPoolMut = useMutation({
    mutationFn: () =>
      adminApi.upsertSeatPool({
        academicYear: DEFAULT_YEAR,
        college: poolCollege,
        branch: poolBranch,
        category: poolCategory,
        totalSeats: poolSeats,
      }),
    onSuccess: () => {
      setErrMsg(null);
      qc.invalidateQueries({ queryKey: ['catalogue', 'seat-pools'] });
    },
    onError: (e) => setErrMsg(e instanceof Error ? e.message : 'Failed to update seat pool'),
  });

  return (
    <div className="space-y-8">
      <h1 className="text-2xl font-bold text-ink">Catalogue &amp; Seat Pools</h1>
      {errMsg && <ErrorState message={errMsg} />}

      <div className="grid gap-6 md:grid-cols-2">
        <form
          onSubmit={(e) => { e.preventDefault(); createCollegeMut.mutate(); }}
          className="space-y-3 rounded-[8px] border border-ink/15 bg-paper p-5"
        >
          <h2 className="text-base font-bold text-ink">Add College</h2>
          <input
            required
            placeholder="College code (e.g. NITK)"
            value={collegeCode}
            onChange={(e) => setCollegeCode(e.target.value)}
            className="w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="College name"
            value={collegeName}
            onChange={(e) => setCollegeName(e.target.value)}
            className="w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={createCollegeMut.isPending}
            className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50"
          >
            Create College
          </button>
        </form>

        <form
          onSubmit={(e) => { e.preventDefault(); createBranchMut.mutate(); }}
          className="space-y-3 rounded-[8px] border border-ink/15 bg-paper p-5"
        >
          <h2 className="text-base font-bold text-ink">Add Branch</h2>
          <input
            required
            placeholder="College ObjectId"
            value={branchCollege}
            onChange={(e) => setBranchCollege(e.target.value)}
            className="w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm font-mono"
          />
          <input
            required
            placeholder="Branch code (e.g. CS)"
            value={branchCode}
            onChange={(e) => setBranchCode(e.target.value)}
            className="w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Branch name"
            value={branchName}
            onChange={(e) => setBranchName(e.target.value)}
            className="w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={createBranchMut.isPending}
            className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50"
          >
            Create Branch
          </button>
        </form>

        <form
          onSubmit={(e) => { e.preventDefault(); createRuleSetMut.mutate(); }}
          className="space-y-3 rounded-[8px] border border-ink/15 bg-paper p-5"
        >
          <h2 className="text-base font-bold text-ink">Create Rule Set ({DEFAULT_YEAR})</h2>
          <div className="flex gap-3">
            <input
              required
              placeholder="Rule set name"
              value={ruleName}
              onChange={(e) => setRuleName(e.target.value)}
              className="flex-1 rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
            />
            <input
              required
              type="number"
              min={1}
              value={ruleVersion}
              onChange={(e) => setRuleVersion(Number(e.target.value))}
              className="w-24 rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <input
            required
            placeholder="Ordered seatCategories (comma-separated)"
            value={ruleCategories}
            onChange={(e) => setRuleCategories(e.target.value)}
            className="w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={createRuleSetMut.isPending}
            className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50"
          >
            Create Rule Set
          </button>
        </form>

        <form
          onSubmit={(e) => { e.preventDefault(); upsertPoolMut.mutate(); }}
          className="space-y-3 rounded-[8px] border border-ink/15 bg-paper p-5"
        >
          <h2 className="text-base font-bold text-ink">Upsert Seat Pool ({DEFAULT_YEAR})</h2>
          <input
            required
            placeholder="College ObjectId"
            value={poolCollege}
            onChange={(e) => setPoolCollege(e.target.value)}
            className="w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
          <input
            required
            placeholder="Branch ObjectId"
            value={poolBranch}
            onChange={(e) => setPoolBranch(e.target.value)}
            className="w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
          <div className="flex gap-3">
            <input
              required
              placeholder="Category"
              value={poolCategory}
              onChange={(e) => setPoolCategory(e.target.value)}
              className="flex-1 rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
            />
            <input
              required
              type="number"
              min={0}
              value={poolSeats}
              onChange={(e) => setPoolSeats(Number(e.target.value))}
              className="w-28 rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm tabular-nums"
            />
          </div>
          <button
            type="submit"
            disabled={upsertPoolMut.isPending}
            className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50"
          >
            Save Seat Pool
          </button>
        </form>
      </div>

      <section className="space-y-3">
        <h2 className="text-lg font-bold text-ink">Participating Colleges</h2>
        <DataTable
          isLoading={collegesQ.isLoading}
          data={collegesQ.data?.items ?? []}
          emptyTitle="No colleges configured"
          columns={[
            { header: 'ObjectId', cell: ({ row }) => <span className="font-mono text-xs">{row.original._id}</span> },
            { header: 'Code', cell: ({ row }) => <span className="font-mono text-xs">{row.original.code ?? '—'}</span> },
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
