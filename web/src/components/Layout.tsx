import React, { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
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

const HeaderAuthActions: React.FC<{
  account: Account | null;
  onLogout: () => void;
  mobileOpen: boolean;
  onToggleMobile: () => void;
}> = ({ account, onLogout, mobileOpen, onToggleMobile }) => {
  const isAdmin = account?.role === 'SUPER_ADMIN' || account?.role === 'COUNSELLING_ADMIN';
  return (
    <div className="flex items-center gap-2.5">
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
          Candidate login
        </Link>
      )}

      <button
        type="button"
        aria-label="Toggle navigation menu"
        onClick={onToggleMobile}
        className="rounded-[6px] border border-ink/20 bg-paper p-2 text-ink md:hidden"
      >
        {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
      </button>
    </div>
  );
};

const PortalSubheader: React.FC<{
  account: Account;
  portal: 'student' | 'admin';
  tabs: Array<{ to: string; label: string; end?: boolean }>;
}> = ({ account, portal, tabs }) => (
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
);

export const AppLayout: React.FC<{
  account: Account | null;
  onLogout: () => void;
  portal?: 'public' | 'student' | 'admin';
}> = ({ account, onLogout, portal = 'public' }) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const tabs = portal === 'student' ? STUDENT_TABS : portal === 'admin' ? ADMIN_TABS : null;

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <div className="bg-ink text-canvas">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-1.5 text-xs sm:px-6">
          <div className="flex items-center gap-2">
            <span className="rounded-[4px] bg-cornflower px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-ink">
              2026–27
            </span>
            <span className="text-canvas/90">Centralized Engineering Seat Allocation</span>
          </div>
          <Link to="/seat-matrix" className="hidden font-semibold text-canvas/90 underline underline-offset-2 hover:text-canvas sm:inline">
            Live seat matrix
          </Link>
        </div>
      </div>

      <header className="border-b border-rule bg-canvas">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <div className="flex items-center gap-7">
            <Link to="/" className="flex flex-col leading-tight">
              <span className="text-lg font-bold tracking-[-0.02em] text-ink">CounselDesk</span>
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
                      isActive
                        ? 'text-ink underline decoration-cornflower decoration-2 underline-offset-4'
                        : 'text-ink-2 hover:text-ink'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <HeaderAuthActions
            account={account}
            onLogout={onLogout}
            mobileOpen={mobileOpen}
            onToggleMobile={() => setMobileOpen((v) => !v)}
          />
        </div>

        {mobileOpen && (
          <nav aria-label="Mobile" className="border-t border-rule bg-paper px-4 py-3 md:hidden">
            <div className="flex flex-col gap-2">
              {PUBLIC_NAV.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-[6px] px-3 py-2 text-sm font-semibold ${
                      isActive ? 'bg-cornflower-50 text-cornflower-ink' : 'text-ink-2 hover:bg-mist-50'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      {tabs && account && portal !== 'public' && (
        <PortalSubheader account={account} portal={portal} tabs={tabs} />
      )}

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-rule bg-paper">
        <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-4 sm:px-6">
          <div className="sm:col-span-1">
            <p className="font-bold text-ink">CounselDesk</p>
            <p className="mt-1 text-xs leading-relaxed text-ink-3">
              Centralized engineering seat allocation portal powered by E1, E2, and E3 engines.
            </p>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-ink-3">Candidates</p>
            <ul className="mt-2.5 space-y-1.5 text-xs">
              <li><Link to="/login" className="link">Candidate login</Link></li>
              <li><Link to="/candidate" className="link">Dashboard</Link></li>
              <li><Link to="/candidate/choices" className="link">Choice filling</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-ink-3">Information</p>
            <ul className="mt-2.5 space-y-1.5 text-xs">
              <li><Link to="/schedule" className="link">Counselling schedule</Link></li>
              <li><Link to="/colleges" className="link">Participating colleges</Link></li>
              <li><Link to="/seat-matrix" className="link">Seat matrix</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-ink-3">System</p>
            <ul className="mt-2.5 space-y-1.5 text-xs">
              <li><Link to="/admin" className="link">Admin console</Link></li>
              <li><Link to="/gallery" className="link">Design gallery</Link></li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  );
};
