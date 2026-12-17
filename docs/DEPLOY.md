# CounselDesk E4 Deployment Guide (Phase 7)

## 1. Frontend (`web/` → Vercel)
- **Root Directory**: `web`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Environment Variable**: `VITE_API_BASE_URL=https://<your-gateway-domain>`
- SPA fallback configured in `web/vercel.json`.

## 2. E4 Gateway (`gateway/` → Render / Railway)
- **Dockerfile**: `gateway/Dockerfile`
- **Required Env Vars**:
  - `NODE_ENV=production`
  - `PORT=4000`
  - `CORS_ORIGINS=https://<your-vercel-domain>` (never `*`)
  - `SESSION_SECRET=<32+ char random secret>`
  - `E1_BASE_URL=<deployed E1 URL>`
  - `E2_BASE_URL=<deployed E2 URL>`
  - `E3_BASE_URL=https://dsa-engine.onrender.com`
  - `INTERNAL_API_TOKEN=<E1 worker secret>`
  - `E2_MODE=live`

## 3. Smoke Verification Checklist
1. `GET https://<gateway>/health` → `200 { success: true, data: { engine: "e4", status: "ok" } }`
2. Sign in as Student → verify `/candidate`, `/candidate/choices`, `/candidate/allotment`, `/candidate/history`
3. Sign in as Admin → verify `/admin` 3-engine health lights, `/admin/rounds`, `/admin/monitor/1`
4. Confirm zero console errors and zero mixed-content warnings.
