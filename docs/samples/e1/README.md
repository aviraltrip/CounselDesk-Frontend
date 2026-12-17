# E1 (DBMS Engine) Sample Status

- **Status**: `VERIFIED_LIVE_PUBLIC` (`https://counseldesk-backend.onrender.com`)
- **Verified Endpoints**:
  - `GET /health/live` → `200 {"status":"ok"}`
  - `GET /health/ready` → `200 {"status":"ready"}`
  - `GET /api/v1/colleges?limit=5` → `200 {"items":[],"page":1,"limit":5,"hasMore":false}`
  - `GET /api/v1/rounds?academicYear=2026&limit=10` → `200 {"items":[],"page":1,"limit":10,"hasMore":false}`
  - `GET /api/v1/seat-pools?academicYear=2026&limit=5` → `200 {"items":[],"page":1,"limit":5,"hasMore":false}`
- **Note**: Database currently has 0 seeded records for `2026`; authenticated student/admin/internal routes require login credentials and `INTERNAL_API_TOKEN`.
