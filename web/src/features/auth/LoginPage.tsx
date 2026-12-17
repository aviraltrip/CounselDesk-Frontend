import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { authApi } from '../../api/e4';
import { useAuth } from '../../app/AuthContext';
import { ErrorState } from '../../components/ErrorState';

const studentSchema = z.object({
  academicYear: z.coerce.number().int().min(2000).max(2100),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const adminSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type StudentForm = z.infer<typeof studentSchema>;
type AdminForm = z.infer<typeof adminSchema>;

export const LoginPage: React.FC = () => {
  const [mode, setMode] = useState<'student' | 'admin'>('student');
  const [error, setError] = useState<string | null>(null);
  const { refetchSession } = useAuth();
  const navigate = useNavigate();

  const stuForm = useForm<StudentForm>({
    resolver: zodResolver(studentSchema),
    defaultValues: { academicYear: new Date().getFullYear(), email: '', password: '' },
  });

  const admForm = useForm<AdminForm>({
    resolver: zodResolver(adminSchema),
    defaultValues: { email: '', password: '' },
  });

  const onStudentSubmit = async (values: StudentForm) => {
    setError(null);
    try {
      await authApi.studentLogin(values);
      await refetchSession();
      navigate('/candidate', { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Login failed');
    }
  };

  const onAdminSubmit = async (values: AdminForm) => {
    setError(null);
    try {
      await authApi.adminLogin(values);
      await refetchSession();
      navigate('/admin', { replace: true });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Admin login failed');
    }
  };

  return (
    <div className="mx-auto grid max-w-4xl gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <div>
          <span className="inline-block rounded-[4px] bg-cornflower px-2 py-0.5 text-[11px] font-bold uppercase text-ink">
            PORTAL ACCESS
          </span>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-ink">Sign in to CounselDesk</h1>
          <p className="mt-1 text-sm text-ink-3">
            Use your verified candidate or counselling administrator credentials.
          </p>
        </div>

        <div className="flex rounded-[6px] border border-ink/15 bg-paper p-1">
          <button
            type="button"
            onClick={() => { setMode('student'); setError(null); }}
            className={`flex-1 rounded-[4px] py-2 text-sm font-semibold ${
              mode === 'student' ? 'bg-ink text-canvas' : 'text-ink-2 hover:bg-mist-50'
            }`}
          >
            Candidate
          </button>
          <button
            type="button"
            onClick={() => { setMode('admin'); setError(null); }}
            className={`flex-1 rounded-[4px] py-2 text-sm font-semibold ${
              mode === 'admin' ? 'bg-ink text-canvas' : 'text-ink-2 hover:bg-mist-50'
            }`}
          >
            Administrator
          </button>
        </div>

        {error && <ErrorState title="Sign in failed" message={error} />}

        {mode === 'student' ? (
          <form
            onSubmit={stuForm.handleSubmit(onStudentSubmit)}
            className="space-y-4 rounded-[8px] border border-ink/15 bg-paper p-6"
          >
            <div>
              <label htmlFor="stu-year" className="block text-xs font-semibold uppercase tracking-wide text-ink-3">
                Academic Year
              </label>
              <input
                id="stu-year"
                type="number"
                {...stuForm.register('academicYear')}
                className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm tabular-nums"
              />
              {stuForm.formState.errors.academicYear && (
                <p className="mt-1 text-xs text-bad">{stuForm.formState.errors.academicYear.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="stu-email" className="block text-xs font-semibold uppercase tracking-wide text-ink-3">
                Email
              </label>
              <input
                id="stu-email"
                type="email"
                {...stuForm.register('email')}
                className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
              />
              {stuForm.formState.errors.email && (
                <p className="mt-1 text-xs text-bad">{stuForm.formState.errors.email.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="stu-pass" className="block text-xs font-semibold uppercase tracking-wide text-ink-3">
                Password
              </label>
              <input
                id="stu-pass"
                type="password"
                {...stuForm.register('password')}
                className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
              />
              {stuForm.formState.errors.password && (
                <p className="mt-1 text-xs text-bad">{stuForm.formState.errors.password.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={stuForm.formState.isSubmitting}
              className="w-full rounded-[6px] bg-ink py-2.5 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50"
            >
              {stuForm.formState.isSubmitting ? 'Signing in…' : 'Sign in as Candidate'}
            </button>
          </form>
        ) : (
          <form
            onSubmit={admForm.handleSubmit(onAdminSubmit)}
            className="space-y-4 rounded-[8px] border border-ink/15 bg-paper p-6"
          >
            <div>
              <label htmlFor="adm-email" className="block text-xs font-semibold uppercase tracking-wide text-ink-3">
                Admin Email
              </label>
              <input
                id="adm-email"
                type="email"
                {...admForm.register('email')}
                className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
              />
              {admForm.formState.errors.email && (
                <p className="mt-1 text-xs text-bad">{admForm.formState.errors.email.message}</p>
              )}
            </div>
            <div>
              <label htmlFor="adm-pass" className="block text-xs font-semibold uppercase tracking-wide text-ink-3">
                Password
              </label>
              <input
                id="adm-pass"
                type="password"
                {...admForm.register('password')}
                className="mt-1 w-full rounded-[6px] border border-ink/25 bg-canvas px-3 py-2 text-sm"
              />
              {admForm.formState.errors.password && (
                <p className="mt-1 text-xs text-bad">{admForm.formState.errors.password.message}</p>
              )}
            </div>
            <button
              type="submit"
              disabled={admForm.formState.isSubmitting}
              className="w-full rounded-[6px] bg-ink py-2.5 text-sm font-semibold text-canvas hover:bg-ink-2 disabled:opacity-50"
            >
              {admForm.formState.isSubmitting ? 'Signing in…' : 'Sign in as Administrator'}
            </button>
          </form>
        )}
      </div>

      <aside className="self-start rounded-[8px] border border-ink/15 bg-mist p-6 lg:col-span-5">
        <h2 className="text-base font-bold text-mist-ink">Before you sign in</h2>
        <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-ink-2">
          <li>• Candidates must sign in with their registered academic year and email.</li>
          <li>• Preference editing and locking are enabled only after document verification and while the round is open.</li>
          <li>• Administrators can monitor E1, E2, and E3 engine health, manage rounds, and inspect reconciliation reports.</li>
        </ul>
      </aside>
    </div>
  );
};
