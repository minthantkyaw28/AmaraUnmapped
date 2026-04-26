import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import { MapboxOverlay } from '@deck.gl/mapbox'
import { ArcLayer, ColumnLayer, ScatterplotLayer } from '@deck.gl/layers'
import type { Layer } from '@deck.gl/core'

import { useStore } from '../lib/store'
import { api, type FlowRecord, type EventRecord, type InstabilitySegment } from '../lib/api'
import { iscoRgb, automationRgb } from '../lib/isco_colors'
import { EXTENDED_HOST_COORDS, generateMockFlows, generateMockEvents, generateMockInstability, generateMockDDCorridors } from '../lib/mockData'

const BASEMAP_STYLE = 'https://tiles.openfreemap.org/styles/positron'

const ORIGIN_COORDS: Record<string, [number, number]> = {
  Kharkiv:     [36.23, 49.99],
  Donetsk:     [37.80, 48.00],
  Luhansk:     [39.33, 48.57],
  Zaporizhzhia:[35.17, 47.84],
  Kyiv:        [30.52, 50.45],
  Rakhine:     [92.90, 20.50],
  Sagaing:     [95.98, 22.35],
  Chin:        [93.54, 22.01],
  Kayah:       [97.26, 19.75],
  Kayin:       [97.80, 17.00],
}

const HOST_COORDS: Record<string, [number, number]> = {
  POL: [21.01, 52.23], DEU: [13.40, 52.52], CZE: [14.44, 50.08],
  MDA: [28.86, 47.01], ROU: [26.10, 44.44], USA: [-77.04, 38.90],
  GBR: [-0.13, 51.51], THA: [100.52, 13.75], BGD: [90.41, 23.72],
  MYS: [101.69, 3.14], IND: [77.21, 28.61],
  ...EXTENDED_HOST_COORDS,
}

const CONTEXT_CAMERA: Record<string, { center: [number, number]; zoom: number }> = {
  'ukraine-europe': { center: [25.0, 50.0], zoom: 3.5 },
  'myanmar-asean':  { center: [100.0, 15.0], zoom: 3.5 },
}

// ── Segment colors for towers (5 core segments) ──────────────────────────────
const SEGMENT_ORDER = [
  'social_cohesion_stress',
  'labor_absorption_gap',
  'wage_suppression',
  'informal_economy_expansion',
  'returns_to_education_collapse',
]
const SEGMENT_COLOR: Record<string, [number, number, number, number]> = {
  social_cohesion_stress:       [251, 191, 36, 200],
  labor_absorption_gap:         [248, 113, 113, 200],
  wage_suppression:             [167, 139, 250, 200],
  informal_economy_expansion:   [52, 211, 153, 200],
  returns_to_education_collapse:[251, 146, 60, 200],
}

// ── ACLED event type colors ──────────────────────────────────────────────────
const EVENT_COLOR: Record<string, [number, number, number, number]> = {
  'Battles':                    [239, 68, 68, 180],
  'Explosions/Remote violence': [249, 115, 22, 180],
  'Violence against civilians': [236, 72, 153, 180],
  'Protests':                   [59, 130, 246, 180],
  'Riots':                      [234, 179, 8, 180],
  'Strategic developments':     [100, 116, 139, 180],
}

// ── Types ────────────────────────────────────────────────────────────────────
interface ArcDatum {
  sourcePosition: [number, number, number]
  targetPosition: [number, number, number]
  sourceColor: [number, number, number, number]
  targetColor: [number, number, number, number]
  width: number
  isco_major: number
  origin_unit: string
  dest_country: string
  volume: number
}

interface TowerSegment {
  position: [number, number]
  elevation: number
  baseElevation: number
  color: [number, number, number, number]
}

// ── Aggregation helpers ──────────────────────────────────────────────────────
function aggregateFlows(flows: FlowRecord[]): ArcDatum[] {
  const map = new Map<string, { volume: number; isco_major: number; origin_unit: string; dest_country: string }>()
  for (const f of flows) {
    const key = `${f.origin_unit}|${f.dest_country}|${f.isco_major}`
    const ex = map.get(key)
    if (ex) { ex.volume += f.volume } else {
      map.set(key, { volume: f.volume, isco_major: f.isco_major, origin_unit: f.origin_unit, dest_country: f.dest_country })
    }
  }
  let maxVol = 1
  for (const v of map.values()) maxVol = Math.max(maxVol, v.volume)

  const arcs: ArcDatum[] = []
  for (const v of map.values()) {
    const src = ORIGIN_COORDS[v.origin_unit]
    const tgt = HOST_COORDS[v.dest_country]
    if (!src || !tgt) continue
    const rgb = iscoRgb(v.isco_major)
    const alpha = 180
    const width = Math.max(1, Math.round((v.volume / maxVol) * 8))
    arcs.push({
      sourcePosition: [src[0], src[1], 0],
      targetPosition: [tgt[0], tgt[1], 0],
      sourceColor: [...rgb, alpha] as [number, number, number, number],
      targetColor: [...rgb, alpha] as [number, number, number, number],
      width, isco_major: v.isco_major, origin_unit: v.origin_unit, dest_country: v.dest_country, volume: v.volume,
    })
  }
  return arcs
}

function applyAutomation(arcs: ArcDatum[], ddScores: Record<string, number>): ArcDatum[] {
  return arcs.map(arc => {
    const score = ddScores[`${arc.origin_unit}|${arc.dest_country}`] ?? 0.5
    return { ...arc, targetColor: [...automationRgb(score), 220] as [number, number, number, number] }
  })
}

function buildTowers(instability: InstabilitySegment[]): TowerSegment[] {
  const byCountry = new Map<string, Map<string, number>>()
  for (const row of instability) {
    if (!byCountry.has(row.country)) byCountry.set(row.country, new Map())
    const cur = byCountry.get(row.country)!.get(row.segment) ?? 0
    byCountry.get(row.country)!.set(row.segment, Math.max(cur, row.value))
  }
  const HEIGHT_SCALE = 600_000
  const segments: TowerSegment[] = []
  for (const [country, segMap] of byCountry) {
    const pos = HOST_COORDS[country]
    if (!pos) continue
    let base = 0
    for (const seg of SEGMENT_ORDER) {
      const val = segMap.get(seg) ?? 0
      if (val === 0) continue
      const h = val * HEIGHT_SCALE
      segments.push({ position: pos, elevation: h, baseElevation: base, color: SEGMENT_COLOR[seg] })
      base += h
    }
  }
  return segments
}

// ── Component ────────────────────────────────────────────────────────────────
export default function Globe() {
  const mapContainer = useRef<HTMLDivElement>(null)
  const mapRef       = useRef<maplibregl.Map | null>(null)
  const overlayRef   = useRef<MapboxOverlay | null>(null)
  const overlayReady = useRef(false)
  const pendingLayers = useRef<Layer[] | null>(null)

  const { currentContext, dualDisplacementOn, dateRange, animationFrame } = useStore()

  const [flows, setFlows]           = useState<FlowRecord[]>([])
  const [events, setEvents]         = useState<EventRecord[]>([])
  const [instability, setInstability] = useState<InstabilitySegment[]>([])
  const [ddScores, setDdScores]     = useState<Record<string, number>>({})
  const [loading, setLoading]       = useState(true)
  const [error, setError]           = useState<string | null>(null)

  // Init map once
  useEffect(() => {
    if (!mapContainer.current || mapRef.current) return
    const map = new maplibregl.Map({
      container: mapContainer.current,
      style: BASEMAP_STYLE,
      center: [25.0, 50.0],
      zoom: 3.5,
      // @ts-ignore — MapLibre v5 globe projection
      projection: 'globe',
      attributionControl: false,
    })
    map.addControl(new maplibregl.NavigationControl(), 'top-right')
    map.addControl(new maplibregl.AttributionControl({ compact: true }), 'bottom-right')
    map.on('load', () => {
      const overlay = new MapboxOverlay({ layers: [] })
      map.addControl(overlay as unknown as maplibregl.IControl)
      overlayRef.current = overlay
      overlayReady.current = true
      if (pendingLayers.current) {
        overlay.setProps({ layers: pendingLayers.current })
        pendingLayers.current = null
      }
    })
    mapRef.current = map
    return () => { map.remove(); mapRef.current = null; overlayRef.current = null; overlayReady.current = false }
  }, [])

  // Fly to context on switch
  useEffect(() => {
    const cam = CONTEXT_CAMERA[currentContext]
    if (mapRef.current && cam) {
      mapRef.current.flyTo({ center: cam.center, zoom: cam.zoom, duration: 1500 })
    }
  }, [currentContext])

  // Load mock data immediately, then try to enrich with real API
  useEffect(() => {
    let cancelled = false

    // Load mock data right away — always visible
    const mockFlows = generateMockFlows(currentContext)
    const mockEvents = generateMockEvents(currentContext, dateRange.from, dateRange.to)
    const mockInst = generateMockInstability(currentContext)
    const mockDD = generateMockDDCorridors(currentContext)
    setFlows(mockFlows)
    setEvents(mockEvents)
    setInstability(mockInst)
    const mockScores: Record<string, number> = {}
    for (const d of mockDD) mockScores[`${d.origin_unit}|${d.dest_country}`] = d.lmic_adjusted_score
    setDdScores(mockScores)
    setLoading(false)
    setError(null)

    // Then try real API in background — merge on top if successful
    Promise.all([
      api.flows(currentContext, dateRange.from, dateRange.to),
      api.events(currentContext, dateRange.from, dateRange.to),
      api.instability(currentContext),
      api.dualDisplacement(currentContext),
    ]).then(([flowData, eventData, instData, ddData]) => {
      if (cancelled) return
      setFlows([...mockFlows, ...flowData])
      if (eventData.length > 0) setEvents([...mockEvents, ...eventData])
      if (instData.length > 0) setInstability([...mockInst, ...instData])
      if (ddData.length > 0) {
        const scores: Record<string, number> = { ...mockScores }
        for (const d of ddData) scores[`${d.origin_unit}|${d.dest_country}`] = d.lmic_adjusted_score
        setDdScores(scores)
      }
    }).catch(() => { /* real API optional — mock already loaded */ })

    return () => { cancelled = true }
  }, [currentContext, dateRange])

  // Rebuild all deck.gl layers whenever data or toggles change
  useEffect(() => {
    // When animating, accumulate all flows up to current frame (cumulative reveal)
    const activeFlows = animationFrame
      ? flows.filter(f =>
          f.year < animationFrame.year ||
          (f.year === animationFrame.year && f.month <= animationFrame.month)
        )
      : flows

    let arcs = aggregateFlows(activeFlows)
    if (dualDisplacementOn) arcs = applyAutomation(arcs, ddScores)

    // Pulse effect during animation: widen all arcs and raise alpha
    const animated = animationFrame !== null
    const arcLayer = new ArcLayer<ArcDatum>({
      id: 'skill-flows',
      data: arcs,
      getSourcePosition: d => d.sourcePosition,
      getTargetPosition: d => d.targetPosition,
      getSourceColor: d => animated
        ? [d.sourceColor[0], d.sourceColor[1], d.sourceColor[2], 255] as [number,number,number,number]
        : d.sourceColor,
      getTargetColor: d => animated
        ? [d.targetColor[0], d.targetColor[1], d.targetColor[2], 255] as [number,number,number,number]
        : d.targetColor,
      getWidth: d => animated ? Math.max(3, d.width * 1.8) : d.width,
      widthScale: 1,
      widthMinPixels: animated ? 3 : 1,
      widthMaxPixels: animated ? 20 : 12,
      greatCircle: true,
      pickable: true,
    })

    const towerSegments = buildTowers(instability)
    const towerLayer = new ColumnLayer<TowerSegment>({
      id: 'instability-towers',
      data: towerSegments,
      diskResolution: 6,
      radius: 25_000,
      getPosition: d => d.position,
      getElevation: d => d.elevation,
      getFillColor: d => d.color,
      elevationScale: 1,
      extruded: true,
      pickable: true,
      opacity: 0.85,
    })

    const eventLayer = new ScatterplotLayer<EventRecord>({
      id: 'acled-events',
      data: events,
      getPosition: d => [d.longitude, d.latitude, 0],
      getRadius: d => Math.max(8_000, d.severity * 3_000),
      getFillColor: d => EVENT_COLOR[d.type] ?? [150, 150, 150, 160],
      radiusMinPixels: 2,
      radiusMaxPixels: 20,
      pickable: true,
      opacity: 0.8,
    })

    const layers: Layer[] = [arcLayer as Layer, towerLayer as Layer, eventLayer as Layer]

    if (overlayReady.current && overlayRef.current) {
      overlayRef.current.setProps({ layers })
    } else {
      pendingLayers.current = layers
    }
  }, [flows, events, instability, dualDisplacementOn, ddScores, animationFrame])

  return (
    <div className="relative w-full h-full">
      <div ref={mapContainer} className="w-full h-full" />

      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40 pointer-events-none">
          <span className="text-white text-sm font-mono">Loading flows...</span>
        </div>
      )}

      {error && (
        <div className="absolute bottom-40 left-4 bg-red-900/80 text-red-200 text-xs px-3 py-2 rounded">
          {error}
        </div>
      )}

      {!loading && !error && flows.length === 0 && (
        <div className="absolute bottom-40 left-4 bg-gray-900/80 text-gray-400 text-xs px-3 py-2 rounded">
          No flow data for selected period.
        </div>
      )}
    </div>
  )
}
