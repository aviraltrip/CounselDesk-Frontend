import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { adminApi } from '../../api/admin';

const DEFAULT_YEAR = new Date().getFullYear();

export const AddCollegeForm: React.FC<{ onError: (msg: string | null) => void }> = ({ onError }) => {
  const qc = useQueryClient();
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const mut = useMutation({
    mutationFn: () => adminApi.createCollege({ name, code }),
    onSuccess: () => {
      setCode('');
      setName('');
      onError(null);
      qc.invalidateQueries({ queryKey: ['catalogue', 'colleges'] });
    },
    onError: (e) => onError(e instanceof Error ? e.message : 'Failed to create college'),
  });

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}
      className="space-y-3 rounded-[8px] border border-ink/15 bg-paper p-5"
    >
      <h2 className="text-base font-bold text-ink">Add College</h2>
      <div>
        <label htmlFor="cat-col-code" className="block text-xs font-semibold text-ink-3">College Code</label>
        <input id="cat-col-code" required placeholder="e.g. NITK" value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm" />
      </div>
      <div>
        <label htmlFor="cat-col-name" className="block text-xs font-semibold text-ink-3">College Name</label>
        <input id="cat-col-name" required placeholder="Full institution name" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm" />
      </div>
      <button type="submit" disabled={mut.isPending} className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50">
        Create College
      </button>
    </form>
  );
};

export const AddBranchForm: React.FC<{ onError: (msg: string | null) => void }> = ({ onError }) => {
  const qc = useQueryClient();
  const [college, setCollege] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const mut = useMutation({
    mutationFn: () => adminApi.createBranch({ college, code, name }),
    onSuccess: () => {
      setCode('');
      setName('');
      onError(null);
      qc.invalidateQueries({ queryKey: ['catalogue', 'college-branches'] });
    },
    onError: (e) => onError(e instanceof Error ? e.message : 'Failed to create branch'),
  });

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}
      className="space-y-3 rounded-[8px] border border-ink/15 bg-paper p-5"
    >
      <h2 className="text-base font-bold text-ink">Add Branch</h2>
      <div>
        <label htmlFor="cat-br-col" className="block text-xs font-semibold text-ink-3">College ObjectId</label>
        <input id="cat-br-col" required placeholder="67a1..." value={college} onChange={(e) => setCollege(e.target.value)} className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm font-mono" />
      </div>
      <div>
        <label htmlFor="cat-br-code" className="block text-xs font-semibold text-ink-3">Branch Code</label>
        <input id="cat-br-code" required placeholder="e.g. CSE" value={code} onChange={(e) => setCode(e.target.value)} className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm" />
      </div>
      <div>
        <label htmlFor="cat-br-name" className="block text-xs font-semibold text-ink-3">Branch Name</label>
        <input id="cat-br-name" required placeholder="e.g. Computer Science" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm" />
      </div>
      <button type="submit" disabled={mut.isPending} className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50">
        Create Branch
      </button>
    </form>
  );
};

export const CreateRuleSetForm: React.FC<{ onError: (msg: string | null) => void }> = ({ onError }) => {
  const qc = useQueryClient();
  const [name, setName] = useState('');
  const [version, setVersion] = useState(1);
  const [categories, setCategories] = useState('GEN, OBC, SC, ST');
  const mut = useMutation({
    mutationFn: () =>
      adminApi.createRuleSet({
        academicYear: DEFAULT_YEAR,
        version,
        name,
        seatCategories: categories.split(',').map((s) => s.trim()).filter(Boolean),
      }),
    onSuccess: () => {
      setName('');
      onError(null);
      qc.invalidateQueries({ queryKey: ['catalogue', 'rounds'] });
    },
    onError: (e) => onError(e instanceof Error ? e.message : 'Failed to create rule set'),
  });

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}
      className="space-y-3 rounded-[8px] border border-ink/15 bg-paper p-5"
    >
      <h2 className="text-base font-bold text-ink">Create Rule Set ({DEFAULT_YEAR})</h2>
      <div className="flex gap-3">
        <div className="flex-1">
          <label htmlFor="cat-rs-name" className="block text-xs font-semibold text-ink-3">Rule Set Name</label>
          <input id="cat-rs-name" required placeholder="e.g. Standard 2026" value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm" />
        </div>
        <div className="w-24">
          <label htmlFor="cat-rs-ver" className="block text-xs font-semibold text-ink-3">Version</label>
          <input
            id="cat-rs-ver"
            required
            type="number"
            min={1}
            value={version}
            onChange={(e) => { const v = e.target.valueAsNumber; if (Number.isFinite(v)) setVersion(v); }}
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm tabular-nums"
          />
        </div>
      </div>
      <div>
        <label htmlFor="cat-rs-cats" className="block text-xs font-semibold text-ink-3">Ordered Seat Categories</label>
        <input id="cat-rs-cats" required placeholder="GEN, OBC, SC, ST" value={categories} onChange={(e) => setCategories(e.target.value)} className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm" />
      </div>
      <button type="submit" disabled={mut.isPending} className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50">
        Create Rule Set
      </button>
    </form>
  );
};

export const UpsertPoolForm: React.FC<{ onError: (msg: string | null) => void }> = ({ onError }) => {
  const qc = useQueryClient();
  const [college, setCollege] = useState('');
  const [branch, setBranch] = useState('');
  const [category, setCategory] = useState('GEN');
  const [totalSeats, setTotalSeats] = useState(30);
  const mut = useMutation({
    mutationFn: () =>
      adminApi.upsertSeatPool({ academicYear: DEFAULT_YEAR, college, branch, category, totalSeats }),
    onSuccess: () => {
      onError(null);
      qc.invalidateQueries({ queryKey: ['catalogue', 'seat-pools'] });
    },
    onError: (e) => onError(e instanceof Error ? e.message : 'Failed to update seat pool'),
  });

  return (
    <form
      onSubmit={(e) => { e.preventDefault(); mut.mutate(); }}
      className="space-y-3 rounded-[8px] border border-ink/15 bg-paper p-5"
    >
      <h2 className="text-base font-bold text-ink">Upsert Seat Pool ({DEFAULT_YEAR})</h2>
      <div>
        <label htmlFor="cat-pool-col" className="block text-xs font-semibold text-ink-3">College ObjectId</label>
        <input id="cat-pool-col" required placeholder="67a1..." value={college} onChange={(e) => setCollege(e.target.value)} className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm font-mono" />
      </div>
      <div>
        <label htmlFor="cat-pool-br" className="block text-xs font-semibold text-ink-3">Branch ObjectId</label>
        <input id="cat-pool-br" required placeholder="67a1..." value={branch} onChange={(e) => setBranch(e.target.value)} className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm font-mono" />
      </div>
      <div className="flex gap-3">
        <div className="flex-1">
          <label htmlFor="cat-pool-cat" className="block text-xs font-semibold text-ink-3">Category</label>
          <input id="cat-pool-cat" required placeholder="OPEN" value={category} onChange={(e) => setCategory(e.target.value)} className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm" />
        </div>
        <div className="w-28">
          <label htmlFor="cat-pool-seats" className="block text-xs font-semibold text-ink-3">Total Seats</label>
          <input
            id="cat-pool-seats"
            required
            type="number"
            min={0}
            value={totalSeats}
            onChange={(e) => { const v = e.target.valueAsNumber; if (Number.isFinite(v)) setTotalSeats(v); }}
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm tabular-nums"
          />
        </div>
      </div>
      <button type="submit" disabled={mut.isPending} className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50">
        Save Seat Pool
      </button>
    </form>
  );
};
