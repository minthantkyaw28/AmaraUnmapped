# Amara Unmapped — 90-Second Demo Script

**Challenge:** World Bank Youth Summit · UNMAPPED · Challenge 05
**Theme:** Dual Displacement — war strands workers once; AI strands them again
**Stack:** 100% open-source (MapLibre + deck.gl + FastAPI + DuckDB + Polars)

---

## Pre-Demo Setup Checklist

- [ ] Backend running: `cd amara-unmapped && .venv/bin/uvicorn backend.main:app --host 0.0.0.0 --port 8001`
- [ ] Frontend running: `cd amara-unmapped/frontend && npm run dev`
- [ ] Browser open at `http://localhost:5173`
- [ ] Context: Ukraine → Europe (default)
- [ ] Date range: 2022-01-01 → 2024-12-31 (default)
- [ ] Dual-displacement toggle: OFF (default)
- [ ] Interface mode: Policymaker (default)
- [ ] Screen resolution: 1920x1080, browser fullscreen

---

## Beat-by-Beat Script

### Beat 1 — The Human Story [0:00–0:12]

**Say:**
> "Meet Olena. Electrical engineer from Kharkiv. March 2022, she fled to Warsaw with two children.
> Her tertiary degree returned a 73% wage premium in Ukraine."

**UI Action:** Point to the Kharkiv → POL blue arc (ISCO-2, Professionals).
The arc is already visible on load — thick blue line, great-circle path over Poland.

---

### Beat 2 — First Displacement [0:12–0:28]

**Say:**
> "In Poland, that same degree returns 12%. The labor market absorbed her into warehouse logistics.
> That's the first displacement."

**UI Action:** Point to the Warsaw instability tower — the yellow `returns_to_education_collapse`
segment is visibly elevated. Point to the Econometric Signals panel (bottom-right):
wage index below baseline, RTE premium collapsed for the displaced cohort.

---

### Beat 3 — The Pivot [0:28–0:33]

**Say:**
> "Now watch what no other team will show you tonight."

**UI Action:** Pause. Make eye contact. Hand moves to the right panel.

---

### Beat 4 — Toggle: Second Displacement [0:33–0:50]

**UI Action:** Click **"Show Second Displacement"** button (top-right panel).
> Button turns orange: "Second Displacement ON"

**What happens on screen:**
- Arc target ends shift from blue → orange/red (automation-risk gradient)
- Kharkiv → POL arc: destination end pulses red (ISCO-9 high automation)
- Warsaw tower: orange glow intensifies
- DualDisplacementToggle panel expands → Top Corridors list appears

**Say:**
> "The warehouse logistics jobs absorbing displaced credentialed workers carry
> Frey-Osborne automation exposure of 0.84. War displaced Olena once.
> AI is about to displace her again.
> This is dual displacement — and the World Bank's FCV team and Jobs team
> don't currently talk to each other about it."

---

### Beat 5 — Context Switch: Myanmar [0:50–1:05]

**UI Action:** Click the **context dropdown** (top-center of screen).
Select **"Myanmar → ASEAN"**.

**What happens on screen:**
- Globe animates (1.5s fly) to Southeast Asia
- New arc set: Rakhine → THA, Sagaing → BGD, etc. — red/orange ISCO-9 dominant
- Towers reappear over Bangkok, Dhaka, Kuala Lumpur
- ACLED markers shift to Myanmar conflict events

**Say:**
> "Same engine. Different config file. Different story —
> informal, undocumented, ISCO-9 dominant.
> Garment workers in Mae Sot, automation exposure 0.79.
> We show our limits, not hide them."

**UI Action:** Optionally click "Limits & Sources" button (bottom-right) to flash the
Honest Limits panel, then close it immediately.

---

### Beat 6 — Policymaker View [1:05–1:30]

**UI Action:** Click **"Policymaker"** tab in the left panel (already selected by default).
Point to the metrics list.

**Say:**
> "For a Bank country economist in Warsaw:
> sector wage growth pre/post-shock from ILOSTAT.
> Returns-to-education collapse for the displaced cohort from World Bank WDI.
> Credential-recognition processing gap.
> And — for the first time in any tool — the second-shock timeline."

**UI Action:** Point to the Top Corridors list in the right panel (Kharkiv → POL ISCO-9, 2.9%).

**Say:**
> "Amara Unmapped isn't a dashboard.
> It's the missing infrastructure between the FCV portfolio and the Jobs agenda."

---

## Judge Q&A Cheat Sheet

| Question | Answer |
|---|---|
| Is this real data? | Yes. UNHCR RDF, ACLED (189k Ukraine + 80k Myanmar events), Frey-Osborne 2013, World Bank WDI. Full provenance in docs/DATA_PROVENANCE.md |
| How does the automation score work? | Frey-Osborne 2013 SOC→ISCO-08 crosswalk, adjusted by LMIC multipliers defined per-context. Score 0-1. |
| What's the composite score? | first_displacement_score × second_displacement_score. Heuristic index, not causal model. We say this explicitly in the Honest Limits panel. |
| Can it cover other conflict zones? | Yes. Adding South Sudan → East Africa requires one JSON context file + rerun of ingest. The schema is in contexts/_schema.json. |
| No Mapbox? | Correct. MapLibre GL JS v5 with OpenFreeMap tiles. Zero paid APIs. Globe projection built-in since MapLibre v5 (Jan 2025). |
| What does the World Bank actually do with this? | FCV team + Jobs team currently don't share pipeline. This tool creates the shared analytical surface. Policy entry point: sector-level upskilling compacts at the FCV-Jobs boundary. |

---

## Fallback One-Liner (if overrun on time)

> "Amara Unmapped: a 3D dashboard that opens the box on dual displacement —
> mapping how war strands worker skills at borders, and how AI is about to strand them
> a second time in the host economies that absorbed them.
> Built on 100% open-source tools and real public data."

---

*Demo script authored for World Bank Youth Summit UNMAPPED Challenge, April 2026.*
*Presenter: Min Thant Kyaw. Contact: m.kyaw@se25.qmul.ac.uk*
