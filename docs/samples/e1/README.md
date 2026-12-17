# E1 (DBMS Engine) Sample Status

- **Status**: `BLOCKED / PENDING_E1_URL`
- **Reason**: E1 (`dbms-engine`) repository and deployed URL were not provided in the local workspace (`D:\`).
- **Baseline Contract**: Documented in `docs/CONTRACTS.md` from the verified E1 HTTP API reference (`/api/v1/*`, `/internal/v1/*`, `/health/live`, `/health/ready`).
- **Action Required**: Supply `E1_BASE_URL` (and `INTERNAL_API_TOKEN` for worker verification) to capture live E1 JSON samples into `docs/samples/e1/`.
