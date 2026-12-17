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
      qc.invalidateQueries({ queryKey: ['catalogue', 'college-branches'] });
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
      qc.invalidateQueries({ queryKey: ['catalogue', 'rounds'] });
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
          <div>
            <label htmlFor="cat-col-code" className="block text-xs font-semibold text-ink-3">College Code</label>
            <input
              id="cat-col-code"
              required
              placeholder="e.g. NITK"
              value={collegeCode}
              onChange={(e) => setCollegeCode(e.target.value)}
              className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cat-col-name" className="block text-xs font-semibold text-ink-3">College Name</label>
            <input
              id="cat-col-name"
              required
              placeholder="Full institution name"
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
            />
          </div>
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
          <div>
            <label htmlFor="cat-br-col" className="block text-xs font-semibold text-ink-3">College ObjectId</label>
            <input
              id="cat-br-col"
              required
              placeholder="67a1..."
              value={branchCollege}
              onChange={(e) => setBranchCollege(e.target.value)}
              className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label htmlFor="cat-br-code" className="block text-xs font-semibold text-ink-3">Branch Code</label>
            <input
              id="cat-br-code"
              required
              placeholder="e.g. CSE"
              value={branchCode}
              onChange={(e) => setBranchCode(e.target.value)}
              className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label htmlFor="cat-br-name" className="block text-xs font-semibold text-ink-3">Branch Name</label>
            <input
              id="cat-br-name"
              required
              placeholder="e.g. Computer Science"
              value={branchName}
              onChange={(e) => setBranchName(e.target.value)}
              className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
            />
          </div>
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
            <div className="flex-1">
              <label htmlFor="cat-rs-name" className="block text-xs font-semibold text-ink-3">Rule Set Name</label>
              <input
                id="cat-rs-name"
                required
                placeholder="e.g. Standard 2026"
                value={ruleName}
                onChange={(e) => setRuleName(e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
              />
            </div>
            <div className="w-24">
              <label htmlFor="cat-rs-ver" className="block text-xs font-semibold text-ink-3">Version</label>
              <input
                id="cat-rs-ver"
                required
                type="number"
                min={1}
                value={ruleVersion}
                onChange={(e) => {
                  const val = e.target.valueAsNumber;
                  if (Number.isFinite(val)) setRuleVersion(val);
                }}
                className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm tabular-nums"
              />
            </div>
          </div>
          <div>
            <label htmlFor="cat-rs-cats" className="block text-xs font-semibold text-ink-3">Ordered Seat Categories</label>
            <input
              id="cat-rs-cats"
              required
              placeholder="GEN, OBC, SC, ST"
              value={ruleCategories}
              onChange={(e) => setRuleCategories(e.target.value)}
              className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
            />
          </div>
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
          <div>
            <label htmlFor="cat-pool-col" className="block text-xs font-semibold text-ink-3">College ObjectId</label>
            <input
              id="cat-pool-col"
              required
              placeholder="67a1..."
              value={poolCollege}
              onChange={(e) => setPoolCollege(e.target.value)}
              className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label htmlFor="cat-pool-br" className="block text-xs font-semibold text-ink-3">Branch ObjectId</label>
            <input
              id="cat-pool-br"
              required
              placeholder="67a1..."
              value={poolBranch}
              onChange={(e) => setPoolBranch(e.target.value)}
              className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm font-mono"
            />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label htmlFor="cat-pool-cat" className="block text-xs font-semibold text-ink-3">Category</label>
              <input
                id="cat-pool-cat"
                required
                placeholder="OPEN"
                value={poolCategory}
                onChange={(e) => setPoolCategory(e.target.value)}
                className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
              />
            </div>
            <div className="w-28">
              <label htmlFor="cat-pool-seats" className="block text-xs font-semibold text-ink-3">Total Seats</label>
              <input
                id="cat-pool-seats"
                required
                type="number"
                min={0}
                value={poolSeats}
                onChange={(e) => {
                  const val = e.target.valueAsNumber;
                  if (Number.isFinite(val)) setPoolSeats(val);
                }}
                className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm tabular-nums"
              />
            </div>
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
