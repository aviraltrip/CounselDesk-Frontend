import React from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Account } from '../api/contracts/e1';

const PUBLIC_NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/schedule', label: 'Schedule' },
  { to: '/colleges', label: 'Colleges' },
  { to: '/seat-matrix', label: 'Seat matrix' },
];

const STUDENT_TABS = [
  { to: '/candidate', label: 'Dashboard', end: true },
  { to: '/candidate/choices', label: 'Choice filling' },
  { to: '/candidate/allotment', label: 'Allotment & decision' },
  { to: '/candidate/history', label: 'History' },
];

const ADMIN_TABS = [
  { to: '/admin', label: 'Pipeline', end: true },
  { to: '/admin/catalogue', label: 'Catalogue' },
  { to: '/admin/students', label: 'Students' },
  { to: '/admin/rounds', label: 'Rounds & Run' },
  { to: '/admin/audit', label: 'Reconcile & Audit' },
];

export const AppLayout: React.FC<{
  account: Account | null;
  onLogout: () => void;
  portal?: 'public' | 'student' | 'admin';
}> = ({ account, onLogout, portal = 'public' }) => {
  const isAdmin = account?.role === 'SUPER_ADMIN' || account?.role === 'COUNSELLING_ADMIN';
  const tabs = portal === 'student' ? STUDENT_TABS : portal === 'admin' ? ADMIN_TABS : null;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="border-b border-rule bg-canvas">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex flex-col leading-tight">
              <span className="text-base font-bold tracking-tight text-ink">CounselDesk</span>
              <span className="text-[11px] text-ink-3">Engineering admissions 2026–27</span>
            </Link>

            <nav aria-label="Main" className="hidden items-center gap-5 md:flex">
              {PUBLIC_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `text-[13px] font-semibold transition-colors ${
                      isActive ? 'text-ink underline decoration-cornflower decoration-2 underline-offset-4' : 'text-ink-2 hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            {account ? (
              <>
                <Link
                  to={isAdmin ? '/admin' : '/candidate'}
                  className="rounded-[6px] border border-ink/25 bg-paper px-3.5 py-2 text-[13px] font-semibold text-ink hover:bg-mist-50"
                >
                  {isAdmin ? 'Admin console' : 'My counselling'}
                </Link>
                <button
                  type="button"
                  onClick={onLogout}
                  className="rounded-[6px] bg-ink px-3.5 py-2 text-[13px] font-semibold text-canvas hover:bg-ink-2"
                >
                  Sign out
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="rounded-[6px] bg-ink px-4 py-2 text-[13px] font-semibold text-canvas hover:bg-ink-2"
              >
                Sign in
              </Link>
            )}
          </div>
        </div>
      </header>

      {tabs && account && (
        <section className="border-b border-ink/15 bg-pear">
          <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4 pb-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-pear-ink">
                  {portal === 'admin' ? 'COUNSELLING ADMIN' : 'CANDIDATE'}
                </p>
                <h2 className="mt-0.5 text-xl font-bold text-ink">
                  {account.name ?? account.email ?? 'Signed in user'}
                </h2>
                {account.studentCode && (
                  <p className="font-mono text-xs text-pear-ink">{account.studentCode}</p>
                )}
              </div>
              {account.academicYear && (
                <span className="rounded-[4px] border border-ink/15 bg-paper/70 px-2.5 py-1 font-mono text-xs font-semibold text-ink">
                  AY {account.academicYear}
                </span>
              )}
            </div>

            <nav aria-label="Portal sections" className="-mb-px flex gap-1 overflow-x-auto">
              {tabs.map((tab) => (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  className={({ isActive }) =>
                    `whitespace-nowrap rounded-t-[6px] border border-b-0 px-3.5 py-2 text-[13px] font-semibold transition-colors ${
                      isActive
                        ? 'border-ink/15 bg-canvas text-ink'
                        : 'border-transparent text-pear-ink hover:bg-pear-50/70'
                    }`
                  }
                >
                  {tab.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </section>
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-rule bg-paper">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 py-6 text-xs text-ink-3 sm:px-6">
          <span>CounselDesk — E4 Counselling Portal</span>
          <div className="flex gap-4">
            <Link to="/gallery" className="link">Design gallery</Link>
            <Link to="/schedule" className="link">Schedule</Link>
            <Link to="/colleges" className="link">Colleges</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
