# JalSentry (जल प्रहरी)

**Community Water Quality Incident Reporting & Response Platform**

Built for **Smart India Hackathon 2026 — Problem Statement 54 (Software)**  
Team 54: Ayush, Hitesh Yadav, Abhiram

---

## Why We Built This

Rural drinking water schemes under the Jal Jeevan Mission have scaled physical tap connections rapidly, yet water quality complaints still get lost in informal WhatsApp groups or paper registers. When residents notice foul smell, discoloration, or pipe leakage near a school or standpost, there is rarely a clear link between the exact water source, the field test reading, and the person accountable for fixing it.

JalSentry connects citizens, field inspectors (*Jal Sahayaks*), and district water authorities on one shared workflow:

1. **Report cleanly (even offline):** Citizens pick or scan a water source QR placard (or attach GPS coordinates), tag symptoms, and submit reports with photo evidence. Offline submissions queue in `localStorage` and batch-sync once connectivity returns.
2. **Cluster without losing source identity:** Nearby complaints around the same tap or unregistered point are grouped using Haversine distance and PostGIS-style `ST_DWithin` logic without merging separate nearby assets together.
3. **Prioritize transparently:** Every incident gets an explainable 0–100 risk score and SLA target based on population served, health risk, proximity to schools/Anganwadis/PHCs, complaint velocity, and evidence quality.
4. **Verify before closing:** Field inspectors cannot close a ticket on guesswork—they must walk through the work-order lifecycle, log Field Test Kit (FTK) chemistry checked against **BIS 10500 : 2012** limits, apply a remedy, and pass post-repair potability verification before an authority signs off.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite, Tailwind CSS, Lucide icons, `qrcode` (dynamic placard PNG generation)
- **Mapping:** Leaflet with free, unwatermarked OpenStreetMap, Esri World Light Gray Canvas, and OpenTopoMap tile layers
- **Backend:** Node.js, Express, TypeScript, Zod request validation
- **Auth & Security:** Node built-in `crypto` (`scrypt` salted password hashing + `timingSafeEqual`), HMAC-SHA256 bearer tokens, and role-based access control (`admin`, `field_inspector`, `field_worker`, `citizen`)
- **Data Persistence & Geospatial Model:** Fast in-memory store backed by atomic JSON snapshots (`data/state.json`), with spatial helpers (`st_dwithin`, `calculateDistanceMeters`, bounding-box queries) structured to drop directly onto PostgreSQL + PostGIS in production.

---

## How the Core Logic Works

### 1. Source-Isolated Spatial Clustering (`server/src/geo.ts`, `server/src/db.ts`)
- Distances are computed with the **Haversine great-circle formula** ($R = 6,371,000\text{ m}$) via `calculateDistanceMeters` and `st_dwithin(a, b, radiusMeters)`.
- The clustering radius defaults to **150m** and can be adjusted live on the map (`50m`, `100m`, `150m`, `250m`).
- **No blind merging:** Reports linked to different registered water sources (e.g., a school handpump and a nearby public standpost 40m apart) stay isolated in separate incident clusters so asset accountability stays intact. Only reports for the *same* `sourceId` or unregistered GPS points within the buffer cluster together.
- **Duplicate flagging:** Submissions from the same phone number within 2 hours, or within 30m with overlapping symptoms, are flagged (`isPotentialDuplicate`) instead of inflating active incident severity counts.

### 2. Explainable Risk Scoring & SLA Engine (`server/src/intelligence.ts`)
Each cluster is scored out of 100 across five explicit factors:
- **Population served** (up to 25 pts)
- **Water quality & biohazard symptoms** (up to 30 pts — acute health symptoms and sewage cross-contamination weigh highest)
- **Vulnerable facility exposure** (up to 20 pts — Primary Health Centers, Anganwadis, Schools)
- **Cluster report velocity** (up to 15 pts)
- **Verification & media confidence** (up to 10 pts)

Thresholds assign automatic SLAs: `>= 80` **CRITICAL** (18h), `>= 60` **HIGH** (24h), `>= 40` **MEDIUM** (48h), `< 40` **LOW** (72h). An escalation scanner flags overdue tickets, unacknowledged assignments (>2h), and critical tasks within 4 hours of breach.

### 3. Worker Dispatch Ranking & Authoritative Profile Sync
- `recommendWorkersForIncident` ranks inspectors out of 100% using **required domain skills** (`ftk_testing`, `chlorination`, `pipeline_repair`, `pump_replacement` — 40 pts), **Haversine travel distance** from station coordinates (35 pts), and **active workload/availability** (25 pts).
- Workers are referenced everywhere by stable ID (`FW-101`, `FW-102`, etc.). Updating a worker's profile propagates their updated name across linked clusters, citizen reports, user accounts, and audit trails without overwriting historical logs.
- Depot equipment allocation checks availability atomically and rejects double-bookings with `409 Conflict`.

### 4. BIS 10500 : 2012 FTK Evaluation & Work-Order State Machine (`server/src/scoring.ts`)
- Valid transitions are strictly enforced: `pending` → `assigned` → `acknowledged` → `in_progress` → `repaired` → `verified_closed` (or reopened to `in_progress` if post-repair potability fails).
- Field FTK submissions validate:
  - **pH:** `6.5 – 8.5`
  - **Turbidity:** `<= 5.0 NTU`
  - **TDS:** `<= 1000 mg/L` (desirable `< 500 mg/L`)
  - **Free Residual Chlorine:** `>= 0.2 mg/L`
  - **Coliform / H2S:** `Negative` (0 tolerance — positive triggers `BIOHAZARD_CONTAMINATED`)
  - **Nitrate:** `<= 45 mg/L` | **Fluoride:** `<= 1.5 mg/L`
- Includes a CPHEEO 10 ppm shock-chlorination dosing helper to calculate required bleaching powder weight by tank capacity.

---

## Project Structure

```text
jalsentry/
├── client/                  # React + Vite + Tailwind + Leaflet frontend
│   └── src/
│       ├── components/      # CitizenPortal, FieldWorkerPortal, AuthorityDashboard,
│       │                    # InteractiveMap, SourceDetailModal, SourceRegistryModal, LoginPage, Toast
│       ├── services/api.ts  # Typed REST client + localStorage offline queue
│       └── types.ts
├── server/                  # Express + TypeScript backend
│   └── src/
│       ├── auth.ts          # scrypt hashing, HMAC-SHA256 JWT, RBAC middleware
│       ├── db.ts            # Authoritative store, JSON snapshot, ST_DWithin clustering
│       ├── geo.ts           # Haversine distance & ST_DWithin spatial helpers
│       ├── intelligence.ts  # Multi-factor severity, dispatch ranking, state machine, escalations
│       ├── scoring.ts       # BIS 10500 : 2012 FTK evaluator
│       ├── validation.ts    # Zod schemas
│       └── routes/          # auth, sources, reports, clusters, workers, intelligence, authority, docs
└── scratch/                 # Geospatial API checks and headless visual QA script
```

---

## Running Locally

### Prerequisites
- **Node.js 20+** (tested on Node 24)
- **npm 10+**

### Setup & Development

1. **Install dependencies for both client and server:**
   ```bash
   npm run install:all
   ```

2. **Start both dev servers concurrently:**
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173`
   - Backend API: `http://localhost:5000`
   - Interactive API Docs: `http://localhost:5000/api/docs`
   - Healthcheck: `http://localhost:5000/api/health`

3. **Production build & run:**
   ```bash
   npm run build
   npm start
   ```

### Tests & Verification

```bash
# Server platform integration checks
npm test

# Geospatial clustering, filters, coordinate validation & source details checks
node scratch/verify_geospatial.js
```

---

## Demo Accounts

All accounts are seeded in `server/src/auth.ts` for evaluation:

| Role | Email | Password | Mapped Worker |
| :--- | :--- | :--- | :--- |
| **Authority Admin** | `admin@jalsentry.gov.in` | `admin123` | — |
| **Field Inspector** | `inspector@jalsentry.gov.in` | `inspector123` | `FW-102` (Sunita Meena) |
| **Field Worker** | `worker@jalsentry.gov.in` | `worker123` | `FW-101` (Ramesh Kumar) |
| **Citizen** | `citizen@jalsentry.gov.in` | `citizen123` | — |

---

## Quick Walkthrough

1. **Citizen PWA:** Select a preset source like `JS-RAJ-1084` (Chaupal Standpost), report symptoms, or toggle **Offline** in the top bar to queue a report locally and sync it back online. Track any report (e.g., `REP-2026-101`) step by step.
2. **Field Inspector:** Open work order `CLUST-2026-01`, step through Acknowledge → Arrive On-Site, inspect live BIS 10500 compliance flags in the FTK colorimetric bench, calculate bleach dosage, and submit remediation + post-repair verification.
3. **Command Center:** Filter active clusters by risk/status, source type, date range, or State → District → Gram Panchayat; adjust the `ST_DWithin` buffer (`50m–250m`) directly on the OpenStreetMap canvas; click any source pin to open its QR placard, responsible VWSC/PHED hierarchy, and historical FTK/remedy records; or export CSV compliance reports.
