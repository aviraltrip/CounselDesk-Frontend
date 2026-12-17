# CounselDesk E4 Error Codes & UX Mapping

Central reference for upstream error codes (E1, E2, E3) normalized by the E4 Gateway and mapped in `src/lib/error-codes.ts`.

| Code | Source | HTTP Status | Gateway / UI Behavior |
|---|---|---|---|
| `ROUND_BUSY`, `ROUND_ORDER`, `ROUND_DONE`, `INVALID_ROUND` | E2 | 400 / 409 | Inline message on Run Allocation wizard; Start button disabled with reason. |
| `RANK_ORDER_REQUIRED`, `TRANSIENT_FAILURE` | E1 / E2 | 409 / 503 | Engine-internal retries; surface only if a job lands in E2 failed-jobs registry. |
| `STALE_DECISION` | E1 / E2 | 409 | E2 falls back automatically; show in student explainability only if surfaced. |
| `VERSION_CONFLICT` | E1 | 409 | Open reload-and-merge dialog on Preference Builder (`__v` mismatch). |
| `PREFERENCES_LOCKED`, `PREFERENCE_WINDOW_CLOSED`, `YEAR_FROZEN` | E1 | 409 | Disable preference/catalogue edit actions and explain why inline. |
| `INVALID_TRANSITION`, `ROUND_INCOMPLETE` | E1 | 409 | Disable illegal lifecycle buttons; surface blocking details on Rounds screen. |
| `FORBIDDEN`, `UNAUTHORIZED` | E1 / E4 | 401 / 403 | Redirect to `/login` (401) or show "Not allowed" view (403). |
| `UNSUPPORTED_OPERATION` | E2 | 501 | Hide/disable E2 direct release/upgrade in live mode; route decisions to E1. |
| `STORE_UNAVAILABLE` | E1 / E2 | 503 | Retry with exponential backoff and display service-unavailable banner. |
| `ROUND_NOT_LOADED` | E3 | 404 | Gateway reloads snapshot via `PUT /api/v1/rounds/{n}/context` and retries read; UI shows "Planner reloading". |
| `RATE_LIMITED` | E1 / E4 | 429 | Respect `Retry-After` header and show cooldown notice. |
| `UNKNOWN_ERROR` | Any | 500 | Generic recoverable `ErrorState` with `requestId` for diagnostics. |
