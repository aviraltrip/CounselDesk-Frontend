import React, { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { adminApi } from '../../api/admin';
import { ErrorState } from '../../components/ErrorState';

export const AdminStudents: React.FC = () => {
  const [studentId, setStudentId] = useState('');
  const [status, setStatus] = useState<'VERIFIED' | 'REJECTED'>('VERIFIED');
  const [groups, setGroups] = useState('GEN');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const verifyMut = useMutation({
    mutationFn: () =>
      adminApi.verifyStudent(studentId.trim(), {
        verificationStatus: status,
        eligibilityGroups: groups
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    onSuccess: () => {
      setErrMsg(null);
      setFeedback(`Updated student ${studentId} to ${status}.`);
      setStudentId('');
    },
    onError: (e) => {
      setFeedback(null);
      setErrMsg(e instanceof Error ? e.message : 'Verification update failed');
    },
  });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-ink">Student Verification Queue</h1>
      {errMsg && <ErrorState message={errMsg} />}
      {feedback && (
        <div className="rounded-[6px] border border-ok/30 bg-ok-50 px-4 py-3 text-sm font-semibold text-ok">
          {feedback}
        </div>
      )}

      <form
        onSubmit={(e) => { e.preventDefault(); verifyMut.mutate(); }}
        className="max-w-lg space-y-4 rounded-[8px] border border-ink/15 bg-paper p-6"
      >
        <div>
          <label htmlFor="v-sid" className="block text-xs font-semibold uppercase text-ink-3">
            Student ObjectId
          </label>
          <input
            id="v-sid"
            required
            value={studentId}
            onChange={(e) => setStudentId(e.target.value)}
            placeholder="e.g. 67a1..."
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm font-mono"
          />
        </div>

        <div>
          <label htmlFor="v-status" className="block text-xs font-semibold uppercase text-ink-3">
            Verification Decision
          </label>
          <select
            id="v-status"
            value={status}
            onChange={(e) => setStatus(e.target.value as 'VERIFIED' | 'REJECTED')}
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          >
            <option value="VERIFIED">VERIFIED</option>
            <option value="REJECTED">REJECTED</option>
          </select>
        </div>

        <div>
          <label htmlFor="v-groups" className="block text-xs font-semibold uppercase text-ink-3">
            Eligibility Groups (comma-separated)
          </label>
          <input
            id="v-groups"
            value={groups}
            onChange={(e) => setGroups(e.target.value)}
            className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={verifyMut.isPending}
          className="rounded-[6px] bg-ink px-4 py-2 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50"
        >
          {verifyMut.isPending ? 'Saving…' : 'Submit Verification'}
        </button>
      </form>
    </div>
  );
};
