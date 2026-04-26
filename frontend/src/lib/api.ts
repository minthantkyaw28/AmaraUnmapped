// Typed fetchers — Vite proxy routes /api → http://localhost:8001

const BASE = '/api'

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`)
  if (!res.ok) throw new Error(`API ${path}: ${res.status} ${res.statusText}`)
  return res.json() as Promise<T>
}

export interface ContextConfig {
  context_id: string
  display_name: string
  language: string
  origin: { country_iso3: string; subnational_geojson: string; primary_origin_units: string[] }
  host_countries: { iso3: string; name: string; lat: number; lng: number; absorbing_sectors: string[] }[]
  automation_calibration: { multiplier_by_isco_major: Record<string, number>; rationale: string }
  timeline_anchor_events: { date: string; label: string; severity: string }[]
  econometric_signals_to_surface: string[]
}

export interface FlowRecord {
  origin_unit: string; dest_country: string; year: number; month: number
  isco_major: number; volume: number; velocity: number; context_id: string
}

export interface EventRecord {
  date: string; latitude: number; longitude: number; severity: number
  type: string; country: string; context_id: string
}

export interface InstabilitySegment {
  country: string; year: number; month: number; segment: string; value: number; context_id: string
}

export interface WagePoint { country: string; sector: string; year: number; month: number; wage_index: number }
export interface RtePoint { country: string; education_level: string; premium: number; cohort_displaced_bool: boolean; context_id: string }
export interface InformalPoint { year: number; month: number; informal_share: number }

export interface Signals {
  wage_growth: WagePoint[]
  returns_to_education: RtePoint[]
  informal_employment: InformalPoint[]
}

export interface DualDisplacementCorridor {
  origin_unit: string; dest_country: string; sector: string; isco_major: number; volume: number
  base_automation_score: number; lmic_adjusted_score: number
  first_displacement_score: number; second_displacement_score: number
  composite_score: number; rank: number; context_id: string
}

export interface SourceRecord { name: string; url: string; access_date: string; citation: string; license: string }

export const api = {
  context: (id: string) => get<ContextConfig>(`/context/${id}`),

  flows: (contextId: string, fromDate?: string, toDate?: string) => {
    const p = new URLSearchParams({ context_id: contextId })
    if (fromDate) p.set('from_date', fromDate)
    if (toDate)   p.set('to_date', toDate)
    return get<FlowRecord[]>(`/flows?${p}`)
  },

  events: (contextId: string, fromDate?: string, toDate?: string) => {
    const p = new URLSearchParams({ context_id: contextId })
    if (fromDate) p.set('from_date', fromDate)
    if (toDate)   p.set('to_date', toDate)
    return get<EventRecord[]>(`/events?${p}`)
  },

  instability: (contextId: string, countryIso3?: string, date?: string) => {
    const p = new URLSearchParams({ context_id: contextId })
    if (countryIso3) p.set('country_iso3', countryIso3)
    if (date)        p.set('date', date)
    return get<InstabilitySegment[]>(`/instability?${p}`)
  },

  signals: (contextId: string, countryIso3: string) =>
    get<Signals>(`/signals?context_id=${contextId}&country_iso3=${countryIso3}`),

  dualDisplacement: (contextId: string) =>
    get<DualDisplacementCorridor[]>(`/dual_displacement?context_id=${contextId}`),

  sources: () => get<SourceRecord[]>('/sources'),
}
