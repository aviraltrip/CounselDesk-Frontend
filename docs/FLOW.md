# CounselDesk UI Flow & Navigation (`docs/FLOW.md`)

> Verified against `https://counsel-desk-six.vercel.app/` (Phase 2). Reference UI governs visual tokens, typography, and topbar/tabbed navigation; engine contracts govern data and authorization rules.

## Visual & Navigation Architecture
- **Canvas**: `#fbfbf8` (`--color-canvas`), flat border-defined cards (`--color-paper` `#ffffff`, `border-ink/15`), secondary calendar/info panels in `--color-mist` (`#dbe3e9`).
- **Topbar (`h-16`)**: Brand (`CounselDesk — Engineering admissions 2026–27`), public links (`Home`, `Schedule`, `Colleges`, `Seat matrix`), and right action (`Candidate login` / `Admin login` / `Sign out`).
- **Portal Sub-header (`bg-pear` `#e1e5ac`)**: Full-bleed band with role eyebrow (`CANDIDATE` / `ADMIN`), identity summary, and folder-style tabs (`rounded-t-md`) where the active tab uses `bg-canvas` to blend into `<main>`.

## Route Map

### Public Routes
- `/` — Landing overview & live round schedule summary
- `/colleges` — Public college & branch catalogue
- `/seat-matrix` — Live seat pools by category (`GET /api/catalogue/seat-pools`)
- `/schedule` — Round dates & status (`GET /api/catalogue/rounds`)
- `/login` — Unified login portal (Student tab: `academicYear + email + password`; Admin tab: `email + password`)
- `/gallery` — Phase 2 Design System component gallery

### Student Portal (`/candidate/*`, role `STUDENT`)
- `/candidate` — Dashboard: current round status, deadline, verification status, next required action
- `/candidate/choices` — Preference Builder (add `{ college, branch }`, `dnd-kit` drag-and-drop with keyboard sensor, `expectedVersion` + `VERSION_CONFLICT` reload-and-merge, irreversible Lock)
- `/candidate/allotment` — Waiting state (before `PUBLISHED`) or Result + Decision (`ACCEPT`, `RELEASE`, `REQUEST_UPGRADE`)
- `/candidate/history` — Cross-round allocation history

### Admin Portal (`/admin/*`, roles `SUPER_ADMIN | COUNSELLING_ADMIN`)
- `/admin` — Pipeline dashboard (rounds 1–3 E1 + E2 side-by-side, 3-engine health lights, open alerts)
- `/admin/catalogue` — Colleges, branches, rule sets, and seat pools (`YEAR_FROZEN` aware)
- `/admin/students` — Student verification queue (`VERIFIED` / `REJECTED` + eligibility groups)
- `/admin/rounds` — Round creation, lifecycle transitions (`DRAFT → OPEN → LOCKED → PROCESSING → COMPLETED → PUBLISHED`), and Run Allocation wizard
- `/admin/monitor/:n` — Live E2 monitor (1–2s polling while `RUNNING`, Cancel with confirmation, failed-jobs panel)
- `/admin/results/:n` — Paginated results table + E3 proposal explainability drawer + Publish action
- `/admin/audit` — Read-only reconciliation report & audit events log
