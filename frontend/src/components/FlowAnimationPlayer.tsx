import { useEffect, useRef, useState, useCallback } from 'react'
import { useStore } from '../lib/store'
import { api, type FlowRecord, type ContextConfig } from '../lib/api'

// Natural-language summaries per context per period
const SUMMARIES: Record<string, Record<string, string>> = {
  'ukraine-europe': {
    '2022-01': 'Pre-invasion baseline. Ukrainian workers active in domestic labor market. Cross-border flows minimal.',
    '2022-02': 'Full-scale invasion begins Feb 24. Initial shock — Kyiv and eastern oblasts begin emergency displacement.',
    '2022-03': 'Mass exodus peak begins. Over 2 million cross into Poland in March alone. Kharkiv and Donetsk flows dominate.',
    '2022-04': 'Refugee corridor consolidates. POL absorbs largest share; DEU and CZE ramp up. ISCO-9 elementary workers dominate flows.',
    '2022-05': 'Flow stabilizes at high volume. Host labor markets begin absorbing warehouse and construction workers.',
    '2022-06': 'First settlement phase. Workers begin registering for employment in Poland and Germany.',
    '2022-07': 'Summer stabilization. Return intentions drop as war continues. Skill downgrading accelerates in host markets.',
    '2022-08': 'Peak cumulative displacement — estimated 6.5M fled. Wage suppression visible in Polish labor data.',
    '2022-09': 'Partial Kharkiv liberation. Some returnee flows, but security uncertainty limits scale.',
    '2022-10': 'Autumn — energy infrastructure attacks intensify. New displacement wave from Zaporizhzhia.',
    '2022-11': 'Херsон liberated. Mixed signals — some returns, continued outflows from frontline oblasts.',
    '2022-12': 'Year-end. 8M+ total displaced. Labor absorption into informal and semi-formal sectors in host countries.',
    '2023-01': 'Year 2 begins. Displaced workers increasingly integrated into host labor markets, skills erosion documented.',
    '2023-02': 'One year since invasion. Wage gaps between Ukrainian and host-country workers persist at 30-40%.',
    '2023-03': 'Spring — Bakhmut battles intensify. Donetsk and Luhansk flows remain elevated.',
    '2023-04': 'EU Temporary Protection extended. Workers gain formal employment access in more host countries.',
    '2023-05': 'Credential recognition bottlenecks documented — 4/7 host countries do not recognize Ukrainian diplomas.',
    '2023-06': 'Stabilization phase. Net flow slows. POL remains dominant host. Returns-to-education gap widens.',
    '2023-07': 'Summer — counter-offensive begins. Security uncertainty suppresses return flows.',
    '2023-08': 'Counter-offensive stalls. No mass returns. Labor market integration deepens in POL, DEU.',
    '2023-09': 'Autumn — grain deal collapse raises food-sector instability. Moldova and Romania see increased pressure.',
    '2023-10': 'Zaporizhzhia nuclear plant tensions. Western Ukraine relatively stable; eastern flows continue.',
    '2023-11': 'Two years approaching. Dual displacement risk rises as automation accelerates in host-economy logistics.',
    '2023-12': 'Year-end 2023. Estimated 340,000 displaced workers in high-automation sectors. Second displacement looming.',
    '2024-01': 'Year 3. Return flows begin at small scale — mainly to western Ukraine. Eastern oblasts remain dangerous.',
    '2024-02': 'Avdiivka falls. New displacement surge from Donetsk. Worker flows to DEU and GBR increase.',
    '2024-03': 'Spring — mobilization law debate in Ukraine. Male worker outflows to MDA and ROU increase.',
    '2024-04': 'Mobilization law passed. Restricts male departures. Female-dominated flows continue.',
    '2024-05': 'Kharkiv front opens again. New displacement from Ukraine\'s second city. POL and CZE absorb shock.',
    '2024-06': 'Mid-2024. AI adoption in logistics and warehouse sectors accelerates in EU. Second displacement risk now measurable.',
    '2024-07': 'Summer 2024. ILO data shows 28% of displaced workers in roles with >0.7 Frey-Osborne automation score.',
    '2024-08': 'G7 Ukraine support package. Some skills-transfer programs begin. Too small to offset structural risk.',
    '2024-09': 'Autumn 2024. Informal employment share in host countries rising among displaced cohort.',
    '2024-10': 'Three years of displacement. Returns-to-education premium for displaced cohort: 12% vs 73% in Ukraine.',
    '2024-11': 'November 2024. US election results create uncertainty over long-term aid. Worker anxiety increases.',
    '2024-12': 'Year-end 2024. Dual displacement fully documented: war → logistics absorption → automation exposure.',
  },
  'myanmar-asean': {
    '2021-01': 'Pre-coup baseline. Myanmar workers active in garment, agriculture, and construction sectors.',
    '2021-02': 'Military coup Feb 1. Immediate crackdown. Initial displacement from Sagaing and Chin State.',
    '2021-03': 'Mass protests suppressed. Civil disobedience movement. Urban workers flee to border regions.',
    '2021-04': 'Kayin and Kayah states experience combat. Ethnic armed organizations resist. Cross-border flows rise.',
    '2021-05': 'Thailand tightens border amid COVID. Undocumented crossings increase. ISCO-9 dominant.',
    '2021-06': 'Rakhine State — multi-sided conflict intensifies. Coastal displacement increases toward BGD.',
    '2021-07': 'Humanitarian corridors blocked. IOM DTM counts 220,000+ newly displaced internally.',
    '2021-08': 'Sagaing — military operations against villages. Agricultural workers displaced en masse.',
    '2021-09': 'Regional response limited. ASEAN\'s Five-Point Consensus ignored by junta.',
    '2021-10': 'Garment sector disruptions — factories closed, workers without income in Yangon.',
    '2021-11': 'Cold-season military offensives. Chin State displacement continues toward IND border.',
    '2021-12': 'Year-end 2021. Estimated 400,000+ internally displaced. Cross-border flows undercounted.',
    '2022-01': 'Year 2 of coup. Resistance forces (PDF) consolidate. Sagaing becomes major conflict zone.',
    '2022-02': 'Ukraine invasion draws international attention away from Myanmar. Diplomatic pressure drops.',
    '2022-03': 'Rakhine — AA resurgence. Conflict returns after ceasefire. Coastal displacement to BGD.',
    '2022-04': 'Thailand hosts estimated 100,000+ undocumented Myanmar workers in Mae Sot garment factories.',
    '2022-05': 'Garment automation in Thai factories accelerates. ISCO-9 workers face dual risk.',
    '2022-06': 'Kayin State — dry-season offensive. Karen displaced toward THA border.',
    '2022-07': 'Kayah (Karenni) — near-total displacement of civilian population. Malaysia corridor opens.',
    '2022-08': 'ASEAN palm oil and rubber sectors absorb displaced workers in MYS. Automation exposure: 0.78.',
    '2022-09': 'BGD — Rohingya camp population stable but undocumented Rakhine flows increase.',
    '2022-10': 'Sagaing — People\'s Defence Force controls rural territory. Agricultural displacement continues.',
    '2022-11': 'IND northeast border — Chin and Sagaing workers cross into Mizoram and Manipur.',
    '2022-12': 'Year-end 2022. Myanmar second-largest displacement crisis in Asia after Ukraine.',
    '2023-01': 'Year 3. Junta controls ~30% of territory. Resistance economies emerge in border zones.',
    '2023-02': 'Two years since coup. 1.8M+ internally displaced. Cross-border flows persistently undercounted.',
    '2023-03': 'Rakhine — AA captures towns. Rohingya displacement into BGD resumes.',
    '2023-04': 'Thai factories automate sewing lines. Workers with <3 years experience at risk of displacement.',
    '2023-05': 'Malaysia — ISCO-8 workers in palm oil see supervisory roles automated. Second displacement emerging.',
    '2023-06': 'Chin State humanitarian corridor opens briefly. IOM access improved temporarily.',
    '2023-07': 'Sagaing offensive — largest junta operation. Kalay and Monywa areas depopulated.',
    '2023-08': 'Bangkok corridor — skilled workers (ISCO-3) using documentation to seek EU or US asylum.',
    '2023-09': 'ASEAN garment exports slow. Automation investment in Thai sector accelerates to cut costs.',
    '2023-10': 'Kayin — Karen National Union expands territory. Cross-border movement with THA stabilizes.',
    '2023-11': 'IOM Myanmar DTM: 2.1M+ displaced. Informal employment share in host countries: 74%.',
    '2023-12': 'Year-end 2023. Dual displacement fully visible: conflict → informal absorption → automation.',
    '2024-01': 'Operation 1027 — resistance offensive captures Lashio and border towns. Large displacement surge.',
    '2024-02': 'Mandalay region under pressure. Urban middle class begins emigrating to THA and MYS.',
    '2024-03': 'Rakhine — AA controls most of state. Sittwe under siege. Coastal population movement surges.',
    '2024-04': 'Thailand — Mae Sot garment factories report first automated line deployments. ISCO-9 risk: 0.85.',
    '2024-05': 'BGD — Cox\'s Bazar camps at capacity. Rakhine flows add pressure. Second displacement for Rohingya.',
    '2024-06': 'Sagaing — junta air strikes intensify. Agricultural season disrupted. Food insecurity spike.',
    '2024-07': 'MYS — palm oil harvest automation pilots reduce seasonal worker demand by 15%.',
    '2024-08': 'Three years of sustained conflict. Myanmar economy contracted 50%+ since coup.',
    '2024-09': 'IND — Manipur political crisis intersects with Myanmar refugee presence. Pushback risk rises.',
    '2024-10': 'Resistance controls ~60% of territory. Junta increasingly isolated. Flows continue.',
    '2024-11': 'November — dry season begins. Military offensives expected. Displacement predictions: 300,000+.',
    '2024-12': 'Year-end 2024. 3M+ displaced. ISCO-9 dominant. Automation exposure 0.79. Dual displacement documented.',
  },
}

function getSummary(context: string, year: number, month: number): string {
  const key = `${year}-${String(month).padStart(2, '0')}`
  return SUMMARIES[context]?.[key] ?? `Period: ${key}. Displacement flows active across all corridors.`
}

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']

interface Props {
  allFlows: FlowRecord[]
  loading: boolean
}

export default function FlowAnimationPlayer({ allFlows, loading }: Props) {
  const { currentContext, setAnimationFrame, animationFrame } = useStore()

  const [playing, setPlaying] = useState(false)
  const [frameIdx, setFrameIdx] = useState(0)
  const [anchors, setAnchors] = useState<{ date: string; label: string; severity: string }[]>([])
  const intervalRef  = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Keep frames in a ref so timer callbacks always see current value without re-subscribing
  const framesRef = useRef<{ year: number; month: number }[]>([])

  // Recompute frames when allFlows changes, reset index if context flipped
  const [frames, setFrames] = useState<{ year: number; month: number }[]>([])
  useEffect(() => {
    if (allFlows.length === 0) return // keep previous frames visible while loading
    const seen = new Set<string>()
    const result: { year: number; month: number }[] = []
    for (const f of allFlows) {
      const k = `${f.year}-${f.month}`
      if (!seen.has(k)) { seen.add(k); result.push({ year: f.year, month: f.month }) }
    }
    const sorted = result.sort((a, b) => a.year !== b.year ? a.year - b.year : a.month - b.month)
    framesRef.current = sorted
    setFrames(sorted)
    setFrameIdx(0)
    setAnimationFrame(null)
    if (intervalRef.current) clearTimeout(intervalRef.current)
    setPlaying(false)
  }, [allFlows, setAnimationFrame])

  // Load anchor events for highlighting
  useEffect(() => {
    api.context(currentContext)
      .then((cfg: ContextConfig) => setAnchors(cfg.timeline_anchor_events))
      .catch(() => {})
  }, [currentContext])

  const stop = useCallback(() => {
    if (intervalRef.current) clearTimeout(intervalRef.current)
    setPlaying(false)
    setAnimationFrame(null)
  }, [setAnimationFrame])

  const stepTo = useCallback((idx: number) => {
    const fr = framesRef.current
    if (fr.length === 0 || idx < 0 || idx >= fr.length) return
    setFrameIdx(idx)
    setAnimationFrame(fr[idx])
  }, [setAnimationFrame])

  const play = useCallback(() => {
    const fr = framesRef.current
    if (fr.length === 0) return
    setPlaying(true)
    setFrameIdx(0)
    setAnimationFrame(fr[0])
  }, [setAnimationFrame])

  // Timer — uses framesRef so it never captures a stale frames array
  useEffect(() => {
    if (!playing) return
    intervalRef.current = setTimeout(() => {
      setFrameIdx(prev => {
        const fr = framesRef.current
        const next = prev + 1
        if (next >= fr.length) {
          setPlaying(false)
          setAnimationFrame(null)
          return prev
        }
        setAnimationFrame(fr[next])
        return next
      })
    }, 1800)
    return () => { if (intervalRef.current) clearTimeout(intervalRef.current) }
  }, [playing, frameIdx, setAnimationFrame])

  // Stop + reset when context changes
  useEffect(() => {
    if (intervalRef.current) clearTimeout(intervalRef.current)
    setPlaying(false)
    setFrameIdx(0)
    setAnimationFrame(null)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentContext])

  const hasFrames = frames.length > 0
  const safeIdx   = hasFrames ? Math.min(frameIdx, frames.length - 1) : 0
  const current   = hasFrames ? (animationFrame ?? frames[safeIdx]) : null
  const summary   = current ? getSummary(currentContext, current.year, current.month) : null
  const progress  = hasFrames && frames.length > 1 ? safeIdx / (frames.length - 1) : 0
  const anchor    = current ? anchors.find(a => {
    const d = new Date(a.date)
    return d.getFullYear() === current.year && (d.getMonth() + 1) === current.month
  }) : undefined

  return (
    <div className="p-3 flex flex-col gap-2.5">
      {/* Title + counter */}
      <div className="flex items-center justify-between">
        <span className="text-white text-xs font-mono font-semibold uppercase tracking-wide">Migration Flow Replay</span>
        {loading
          ? <span className="text-gray-500 text-[10px] font-mono">Loading...</span>
          : <span className="text-gray-500 text-[10px] font-mono">{hasFrames ? `${safeIdx + 1} / ${frames.length}` : '—'}</span>
        }
      </div>

      {/* Current month */}
      <span className="text-blue-300 text-base font-mono font-bold leading-none">
        {current ? `${MONTH_NAMES[current.month - 1]} ${current.year}` : '—'}
      </span>

      {/* Scrub bar */}
      <div
        className={`relative h-2.5 bg-gray-800 rounded-full ${hasFrames ? 'cursor-pointer' : 'opacity-40'}`}
        onClick={(e) => {
          if (!hasFrames) return
          const rect = e.currentTarget.getBoundingClientRect()
          const ratio = (e.clientX - rect.left) / rect.width
          stepTo(Math.max(0, Math.min(frames.length - 1, Math.round(ratio * (frames.length - 1)))))
        }}
      >
        <div
          className="absolute left-0 top-0 h-full bg-blue-500 rounded-full transition-all duration-500"
          style={{ width: `${progress * 100}%` }}
        />
        {hasFrames && anchors.map(a => {
          const d = new Date(a.date)
          const fi = frames.findIndex(f => f.year === d.getFullYear() && f.month === d.getMonth() + 1)
          if (fi < 0) return null
          const pos = fi / (frames.length - 1)
          const col = a.severity === 'critical' ? '#ef4444' : a.severity === 'high' ? '#f97316' : '#eab308'
          return <div key={a.label} className="absolute top-0 w-0.5 h-full rounded" style={{ left: `${pos * 100}%`, backgroundColor: col }} />
        })}
      </div>

      {/* Controls: ◀  Play/Stop  ▶ */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => stepTo(safeIdx - 1)}
          disabled={playing || !hasFrames || safeIdx === 0}
          className="bg-gray-800 hover:bg-gray-700 disabled:opacity-30 text-white font-mono w-9 h-9 rounded flex items-center justify-center transition-colors text-base"
          title="Previous month"
        >&#9664;</button>

        {!playing ? (
          <button
            onClick={play}
            disabled={!hasFrames || loading}
            className="flex-1 bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white font-mono py-2 rounded font-bold transition-colors shadow-lg shadow-blue-500/20 text-sm"
          >&#9654; Play all months</button>
        ) : (
          <button
            onClick={stop}
            className="flex-1 bg-orange-600 hover:bg-orange-500 text-white font-mono py-2 rounded font-bold transition-colors text-sm"
          >&#9646;&#9646; Stop</button>
        )}

        <button
          onClick={() => stepTo(safeIdx + 1)}
          disabled={playing || !hasFrames || safeIdx >= frames.length - 1}
          className="bg-gray-800 hover:bg-gray-700 disabled:opacity-30 text-white font-mono w-9 h-9 rounded flex items-center justify-center transition-colors text-base"
          title="Next month"
        >&#9654;</button>
      </div>

      {/* Anchor event badge */}
      {anchor && (
        <div className={`px-2.5 py-1.5 rounded text-xs font-mono border ${
          anchor.severity === 'critical' ? 'border-red-600 bg-red-950/60 text-red-200' :
          anchor.severity === 'high'     ? 'border-orange-600 bg-orange-950/60 text-orange-200' :
                                           'border-yellow-600 bg-yellow-950/60 text-yellow-200'
        }`}>
          {anchor.label}
        </div>
      )}

      {/* Natural-language summary */}
      <div className="px-3 py-2.5 rounded-lg border border-gray-700 bg-gray-800/60 min-h-12">
        {loading && !summary
          ? <p className="text-gray-500 text-xs font-mono">Loading flow data...</p>
          : <p className="text-gray-100 text-xs font-mono leading-relaxed">{summary ?? '—'}</p>
        }
      </div>
    </div>
  )
}
