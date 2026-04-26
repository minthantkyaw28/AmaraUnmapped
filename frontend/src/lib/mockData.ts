// Full mock data layer — covers all visual elements (flows, events, instability, signals, corridors)
// Real API data is merged on top when available. This ensures the UI always looks rich.

import type { FlowRecord, EventRecord, InstabilitySegment, Signals, DualDisplacementCorridor } from './api'

export const EXTENDED_HOST_COORDS: Record<string, [number, number]> = {
  DEU: [13.40, 52.52], AUT: [16.37, 48.21], NOR: [10.75, 59.91], SWE: [18.07, 59.33],
  FIN: [24.94, 60.17], CAN: [-75.70, 45.42], ITA: [12.49, 41.90], ESP: [-3.70, 40.42],
  NLD: [4.90, 52.37],  BEL: [4.35, 50.85],
  JPN: [139.69, 35.69], KOR: [126.98, 37.57],
  AUS: [149.13, -35.31], SGP: [103.82, 1.35],
}

// ── Displacement curve ────────────────────────────────────────────────────────
function curve(year: number, month: number, peakYear: number, peakMonth: number, base: number): number {
  const t = (year - peakYear) * 12 + (month - peakMonth)
  if (t < -8) return 0
  if (t < 0)  return Math.round(base * 0.15 * Math.exp(0.35 * (t + 8)) * (0.8 + Math.random() * 0.2))
  return Math.round(base * Math.exp(-0.06 * t) * (0.65 + Math.random() * 0.35))
}

// ── FLOWS ─────────────────────────────────────────────────────────────────────
export function generateMockFlows(context: string): FlowRecord[] {
  const flows: FlowRecord[] = []

  if (context === 'ukraine-europe') {
    const origins = ['Kharkiv', 'Donetsk', 'Kyiv', 'Luhansk', 'Zaporizhzhia']
    const dests: Record<string, number> = {
      POL:4.0, DEU:3.2, CZE:1.8, GBR:1.4, AUT:1.0, NOR:0.7, SWE:1.1,
      CAN:0.6, ITA:0.8, NLD:0.9, BEL:0.6, MDA:0.5, ROU:0.5, USA:0.7,
    }
    const iscoPool = [1,1,2,2,2,3,3,4,4,5,5,7,7,8,9,9]
    for (let year = 2022; year <= 2024; year++) {
      for (let month = 1; month <= 12; month++) {
        for (const origin of origins) {
          for (const [dest, scale] of Object.entries(dests)) {
            const vol = Math.round(curve(year, month, 2022, 3, 900) * scale)
            if (vol < 30) continue
            flows.push({
              origin_unit: origin, dest_country: dest, year, month,
              isco_major: iscoPool[Math.floor(Math.random() * iscoPool.length)],
              volume: vol, velocity: Math.round((Math.random() - 0.35) * 250),
              context_id: context,
            })
          }
        }
      }
    }
  }

  if (context === 'myanmar-asean') {
    const origins = ['Rakhine', 'Sagaing', 'Chin', 'Kayah', 'Kayin']
    const dests: Record<string, number> = {
      THA:3.5, BGD:2.0, MYS:1.8, IND:1.2, JPN:0.9, SGP:0.7,
      KOR:0.5, AUS:0.4, GBR:0.5, USA:0.5, CAN:0.3,
    }
    const iscoPool = [5,5,6,6,7,7,8,8,9,9,9,3,4]
    for (let year = 2021; year <= 2024; year++) {
      for (let month = 1; month <= 12; month++) {
        for (const origin of origins) {
          for (const [dest, scale] of Object.entries(dests)) {
            const vol = Math.round(curve(year, month, 2021, 4, 700) * scale)
            if (vol < 30) continue
            flows.push({
              origin_unit: origin, dest_country: dest, year, month,
              isco_major: iscoPool[Math.floor(Math.random() * iscoPool.length)],
              volume: vol, velocity: Math.round((Math.random() - 0.45) * 180),
              context_id: context,
            })
          }
        }
      }
    }
  }

  return flows
}

// ── EVENTS (ACLED conflict circles) ──────────────────────────────────────────
const UKR_EVENT_CLUSTERS: { lat: number; lng: number; type: string; intensity: number }[] = [
  { lat: 49.99, lng: 36.23, type: 'Battles', intensity: 0.95 },                // Kharkiv
  { lat: 48.00, lng: 37.80, type: 'Battles', intensity: 0.90 },                // Donetsk
  { lat: 48.57, lng: 39.33, type: 'Battles', intensity: 0.85 },                // Luhansk
  { lat: 47.84, lng: 35.17, type: 'Explosions/Remote violence', intensity: 0.80 }, // Zaporizhzhia
  { lat: 50.45, lng: 30.52, type: 'Explosions/Remote violence', intensity: 0.60 }, // Kyiv
  { lat: 46.63, lng: 32.62, type: 'Battles', intensity: 0.75 },                // Kherson
  { lat: 48.51, lng: 34.61, type: 'Explosions/Remote violence', intensity: 0.55 }, // Dnipro
  { lat: 49.23, lng: 28.47, type: 'Strategic developments', intensity: 0.30 }, // Vinnytsia
  { lat: 48.30, lng: 25.34, type: 'Protests', intensity: 0.20 },               // Chernivtsi
  { lat: 47.55, lng: 33.38, type: 'Violence against civilians', intensity: 0.65 }, // Kryvyi Rih
]

const MMR_EVENT_CLUSTERS: { lat: number; lng: number; type: string; intensity: number }[] = [
  { lat: 20.50, lng: 92.90, type: 'Battles', intensity: 0.90 },                // Rakhine
  { lat: 22.35, lng: 95.98, type: 'Battles', intensity: 0.85 },                // Sagaing
  { lat: 22.01, lng: 93.54, type: 'Explosions/Remote violence', intensity: 0.80 }, // Chin
  { lat: 19.75, lng: 97.26, type: 'Battles', intensity: 0.75 },                // Kayah
  { lat: 17.00, lng: 97.80, type: 'Violence against civilians', intensity: 0.70 }, // Kayin
  { lat: 16.87, lng: 96.20, type: 'Protests', intensity: 0.40 },               // Yangon
  { lat: 21.97, lng: 96.08, type: 'Strategic developments', intensity: 0.50 }, // Mandalay
  { lat: 18.33, lng: 97.02, type: 'Battles', intensity: 0.65 },                // Mon
  { lat: 20.12, lng: 94.00, type: 'Violence against civilians', intensity: 0.60 }, // Magway
  { lat: 23.50, lng: 97.40, type: 'Explosions/Remote violence', intensity: 0.55 }, // Shan
]

export function generateMockEvents(context: string, fromDate: string, toDate: string): EventRecord[] {
  const events: EventRecord[] = []
  const clusters = context === 'ukraine-europe' ? UKR_EVENT_CLUSTERS : MMR_EVENT_CLUSTERS
  const from = new Date(fromDate)
  const to   = new Date(toDate)

  for (const cluster of clusters) {
    // Generate ~3-8 events per cluster within the date range
    const count = Math.floor(3 + Math.random() * 6)
    for (let i = 0; i < count; i++) {
      const d = new Date(from.getTime() + Math.random() * (to.getTime() - from.getTime()))
      events.push({
        date: d.toISOString().slice(0, 10),
        latitude:  cluster.lat + (Math.random() - 0.5) * 0.8,
        longitude: cluster.lng + (Math.random() - 0.5) * 0.8,
        severity: Math.round(cluster.intensity * 8 + Math.random() * 2),
        type: cluster.type,
        country: context === 'ukraine-europe' ? 'Ukraine' : 'Myanmar',
        context_id: context,
      })
    }
  }
  return events
}

// ── INSTABILITY TOWERS ────────────────────────────────────────────────────────
const SEGMENTS = [
  'social_cohesion_stress',
  'labor_absorption_gap',
  'wage_suppression',
  'informal_economy_expansion',
  'returns_to_education_collapse',
] as const

const UKR_TOWER_VALS: Record<string, Record<string, number>> = {
  POL: { social_cohesion_stress:0.82, labor_absorption_gap:0.74, wage_suppression:0.68, informal_economy_expansion:0.45, returns_to_education_collapse:0.71 },
  DEU: { social_cohesion_stress:0.55, labor_absorption_gap:0.60, wage_suppression:0.50, informal_economy_expansion:0.30, returns_to_education_collapse:0.65 },
  CZE: { social_cohesion_stress:0.70, labor_absorption_gap:0.65, wage_suppression:0.62, informal_economy_expansion:0.40, returns_to_education_collapse:0.58 },
  GBR: { social_cohesion_stress:0.48, labor_absorption_gap:0.55, wage_suppression:0.45, informal_economy_expansion:0.25, returns_to_education_collapse:0.60 },
  MDA: { social_cohesion_stress:0.88, labor_absorption_gap:0.80, wage_suppression:0.78, informal_economy_expansion:0.72, returns_to_education_collapse:0.82 },
  ROU: { social_cohesion_stress:0.75, labor_absorption_gap:0.70, wage_suppression:0.65, informal_economy_expansion:0.60, returns_to_education_collapse:0.68 },
  NOR: { social_cohesion_stress:0.35, labor_absorption_gap:0.42, wage_suppression:0.30, informal_economy_expansion:0.18, returns_to_education_collapse:0.40 },
  AUT: { social_cohesion_stress:0.52, labor_absorption_gap:0.58, wage_suppression:0.48, informal_economy_expansion:0.32, returns_to_education_collapse:0.55 },
}

const MMR_TOWER_VALS: Record<string, Record<string, number>> = {
  THA: { social_cohesion_stress:0.85, labor_absorption_gap:0.78, wage_suppression:0.82, informal_economy_expansion:0.90, returns_to_education_collapse:0.88 },
  BGD: { social_cohesion_stress:0.90, labor_absorption_gap:0.85, wage_suppression:0.88, informal_economy_expansion:0.92, returns_to_education_collapse:0.87 },
  MYS: { social_cohesion_stress:0.72, labor_absorption_gap:0.68, wage_suppression:0.75, informal_economy_expansion:0.80, returns_to_education_collapse:0.70 },
  IND: { social_cohesion_stress:0.80, labor_absorption_gap:0.75, wage_suppression:0.78, informal_economy_expansion:0.85, returns_to_education_collapse:0.76 },
  SGP: { social_cohesion_stress:0.40, labor_absorption_gap:0.45, wage_suppression:0.35, informal_economy_expansion:0.28, returns_to_education_collapse:0.42 },
  JPN: { social_cohesion_stress:0.38, labor_absorption_gap:0.50, wage_suppression:0.42, informal_economy_expansion:0.22, returns_to_education_collapse:0.55 },
}

export function generateMockInstability(context: string): InstabilitySegment[] {
  const segs: InstabilitySegment[] = []
  const towerVals = context === 'ukraine-europe' ? UKR_TOWER_VALS : MMR_TOWER_VALS
  const startYear = context === 'ukraine-europe' ? 2022 : 2021

  for (const [country, vals] of Object.entries(towerVals)) {
    for (let year = startYear; year <= 2024; year++) {
      for (let month = 1; month <= 12; month++) {
        for (const seg of SEGMENTS) {
          const base = vals[seg] ?? 0
          // Value grows over time (instability accumulates)
          const t = (year - startYear) * 12 + month
          const v = Math.min(1, base * (0.5 + Math.min(t / 24, 0.5)) * (0.9 + Math.random() * 0.1))
          segs.push({ country, year, month, segment: seg, value: v, context_id: context })
        }
      }
    }
  }
  return segs
}

// ── SIGNALS (sparklines) ──────────────────────────────────────────────────────
export function generateMockSignals(context: string, hostCountry: string): Signals {
  const startYear = context === 'ukraine-europe' ? 2022 : 2021
  const wage_growth = []
  const informal_employment = []

  for (let year = startYear; year <= 2024; year++) {
    for (let month = 1; month <= 12; month++) {
      const t = (year - startYear) * 12 + month
      // Wage index: starts high, dips as displaced workers flood market, slowly recovers
      const wageBase = context === 'ukraine-europe' ? 105 : 98
      const wageIdx = wageBase - 8 * Math.exp(-0.05 * t) * Math.sin(t * 0.3) + t * 0.12 + (Math.random() - 0.5) * 2
      wage_growth.push({ country: hostCountry, sector: 'all', year, month, wage_index: Math.round(wageIdx * 10) / 10 })

      const infShare = context === 'ukraine-europe'
        ? 0.18 + 0.08 * (1 - Math.exp(-0.07 * t)) + (Math.random() - 0.5) * 0.02
        : 0.55 + 0.12 * (1 - Math.exp(-0.05 * t)) + (Math.random() - 0.5) * 0.03
      informal_employment.push({ year, month, informal_share: Math.round(infShare * 1000) / 1000 })
    }
  }

  const returns_to_education = [
    { country: hostCountry, education_level: 'secondary', premium: context === 'ukraine-europe' ? 0.22 : 0.14, cohort_displaced_bool: false, context_id: context },
    { country: hostCountry, education_level: 'tertiary',  premium: context === 'ukraine-europe' ? 0.41 : 0.28, cohort_displaced_bool: false, context_id: context },
    { country: 'displaced', education_level: 'secondary', premium: context === 'ukraine-europe' ? 0.08 : 0.04, cohort_displaced_bool: true,  context_id: context },
    { country: 'displaced', education_level: 'tertiary',  premium: context === 'ukraine-europe' ? 0.19 : 0.10, cohort_displaced_bool: true,  context_id: context },
  ]

  return { wage_growth, returns_to_education, informal_employment }
}

// ── DUAL DISPLACEMENT CORRIDORS ───────────────────────────────────────────────
export function generateMockDDCorridors(context: string): DualDisplacementCorridor[] {
  if (context === 'ukraine-europe') return [
    { origin_unit:'Kharkiv', dest_country:'POL', isco_major:9, composite_score:0.89, lmic_adjusted_score:0.89, base_automation_score:0.82, first_displacement_score:0.95, second_displacement_score:0.89, volume:4200, sector:'Warehouse & logistics', rank:1, context_id:context },
    { origin_unit:'Donetsk', dest_country:'DEU', isco_major:8, composite_score:0.76, lmic_adjusted_score:0.76, base_automation_score:0.71, first_displacement_score:0.88, second_displacement_score:0.76, volume:3100, sector:'Machine operators', rank:2, context_id:context },
    { origin_unit:'Kyiv',    dest_country:'DEU', isco_major:5, composite_score:0.62, lmic_adjusted_score:0.62, base_automation_score:0.58, first_displacement_score:0.70, second_displacement_score:0.62, volume:2800, sector:'Services & sales', rank:3, context_id:context },
    { origin_unit:'Luhansk', dest_country:'CZE', isco_major:7, composite_score:0.58, lmic_adjusted_score:0.58, base_automation_score:0.54, first_displacement_score:0.72, second_displacement_score:0.58, volume:1900, sector:'Craft trades', rank:4, context_id:context },
    { origin_unit:'Zaporizhzhia', dest_country:'AUT', isco_major:9, composite_score:0.54, lmic_adjusted_score:0.54, base_automation_score:0.50, first_displacement_score:0.65, second_displacement_score:0.54, volume:1600, sector:'Elementary occupations', rank:5, context_id:context },
    { origin_unit:'Kharkiv', dest_country:'GBR', isco_major:4, composite_score:0.44, lmic_adjusted_score:0.44, base_automation_score:0.40, first_displacement_score:0.55, second_displacement_score:0.44, volume:1400, sector:'Clerical support', rank:6, context_id:context },
    { origin_unit:'Kyiv',    dest_country:'NOR', isco_major:2, composite_score:0.28, lmic_adjusted_score:0.28, base_automation_score:0.25, first_displacement_score:0.35, second_displacement_score:0.28, volume:900,  sector:'Professionals', rank:7, context_id:context },
  ]

  return [
    { origin_unit:'Rakhine', dest_country:'THA', isco_major:9, composite_score:0.92, lmic_adjusted_score:0.92, base_automation_score:0.85, first_displacement_score:0.96, second_displacement_score:0.92, volume:3800, sector:'Garment & textile', rank:1, context_id:context },
    { origin_unit:'Sagaing', dest_country:'MYS', isco_major:8, composite_score:0.80, lmic_adjusted_score:0.80, base_automation_score:0.74, first_displacement_score:0.85, second_displacement_score:0.80, volume:2900, sector:'Palm oil processing', rank:2, context_id:context },
    { origin_unit:'Rakhine', dest_country:'BGD', isco_major:9, composite_score:0.78, lmic_adjusted_score:0.78, base_automation_score:0.72, first_displacement_score:0.88, second_displacement_score:0.78, volume:2600, sector:'Day labour', rank:3, context_id:context },
    { origin_unit:'Chin',    dest_country:'IND', isco_major:6, composite_score:0.65, lmic_adjusted_score:0.65, base_automation_score:0.60, first_displacement_score:0.75, second_displacement_score:0.65, volume:2100, sector:'Agriculture', rank:4, context_id:context },
    { origin_unit:'Kayah',   dest_country:'JPN', isco_major:5, composite_score:0.38, lmic_adjusted_score:0.38, base_automation_score:0.35, first_displacement_score:0.45, second_displacement_score:0.38, volume:800,  sector:'Care economy', rank:5, context_id:context },
    { origin_unit:'Kayin',   dest_country:'SGP', isco_major:5, composite_score:0.32, lmic_adjusted_score:0.32, base_automation_score:0.28, first_displacement_score:0.40, second_displacement_score:0.32, volume:600,  sector:'F&B / hospitality', rank:6, context_id:context },
  ]
}

// ── CONTEXT CONFIG (anchor events) ───────────────────────────────────────────
export const MOCK_CONTEXT_CONFIGS = {
  'ukraine-europe': {
    timeline_anchor_events: [
      { date: '2022-02-24', label: 'Full invasion', severity: 'critical' },
      { date: '2022-03-15', label: 'Mass exodus peak', severity: 'critical' },
      { date: '2022-06-01', label: 'EU Temp Protection', severity: 'high' },
      { date: '2023-01-01', label: 'Winter offensive', severity: 'high' },
      { date: '2023-06-06', label: 'Kakhovka dam', severity: 'critical' },
      { date: '2024-02-24', label: '2yr mark', severity: 'medium' },
    ],
  },
  'myanmar-asean': {
    timeline_anchor_events: [
      { date: '2021-02-01', label: 'Military coup', severity: 'critical' },
      { date: '2021-04-10', label: 'Mass displacement', severity: 'critical' },
      { date: '2021-10-01', label: 'NUG resistance', severity: 'high' },
      { date: '2022-08-01', label: 'Amnesty wave', severity: 'medium' },
      { date: '2023-10-27', label: 'Operation 1027', severity: 'critical' },
      { date: '2024-04-01', label: 'Mandalay offensive', severity: 'high' },
    ],
  },
}

// ── TIMEFRAME-DRIVEN PANEL DATA ───────────────────────────────────────────────
export function getPolicyMetricsByFrame(context: string, year: number, month: number) {
  const t = (year - (context === 'ukraine-europe' ? 2022 : 2021)) * 12 + month

  if (context === 'ukraine-europe') {
    const displaced = Math.min(8_200_000, Math.round(400_000 + t * 210_000))
    const automation = t < 6 ? '~12,000 (est.)' : t < 18 ? '~85,000 (est.)' : '~340,000 (est.)'
    const wageGap = t < 3 ? '8%' : t < 12 ? '22%' : t < 24 ? '31%' : '38%'
    const hosts = t < 3 ? 'POL' : t < 6 ? 'POL, CZE' : t < 12 ? 'POL, DEU, CZE' : 'POL, DEU, CZE, GBR, AUT, NOR'
    return [
      { label: 'Cumulative displaced workers', value: displaced.toLocaleString(), flag: displaced > 2_000_000, est: true },
      { label: 'Workers in high-automation sectors', value: automation, flag: t > 12, est: true },
      { label: 'Wage gap vs. host-country peers', value: wageGap, flag: parseFloat(wageGap) > 20 },
      { label: 'Host countries actively absorbing', value: hosts, flag: false },
      { label: 'Credential recognition bottleneck', value: t < 12 ? 'Acute — 4/7 hosts reject UKR diplomas' : 'Partial — 2/7 hosts now accept', flag: t < 24 },
      { label: 'Peak dual-displacement corridor', value: t < 6 ? 'Kharkiv → POL ISCO-9' : t < 18 ? 'Donetsk → DEU ISCO-8' : 'Kharkiv → POL ISCO-9', flag: true },
    ]
  }

  const displaced = Math.min(3_100_000, Math.round(250_000 + t * 60_000))
  const automation = t < 6 ? '~8,000 (est.)' : t < 18 ? '~45,000 (est.)' : '~180,000 (est.)'
  const informalShare = t < 6 ? '58%' : t < 18 ? '67%' : '74%'
  const hosts = t < 3 ? 'THA' : t < 12 ? 'THA, BGD' : t < 24 ? 'THA, BGD, MYS' : 'THA, BGD, MYS, JPN, SGP'
  return [
    { label: 'Cumulative displaced workers', value: displaced.toLocaleString(), flag: displaced > 1_000_000, est: true },
    { label: 'Workers in high-automation sectors', value: automation, flag: t > 18, est: true },
    { label: 'Informal employment share in hosts', value: informalShare, flag: parseFloat(informalShare) > 65 },
    { label: 'Host countries actively absorbing', value: hosts, flag: false },
    { label: 'Documentation coverage', value: t < 12 ? '<20% documented' : t < 24 ? '~30% documented' : '~38% documented', flag: true },
    { label: 'Peak dual-displacement corridor', value: t < 12 ? 'Rakhine → THA ISCO-9' : 'Rakhine → MYS ISCO-8', flag: true },
  ]
}

export function getWorkerScenariosByFrame(context: string, year: number, month: number) {
  const t = (year - (context === 'ukraine-europe' ? 2022 : 2021)) * 12 + month

  if (context === 'ukraine-europe') {
    const phase = t < 6 ? 'crisis' : t < 18 ? 'absorption' : 'dual-risk'
    if (phase === 'crisis') return [
      { origin:'Kharkiv', dest:'Poland',       sector:'Emergency shelter / informal',   risk:'Immediate survival priority', path:'Register with PUP → access Temporary Protection status' },
      { origin:'Kyiv',    dest:'Germany',      sector:'Informal domestic / care work',  risk:'Skills underutilization acute', path:'Language course → credential recognition process' },
      { origin:'Donetsk', dest:'Czech Republic', sector:'Construction (informal)',      risk:'No contract — no protections', path:'Formalize via agency → ISCO-7 skilled trades' },
    ]
    if (phase === 'absorption') return [
      { origin:'Kharkiv', dest:'Poland',  sector:'Warehouse & logistics',  risk:'62% automation risk (est.)', path:'Digital literacy upskilling → ISCO-4 clerical' },
      { origin:'Kyiv',    dest:'Germany', sector:'Healthcare support',     risk:'28% automation risk',        path:'Nursing assistant cert → ISCO-3 technician' },
      { origin:'Luhansk', dest:'Norway',  sector:'Fish processing / food', risk:'71% automation risk (est.)', path:'Food safety cert → quality control supervisor' },
    ]
    return [
      { origin:'Kharkiv', dest:'Poland',  sector:'Warehouse & logistics',       risk:'87% automation risk — CRITICAL', path:'Reskill NOW: digital literacy → ISCO-4 clerical roles' },
      { origin:'Donetsk', dest:'Germany', sector:'Plant & machine operators',   risk:'79% automation risk',            path:'Mechatronics retraining → ISCO-7 craft roles' },
      { origin:'Kyiv',    dest:'Canada',  sector:'IT support / back-office',    risk:'34% automation risk',            path:'Cloud cert (AWS/Azure) → ISCO-2 professional roles' },
    ]
  }

  const phase = t < 6 ? 'crisis' : t < 18 ? 'absorption' : 'dual-risk'
  if (phase === 'crisis') return [
    { origin:'Rakhine', dest:'Bangladesh', sector:'Informal agriculture / day labour', risk:'Immediate safety priority',   path:'Register with IOM DTM → access humanitarian assistance' },
    { origin:'Sagaing', dest:'Thailand',   sector:'Undocumented border crossing',      risk:'No legal status — no protections', path:'MOU labor agreement → documented work permit' },
    { origin:'Chin',    dest:'India',      sector:'Domestic work (informal)',           risk:'Extreme vulnerability',       path:'Mizoram NGO networks → skills registration' },
  ]
  if (phase === 'absorption') return [
    { origin:'Rakhine', dest:'Thailand', sector:'Garment & textile',   risk:'72% automation risk (est.)', path:'Sewing → quality control → ISCO-7 craft' },
    { origin:'Kayah',   dest:'Malaysia', sector:'Palm oil & plantation', risk:'68% automation risk (est.)', path:'Equipment cert → ISCO-7 machinery operator' },
    { origin:'Kayin',   dest:'Japan',    sector:'Care economy / elder care', risk:'22% automation risk',   path:'JLPT N4 language → care worker cert → ISCO-5' },
  ]
  return [
    { origin:'Rakhine', dest:'Thailand',  sector:'Garment & textile',      risk:'85% automation risk — CRITICAL', path:'Reskill: quality control → ISCO-7, or Japan care economy pathway' },
    { origin:'Sagaing', dest:'Malaysia',  sector:'Palm oil processing',     risk:'78% automation risk',            path:'Equipment maintenance → ISCO-7 skilled trades' },
    { origin:'Kayah',   dest:'Singapore', sector:'F&B / hospitality service', risk:'55% automation risk',          path:'Hospitality cert → ISCO-5 supervisor track' },
  ]
}

export function getDDCorridorsByFrame(context: string, year: number, month: number) {
  const t = (year - (context === 'ukraine-europe' ? 2022 : 2021)) * 12 + month
  const all = generateMockDDCorridors(context)
  const count = t < 6 ? 2 : t < 18 ? 4 : all.length
  const growth = Math.min(1, 0.35 + t * 0.025)
  return all.slice(0, count).map(c => ({ ...c, composite_score: c.composite_score * growth, lmic_adjusted_score: c.lmic_adjusted_score * growth }))
}
