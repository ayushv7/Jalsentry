# JalSentry (FlowTrust) 💧
### Community Water Quality Incident Reporting & Response Platform
> **Smart India Hackathon 2026** • Problem Statement 54 (Software Category)  
> **Team ID:** 54 • **Team Members:** Ayush | Hitesh Yadav | Abhiram  
> *"From citizen report to verified resolution."*  
> *"One source. One incident. One accountable resolution trail."*

---

## 📌 Executive Overview

Across India, while over **15.89 Crore rural household tap-water connections** have been established (82.1% coverage under Jal Jeevan Mission), sustaining drinking water quality and accountability remains the primary challenge. 

**JalSentry** closes the loop between first citizen observation and certified field remediation by addressing the **4 Operational Gaps**:

1. **Fragmented Reporting**: Replaced informal WhatsApp / verbal complaints with a GPS, QR-tagged, and photo-verified citizen progressive web application.
2. **Ambiguous Source Identification**: Standardized water source registries with QR placards and PostGIS `ST_DWithin` proximity detection.
3. **Manual Prioritization**: Intelligent risk-scoring engine factoring contamination severity, vulnerable demographic centers (Schools, Anganwadis, PHCs), and report cluster velocity.
4. **Uncertain Closure**: Mandatory on-site digital Field Test Kit (FTK) validation according to Indian Standard **BIS 10500 : 2012**, before/after photo evidence, and certified authority sign-off with citizen notification.

---

## 🏗️ Technical Architecture (6-Layer Design)

```
┌────────────────────────────────────────────────────────────────────────┐
│                        LAYER 1: CLIENT PORTALS                         │
│  📱 Citizen PWA            🛠️ Field Worker FTK       🏛️ Authority Map  │
│  (GPS, QR, Offline Queue)   (Checklist, BIS 10500)    (SLA, Clusters)  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ REST / JSON (Zod Validated)
┌───────────────────────────────────▼────────────────────────────────────┐
│                  LAYER 2: BACKEND ENGINE (Node.js 24)                  │
│  • PostGIS ST_DWithin Clustering  • Multi-factor Risk Scoring Engine   │
│  • SLA Countdown & Escalations    • OpenAPI 3.0 / Swagger Interactive  │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                 LAYER 3 & 4: DATA & OFFLINE RESILIENCE                 │
│  • PostgreSQL / SQLite In-Memory  • Local Offline Queue (Simulated)    │
│  • Water Asset Geometries         • Photo & Evidence Cloud Storage     │
└────────────────────────────────────────────────────────────────────────┘
```

---

## 🔄 The 9-Step Accountable Resolution Journey

Every report flows through an immutable, traceable lifecycle:

1. **REPORT**: Citizen notices water anomaly (odour, turbid rust, chemical taste, sewage leak, illness) and files report.
2. **IDENTIFY**: Scanned QR tag or automatic GPS coordinates link report to a specific Gram Panchayat water asset.
3. **EVIDENCE**: Geotagged photograph, timestamp, and severity rating are recorded.
4. **GROUP**: PostGIS `ST_DWithin` detects and clusters multiple complaints within 150m into a single high-priority zone.
5. **PRIORITIZE**: Risk scoring formula (0–100) dynamically evaluates health threat, school vicinity, and sets target SLA (18h for Critical).
6. **ACTION**: Water Authority dispatches certified Field Worker (*Jal Sahayak*).
7. **VERIFY**: Worker arrives on-site and performs digital **Field Test Kit (FTK)** parameters (pH, Turbidity, TDS, Free Chlorine, H2S Coliform).
8. **CLOSURE**: Corrective action executed (shock chlorination, pipeline clamp) followed by post-repair FTK testing proving water is safe.
9. **INFORM**: District Executive Engineer approves verified closure; automated resolution update broadcasted to citizens.

---

## 🧪 BIS 10500 : 2012 Drinking Water Quality Parameters

The platform's digital FTK engine evaluates field readings against standard Indian limits:

| Parameter | Permissible Limit | JalSentry Evaluation Rule |
| :--- | :--- | :--- |
| **pH** | 6.5 – 8.5 | Alert if `< 6.5` (Acidic) or `> 8.5` (Alkaline) |
| **Turbidity** | Max 5.0 NTU | Alert if `> 5.0 NTU` |
| **Total Dissolved Solids (TDS)**| < 500 mg/L | Alert if `> 1000 mg/L` |
| **Free Residual Chlorine** | Min 0.2 mg/L | **Non-compliant if `< 0.2 mg/L`** (Insufficient disinfection) |
| **H2S / Coliform Vial** | 0 CFU / 100 ml | **BIOHAZARD ALERT if `Positive`** (Faecal contamination) |
| **Nitrate** | Max 45 mg/L | Alert if `> 45 mg/L` |
| **Fluoride** | Max 1.5 mg/L | Alert if `> 1.5 mg/L` |

---

## 🚀 Quick Start Guide

### Prerequisites
- Node.js 20+ (Node.js 24 LTS recommended)
- npm 10+

### Installation & Execution

1. **Clone repository & install dependencies:**
   ```bash
   npm run install:all
   ```

2. **Start the complete platform (Backend + Frontend simultaneously):**
   ```bash
   npm run dev
   ```

3. **Or build and run single unified production server:**
   ```bash
   npm run build
   npm start
   ```

4. **Access the platform in your browser:**
   - **Frontend Application & Persona Switcher:** `http://localhost:5173` (or `http://localhost:5000`)
   - **Interactive OpenAPI / Swagger Documentation:** `http://localhost:5000/api/docs`
   - **API Healthcheck:** `http://localhost:5000/api/health`

5. **Run automated end-to-end verification test suite:**
   ```bash
   npm test
   ```

---

## 🎯 Evaluator Demo Walkthrough

### 1. Citizen Portal
- Switch to the **Citizen PWA** tab from the top navigation.
- Click on one of the quick preset water points (e.g. `JS-RAJ-1084` or `JS-DEL-0412`).
- Select water problems (e.g., *Discoloration* and *Foul Odour*).
- Notice the photographic evidence selector with real field images.
- Toggle the **Offline Mode** switch in the top bar to simulate low village connectivity; submit the report and observe it queued locally. Toggle back to **Live Sync** and click **Sync** to watch it cluster seamlessly!
- Switch to the **Track Status** tab and enter `REP-2026-101` to view the 9-step resolution journey.

### 2. Field Worker Portal
- Switch to **Field Inspector** tab.
- Select work order `CLUST-2026-01` (assigned to *Sunita Meena*).
- Observe the live **Digital FTK Testing Form** pre-loaded with BIS 10500 parameters.
- Notice instant compliance warnings for high pH, high turbidity, and Coliform contamination.
- Inspect the corrective remediation form (Shock Chlorination, pipeline joint repair) and post-repair proof photo.
- Click **Submit Field FTK & Request Certified Resolution Sign-Off**.

### 3. Authority Command Center
- Switch to **Command Center** tab.
- Review executive KPI tiles: Monitored Sources, Potability Index %, Active Clusters, and SLA warnings.
- Interact with the **Geospatial Map** showing dark CartoDB tiles and 150m `ST_DWithin` radius circles.
- Click **Sign-Off Closure** on any repaired work order to review before/after FTK chemistry and grant official district sign-off.
- Click **Source QR Registry** to generate, view, and print official branded **Jal Jeevan Mission QR Placards** with downloadable PNGs!
- Click **Export JJM CSV** to instantly download compliance audit spreadsheets.

---

## 🏆 Smart India Hackathon 2026 Alignment

- **SDG 6**: Clean Water and Sanitation
- **SDG 3**: Good Health and Well-Being
- **SDG 11**: Sustainable Cities and Communities
- **Scale Model**: Adaptable from single Gram Panchayat up to all **264,211 Gram Panchayats** across India.

