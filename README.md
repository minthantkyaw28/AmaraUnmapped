# Amara Unmapped

> *War displaces a worker once. AI is about to displace them a second time. No one is mapping this intersection. We are.*

**World Bank Youth Summit — UNMAPPED Challenge submission**

Amara Unmapped is a 3D geospatial intelligence dashboard that tracks *dual displacement*: the compounding crisis where conflict forces workers across international borders, and AI-driven automation then threatens to displace them a second time inside the host economies where they sought safety. It surfaces both displacements simultaneously — on the same globe, on the same timeline — for the first time.

---

## The Problem

When war breaks out, workers flee. But the sectors that absorb them in host countries — warehouse logistics in Poland, garment manufacturing in Thailand, palm oil processing in Malaysia, domestic care across Europe — are precisely the sectors most exposed to automation. A Ukrainian warehouse worker who escapes Kharkiv to Warsaw faces an 87% automation risk in the very role that gave her refuge. A Rakhine fisherman sheltering in Thailand takes garment work rated 85% automatable. The first displacement is documented. The second is invisible to policymakers.

Humanitarian agencies track refugees. Labor economists track automation. Nobody tracks the intersection. Amara Unmapped is built on the thesis that a labor market intervention ignoring automation risk will protect workers for three years and strand them in the fourth — and a skills portability compact that doesn't account for which host-country sectors are absorbing displaced workers will train people for jobs that no longer exist by the time training is complete.

---

## What It Does

### The Globe

A full-screen 3D globe renders three simultaneous data layers — all driven by the same timeline scrubber:

**Skill-flow arcs** connect origin conflict regions to host countries as animated great-circle arcs. Color encodes ISCO-08 occupation group, so you can see whether it is managers, machine operators, or elementary workers flowing through each corridor. Arc width scales with volume. When the dual-displacement overlay is active, arc endpoint colors shift from blue → orange → red as automation risk rises, visually burning the corridors most at risk.

**Instability towers** rise as stacked hexagonal columns over host cities. Each of five color-coded segments represents a distinct instability dimension measured from real econometric data: social cohesion stress, labor absorption gap, wage suppression, informal economy expansion, and returns-to-education collapse. Tower height encodes magnitude — cities absorbing large displaced populations under poor governance conditions tower visibly over those with stronger institutions.

**Conflict event markers** plot ACLED-sourced events (battles, explosions, civilian violence, protests, strategic developments) as color-coded circles over origin territories, with radius proportional to severity. These show the push factor — the ongoing destruction driving the outflows the arcs represent.

### Timeline Scrubber & Animation

A D3-powered range scrubber spans the full crisis timeline — 2022 to 2024 for Ukraine, 2021 to 2024 for Myanmar. Key historical anchor events appear as colored vertical tick marks: invasion dates, mass exodus peaks, mobilization laws, major military offensives. Dragging the handles filters which flows, towers, and events appear.

A month-by-month animation player steps through the crisis frame by frame. Arcs, towers, and conflict markers reveal *cumulatively* as time advances — new corridors open, instability accumulates, conflict events layer in — so the viewer witnesses the crisis building rather than seeing a static endpoint. Each month carries a natural-language summary of the key dynamic at that moment.

### Two Crisis Contexts

| Context | Origin regions | Primary host countries |
|---|---|---|
| **Ukraine → Europe** | Kharkiv, Donetsk, Luhansk, Zaporizhzhia, Kyiv | Poland, Germany, Czechia, UK, Moldova, Romania, Austria, Norway, Sweden, Canada |
| **Myanmar → ASEAN** | Rakhine, Sagaing, Chin, Kayah, Kayin | Thailand, Bangladesh, Malaysia, India, Japan, Singapore, South Korea, Australia |

Switching contexts flies the camera to the relevant region and reloads all data layers. Additional contexts can be added by dropping a new JSON config file — the architecture is fully parameterised.

### Policymaker Interface

The FCV-Jobs Joint Policy Dashboard surfaces six metrics that evolve as the animation advances through the crisis timeline: cumulative displaced workers, share of workers entering high-automation sectors, wage gap versus host-country peers, which host countries are actively absorbing (and which have closed), credential recognition bottleneck status, and the peak dual-displacement corridor by composite score. Designed for World Bank FCV and Jobs group staff assessing where to direct upskilling compacts and bilateral labor agreements.

### Displaced Worker Interface

"What Is My Path?" shows three scenario cards per context that shift through three phases as the crisis evolves — acute crisis, absorption, and dual-risk. Each card names an origin region, a destination country, the sector the worker likely entered, the automation risk percentage, and a concrete forward pathway toward a safer ISCO occupation group. The scenarios are derived from UNHCR cohort profiles mapped to ISCO-08.

### Second Displacement Overlay

A toggle button activates the automation risk overlay. Arc destination endpoints recolor by dual-displacement composite score. A ranked corridor panel lists the most dangerous corridors — the combinations of origin, destination, and occupation group where workers are both highly concentrated and most exposed to the second displacement. Scores update as the animation frame advances, reflecting how risk evolves over time as corridors mature and automation adoption accelerates.

### Econometric Sparklines

Three sparkline charts update per host country and context: sector wage growth index, returns-to-education premium for displaced workers versus resident workers, and informal employment share. These surface the econometric signal beneath the visual — wage suppression and informality expanding as displacement volumes rise, returns to education collapsing for displaced cohorts who cannot get credentials recognized.

---

## Data Sources

All data is fetched from open public APIs, ingested into Parquet, and queried directly by DuckDB at runtime — no database server required.

| Layer | Source | License |
|---|---|---|
| Refugee flows — Ukraine | UNHCR Refugee Data Finder API, population + demographics, country-of-origin queries for UKR | CC BY |
| Refugee flows — Myanmar | UNHCR Refugee Data Finder API, population + demographics, country-of-origin queries for MMR | CC BY |
| Conflict events — Ukraine | ACLED — Armed Conflict Location & Event Data, Ukraine 2021–2026 | CC BY 4.0 (non-commercial) |
| Conflict events — Myanmar | ACLED — Armed Conflict Location & Event Data, Myanmar 2021–2026 | CC BY 4.0 (non-commercial) |
| Sector wage growth | ILOSTAT — wage indices by sector and country | CC BY |
| Informal employment share | ILOSTAT — informal employment by economy | CC BY |
| Returns to education | World Bank World Development Indicators API | CC BY 4.0 |
| Governance indicators | World Bank Worldwide Governance Indicators (WGI) — calibrates instability segment values | CC BY 4.0 |
| Automation risk baseline | Frey & Osborne (2013), *The Future of Employment*, Oxford Martin School | Academic / Public |
| LMIC automation calibration | ILO task content indices — adjusts Frey-Osborne US baseline for low- and middle-income labor markets | CC BY |
| Myanmar livelihood profiles | IOM Displacement Tracking Matrix (DTM), Myanmar 2021–2024 | CC BY |
| Ukraine ISCO labor composition | State Statistics Service of Ukraine (Derzhstat), Labor Force Survey 2019 | Open / Public |

### Dual-Displacement Score Methodology

The composite score per corridor is:

```
composite = base_automation_probability × lmic_multiplier × first_displacement_severity × second_displacement_exposure
```

The `lmic_multiplier` by ISCO major group ranges from **0.85** (managers, ISCO-1) to **1.10** (elementary occupations, ISCO-9). This reflects that low-wage host labor markets automate elementary tasks faster relative to the Frey-Osborne US baseline, while credential recognition barriers slow automation adoption for high-skill roles. Ukraine's pre-war economy was structurally comparable to the Frey-Osborne baseline for ISCO 4–8, so those groups carry a multiplier of 1.00. Every weight is documented and adjustable in the context JSON config.

---

## Architecture

```
amara-unmapped/
├── backend/
│   └── main.py              FastAPI, single file, DuckDB reads Parquet directly
├── contexts/
│   ├── ukraine-europe.json  Crisis context config: origins, hosts, ISCO mappings, anchor events
│   └── myanmar-asean.json
├── data/
│   ├── raw/                 Original CSVs + JSON from upstream APIs, with full source citations
│   └── processed/           Parquet files: flows, events, wages, instability, dual_displacement,
│                            returns_to_education, automation_scores
├── frontend/
│   └── src/
│       ├── components/      Globe, TimelineScrubber, FlowAnimationPlayer,
│       │                    DualInterfacePanel, DualDisplacementToggle,
│       │                    EconometricSparklines, HonestLimitsPanel, ContextSwitcher
│       └── lib/             store.ts (Zustand), api.ts, isco_colors.ts, data layer
└── mappings/                ISCO-08 → ESCO and ISCO-08 → O*NET occupation crosswalks
```

**Frontend:** Vite + React 18 + TypeScript (strict) + Tailwind CSS  
**Globe:** MapLibre GL JS v5 (globe projection, no Mapbox token) + deck.gl v9 ArcLayer / ColumnLayer / ScatterplotLayer via MapboxOverlay  
**Basemap:** OpenFreeMap Positron — no API key, no usage limits  
**Charts:** Recharts (sparklines) + D3 v7 (timeline scrubber)  
**State:** Zustand — context, date range, animation frame, interface mode, dual-displacement toggle  
**Backend:** FastAPI + DuckDB + Polars — stateless, no DB server, queries `.parquet` on disk  
**Ingestion:** `data/ingest_run.py` + `data/ingest.ipynb` — fetches, cleans, normalises, and writes all Parquet layers

---

## Running Locally

Data is pre-ingested. No re-ingest or API credentials needed for a full demo.

```bash
# Backend
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8001

# Frontend (new terminal)
cd frontend
npm install
npm run dev        # Vite dev server on :5173 — proxies /api → :8001
```

Open `http://localhost:5173`. Works fully offline after install.

---

## Vision and Mission

**Vision:** A world in which every displaced worker's skills, risks, and pathways are visible — not just to the international agencies trying to help them, but to the policymakers designing the labor markets they are entering and the employers deciding whether to hire or automate.

**Mission:** To build the analytical infrastructure that makes the second displacement legible before it happens at scale — so that upskilling compacts, bilateral labor agreements, credential recognition frameworks, and social protection systems can be designed with dual displacement in mind from the start, not retrofitted after millions of workers are already stranded.

The dashboard is a proof of concept. Every displacement corridor with UNHCR flow data, ACLED conflict coverage, and World Bank WDI access can be added as a new context JSON. The scoring model is fully transparent — every multiplier documented, every weight adjustable, every data source cited with license. The name is deliberate. Pandora's box cannot be closed. But the people caught between conflict displacement and automation displacement can at least be *seen*.

---

## Honest Limits

The automation scores are probabilistic, not deterministic. Frey-Osborne estimates are 10-year-horizon forecasts made against the US labor market in 2013 — LMIC calibration adjusts for structural differences but cannot eliminate model uncertainty. Flow data from UNHCR captures registered movements; significant informal and unregistered movement is undercounted, particularly for Myanmar. Instability segment values are composite indices built from WDI and WGI indicators — they reflect economic and governance conditions, not direct measurement of worker outcomes. All estimated figures are marked as such in the UI.

---

## Hackathon

**World Bank Youth Summit · Challenge 05 UNMAPPED**  
MIT Club of Northern California + MIT Club of Germany

**Team:** Min Thant Kyaw · m.kyaw@se25.qmul.ac.uk  
**Submission tag:** `v1.0-submission`

---

## License

Code: **MIT**  
Data: see individual source licenses above — ACLED is non-commercial CC BY 4.0; UNHCR, World Bank, ILO, and IOM data are open CC BY.
