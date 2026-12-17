# CounselDesk E4 API & Cross-Engine Contracts

> **Phase 0 Contract Baseline** — Covers E1 (DBMS), E2 (OS), E3 (DSA), and the E4 Gateway boundary.

## 1. Upstream Sources & Verification Status

| Engine | Role | Source / Base URL | Sample Status |
|---|---|---|---|
| **E1 (DBMS)** | System of Record | `E1_BASE_URL` (pending) | `BLOCKED` — awaiting `E1_BASE_URL` (see Blockers) |
| **E2 (OS)** | Worker Pool & Concurrency | `D:\OS-Engine-Mini-Project` (`http://localhost:8080`) | Verified locally in `fake` mode (`docs/samples/e2/`) |
| **E3 (DSA)** | Allocation Planner | `https://dsa-engine.onrender.com` | Verified live (`docs/samples/e3/`) |
| **E4 (Gateway)** | BFF / Auth / Aggregation | Standalone Node 22 + Express + TS (`gateway/`) | Implemented in Phase 1 |

---

## 2. Envelope Conventions

- **E1**: Returns direct JSON payloads on `2xx`; errors use `{ "error": { "code": string, "message": string, "requestId": string } }`. Paginated lists return `{ "items": T[], "page": number, "limit": number, "hasMore": boolean }`.
- **E2 & E3**: Return `{ "success": boolean, "data": T | null, "error": { "code": string, "message": string } | null }`. Paginated results use `offset` & `limit` and return arrays.
- **E4 Gateway (Browser-facing)**: Normalizes all responses to:
  ```json
  {
    "success": true,
    "data": {},
    "error": null,
    "meta": { "requestId": "...", "upstream": "e1|e2|e3|e4" }
  }
  ```
  On error, `success: false`, `data: null`, `error: { code, message, status, upstreamCode?, requestId }`.

---

## 3. Cross-Engine ID Mapping Table

| Concept | E1 (MongoDB ObjectId / String) | E2 (Go OS Engine) | E3 (Node DSA Planner) | E4 Mapping Rule |
|---|---|---|---|---|
| **Round** | `round._id` (ObjectId) + `round.roundNumber` (`1\|2\|3`) | `round` (`1 \| 2 \| 3`) | `{n}` (`1 \| 2 \| 3`) | Gateway maps `roundNumber` ↔ `round._id` via E1 round lookup |
| **Student** | `student._id` (ObjectId) + `student.studentCode` (`S00001`) | `studentId` (`"S00001"`) | `studentId` (`"S00001"`) | Explicit lookup table built in `buildRoundSnapshot` |
| **Seat Pool** | `seatMatrix._id` (ObjectId) + `{ college, branch, category }` | `poolId` (`"CS"`, etc.) | `poolId` (`"CS"`, etc.) | Composite key `collegeCode:branchCode:category` ↔ `seatMatrix._id` |
| **Snapshot** | `academicYear` + `version` / timestamp | N/A | `snapshotId` (`string`) | Gateway generates deterministic `snapshotId` per context load |

---

## 4. Outcome & Reason Vocabularies

- **E2 Counters**: `total`, `processed`, `allotted`, `unallocated`, `failed`, `queueDepth`; states `NOT_STARTED | RUNNING | COMPLETED | FAILED | CANCELLED`.
- **E3 Proposal Outcomes**: `ALLOTTED`, `UPGRADED`, `RETAINED`, `UNALLOCATED`, `SKIPPED`.
- **E3 Reason Codes**: `SEAT_ALLOTTED`, `BETTER_SEAT_FOUND`, `UPGRADE_NOT_REQUESTED`, `NO_BETTER_SEAT`, `PREFERENCES_NOT_LOCKED`, `NO_PREFERENCES`, `NO_ELIGIBLE_SEAT_CODE`, `NO_SEAT_AVAILABLE`, `WITHDRAWN`, `WITHDRAWN_WITH_HOLDING` (preserve any unknown strings).
- **E1 Round Lifecycle**: `DRAFT → OPEN → LOCKED → PROCESSING → COMPLETED → PUBLISHED`.
- **E1 Student Decisions**: `ACCEPT`, `RELEASE`, `REQUEST_UPGRADE` (allowed only during published round's open decision window).

---

## 5. Endpoint Inventory (Gateway → Upstream)

### E4 Auth & Session (`/api/auth/*`)
- `POST /api/auth/students/login` → E1 `POST /api/v1/auth/students/login` (sets `httpOnly` cookie, returns sanitized `account`)
- `POST /api/auth/admins/login` → E1 `POST /api/v1/auth/admins/login`
- `POST /api/auth/refresh` → E1 `POST /api/v1/auth/refresh` (serialized single-flight per session)
- `POST /api/auth/logout` → E1 `POST /api/v1/auth/logout` (clears cookie, returns `204`)
- `GET /api/auth/me` → E1 `GET /api/v1/auth/me`

### Student Portal (`/api/student/*` → E1 `/api/v1/me/*` & `/api/v1/*`)
- `GET /api/catalogue/colleges`, `GET /api/catalogue/colleges/:id/branches`, `GET /api/catalogue/seat-pools`, `GET /api/catalogue/rounds`
- `GET /api/student/rounds/:roundId/preferences`
- `PUT /api/student/rounds/:roundId/preferences` (forwards `expectedVersion`)
- `POST /api/student/rounds/:roundId/preferences/lock`
- `GET /api/student/rounds/:roundId/result` (blocked before `PUBLISHED`)
- `GET /api/student/allocations`
- `POST /api/student/allocations/:allocationId/decisions` (`ACCEPT | RELEASE | REQUEST_UPGRADE`)

### Admin Portal (`/api/admin/*` → E1 `/api/v1/admin/*`, E2, E3)
- **Health**: `GET /api/admin/health/engines` (aggregates E1 `/health/ready`, E2 `/health`, E3 `/health`)
- **Catalogue & Students**: `POST /api/admin/colleges`, `POST /api/admin/branches`, `POST /api/admin/rule-sets`, `PUT /api/admin/seat-pools`, `POST /api/admin/students`, `PATCH /api/admin/students/:studentId/verification`
- **Rounds**: `POST /api/admin/rounds`, `PATCH /api/admin/rounds/:roundId/status`
- **Orchestration (E2 + E3)**:
  - `GET /api/admin/e2/rounds` → E2 `GET /api/v1/rounds`
  - `POST /api/admin/e2/rounds/:n/prepare-and-start` → builds E3 snapshot from E1, calls E3 `PUT /api/v1/rounds/{n}/context`, then E2 `POST /api/v1/rounds/{n}/start`
  - `GET /api/admin/e2/rounds/:n` → E2 `GET /api/v1/rounds/{n}`
  - `POST /api/admin/e2/rounds/:n/cancel` → E2 `POST /api/v1/rounds/{n}/cancel`
  - `GET /api/admin/e2/rounds/:n/results` → E2 `GET /api/v1/rounds/{n}/results` (normalized pagination)
  - `GET /api/admin/e2/jobs/failed` → E2 `GET /api/v1/jobs/failed`
  - `GET /api/admin/e3/rounds/:n` / `jobs` / `proposals/:studentId` / `results` (auto-reloads snapshot on `ROUND_NOT_LOADED`)
- **Audit & Reconcile**: `GET /api/admin/audit-events`, `GET /api/admin/reconciliation`

---

## 6. Blockers

- **E1 Live Samples**: `E1_BASE_URL` and `INTERNAL_API_TOKEN` are not yet configured in this environment. Gateway routes for E1 are implemented strictly against the documented `/api/v1/*` contract and verified via contract/unit tests until `E1_BASE_URL` is supplied.
