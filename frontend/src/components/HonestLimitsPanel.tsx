import { useState, useEffect } from 'react'
import { api, type SourceRecord } from '../lib/api'

const LIMITS = [
  {
    title: 'Aggregate, not individual',
    body: 'We map flows, not people. Every value represents a cohort aggregate. No individual is identifiable. Data reality and privacy ethics both demand this.',
  },
  {
    title: 'Undocumented migration is invisible',
    body: 'Most Myanmar → Thailand flow is unregistered. We show UNHCR/IDMC estimates; we do not pretend precision. Informal sector dominance in ASEAN means our Myanmar numbers are lower-bound estimates.',
  },
  {
    title: 'Frey-Osborne is approximate, especially for LMIC contexts',
    body: 'We adjust automation scores via ILO task-content indices and context-defined LMIC multipliers (exposed in context JSON — assumptions visible, not hidden). Myanmar is not in World Bank STEP, so calibration is weaker than for Ukraine.',
  },
  {
    title: 'The second-displacement timeline is projection, not prophecy',
    body: 'Automation exposure scores are Frey & Osborne (2013) probabilities mapped over uncertain horizons. Risk, not destiny. The composite score = first_displacement × second_displacement — a heuristic, not a causal model.',
  },
  {
    title: 'Skills taxonomies are crude at scale',
    body: 'ISCO-08 1-digit major groups are reliable. Sub-major has data quality issues especially for Myanmar. We only use 1-digit groupings in all visualizations.',
  },
  {
    title: 'UNHCR data is annual snapshot, not real-time flow',
    body: 'Monthly velocity is approximated by linear interpolation between annual end-of-year UNHCR refugee stocks. This is a documented modeling choice (MODELING_CHOICE comment in ingest_run.py:420), not a measurement.',
  },
  {
    title: 'Two contexts, generalizability shown structurally',
    body: 'We demonstrate localizability via config-driven design. Adding a third context (South Sudan → East Africa, for example) requires one JSON file and a rerun of ingest. This is a structural claim, not an empirical sweep across all conflict zones.',
  },
]

const DATA_GAPS = [
  {
    source: 'ILO task content indices',
    detail: 'Not bulk-downloadable. Used context-defined LMIC multipliers from automation_calibration in context JSON as proxy.',
    date: '2026-04-25',
  },
  {
    source: 'ILOSTAT wage microdata',
    detail: 'Bulk download URLs changed. Used fallback hardcoded sector wage indices (warehouse_logistics, construction, services) seeded from 2022 ILOSTAT annual report.',
    date: '2026-04-25',
  },
  {
    source: 'ILOSTAT informal employment (MMR)',
    detail: 'Myanmar-specific informal employment time series unavailable. Used regional ASEAN aggregate proxy (ILO 2022 regional report).',
    date: '2026-04-25',
  },
  {
    source: 'World Bank WGI (governance instability)',
    detail: 'WGI Political Stability indicators (PV.EST, GE.EST) did not return data via standard WDI API. Used hardcoded instability values derived from 2023 WGI report tables.',
    date: '2026-04-25',
  },
  {
    source: 'Wittgenstein Centre WCDE education projections',
    detail: 'Not bulk-downloadable. Used World Bank WDI extrapolation fallback for returns-to-education premium estimates.',
    date: '2026-04-25',
  },
  {
    source: 'UNHCR demographics (age/sex breakdown)',
    detail: 'UNHCR demographics endpoint returned sparse data for some corridors. ISCO distributions derived from Derzhstat 2019 (Ukraine) and IOM DTM livelihood surveys (Myanmar) instead.',
    date: '2026-04-25',
  },
]

export default function HonestLimitsPanel() {
  const [open, setOpen]         = useState(false)
  const [sources, setSources]   = useState<SourceRecord[]>([])
  const [expanded, setExpanded] = useState<string | null>(null)
  const [loadingSrc, setLoadingSrc] = useState(false)

  useEffect(() => {
    if (!open || sources.length > 0) return
    setLoadingSrc(true)
    api.sources()
      .then(s => { setSources(s); setLoadingSrc(false) })
      .catch(() => setLoadingSrc(false))
  }, [open, sources.length])

  return (
    <>
      {/* Trigger button — bottom-left corner */}
      <button
        onClick={() => setOpen(true)}
        className="absolute bottom-40 right-4 z-20 bg-gray-900/90 backdrop-blur border border-gray-600 text-gray-400 text-[9px] font-mono px-2 py-1 rounded hover:border-yellow-500 hover:text-yellow-400 transition-colors"
        style={{ marginBottom: '2px' }}
      >
        Limits & Sources
      </button>

      {/* Slide-out panel */}
      {open && (
        <div className="absolute inset-0 z-30 flex justify-end">
          {/* Backdrop */}
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />

          {/* Panel */}
          <div className="relative w-[480px] max-w-full h-full bg-gray-950 border-l border-gray-700 overflow-y-auto flex flex-col">
            {/* Header */}
            <div className="sticky top-0 bg-gray-950 border-b border-gray-700 px-5 py-3 flex items-center justify-between z-10">
              <div>
                <h2 className="text-white text-sm font-mono font-semibold">Honest Limits</h2>
                <p className="text-gray-500 text-[9px] font-mono mt-0.5">What we know. What we don't. What we're approximating.</p>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-500 hover:text-white text-lg leading-none">x</button>
            </div>

            <div className="px-5 py-4 flex flex-col gap-6">
              {/* Known limits */}
              <section>
                <h3 className="text-yellow-400 text-[10px] font-mono uppercase tracking-wider mb-3">
                  Methodological Limits
                </h3>
                <div className="flex flex-col gap-3">
                  {LIMITS.map(l => (
                    <div key={l.title} className="border border-gray-800 rounded p-3">
                      <p className="text-gray-200 text-[11px] font-mono font-semibold mb-1">{l.title}</p>
                      <p className="text-gray-400 text-[10px] font-mono leading-relaxed">{l.body}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Data gaps */}
              <section>
                <h3 className="text-orange-400 text-[10px] font-mono uppercase tracking-wider mb-3">
                  Data Gaps &amp; Fallbacks
                </h3>
                <div className="flex flex-col gap-2">
                  {DATA_GAPS.map(g => (
                    <div key={g.source} className="border border-gray-800 rounded p-3">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-orange-400 text-[9px] font-mono">DATA_GAP</span>
                        <span className="text-gray-300 text-[10px] font-mono font-semibold">{g.source}</span>
                        <span className="text-gray-600 text-[8px] font-mono ml-auto">{g.date}</span>
                      </div>
                      <p className="text-gray-500 text-[10px] font-mono leading-relaxed">{g.detail}</p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Modeling choices */}
              <section>
                <h3 className="text-blue-400 text-[10px] font-mono uppercase tracking-wider mb-3">
                  Modeling Choices
                </h3>
                <div className="border border-gray-800 rounded p-3">
                  <p className="text-gray-300 text-[10px] font-mono font-semibold mb-1">UNHCR annual-to-monthly interpolation</p>
                  <p className="text-gray-400 text-[10px] font-mono leading-relaxed">
                    Monthly refugee stock velocity is computed by linear interpolation between UNHCR annual end-of-year snapshots.
                    Formula: <code className="text-blue-300 bg-gray-900 px-1 rounded">velocity = (stock_year_N+1 - stock_year_N) / 12</code>.
                    This smooths over seasonal variation. Documented as MODELING_CHOICE in ingest_run.py line 420.
                  </p>
                </div>
                <div className="border border-gray-800 rounded p-3 mt-2">
                  <p className="text-gray-300 text-[10px] font-mono font-semibold mb-1">Dual-displacement composite score</p>
                  <p className="text-gray-400 text-[10px] font-mono leading-relaxed">
                    Composite = first_displacement_score x second_displacement_score (Frey-Osborne × LMIC multiplier).
                    First displacement = credential-recognition penalty (0-1). Second displacement = automation probability.
                    This is a heuristic index, not a causal model.
                  </p>
                </div>
              </section>

              {/* Data provenance accordion */}
              <section>
                <h3 className="text-green-400 text-[10px] font-mono uppercase tracking-wider mb-3">
                  Data Provenance
                </h3>
                {loadingSrc ? (
                  <div className="text-gray-600 text-[10px] font-mono">Loading sources...</div>
                ) : (
                  <div className="flex flex-col gap-1">
                    {sources.map(s => (
                      <div key={s.name} className="border border-gray-800 rounded overflow-hidden">
                        <button
                          onClick={() => setExpanded(expanded === s.name ? null : s.name)}
                          className="w-full text-left px-3 py-2 flex items-center justify-between hover:bg-gray-900 transition-colors"
                        >
                          <span className="text-gray-300 text-[10px] font-mono">{s.name}</span>
                          <span className="text-gray-600 text-[9px] font-mono">{expanded === s.name ? '▲' : '▼'}</span>
                        </button>
                        {expanded === s.name && (
                          <div className="px-3 pb-3 border-t border-gray-800 flex flex-col gap-1.5 pt-2">
                            <p className="text-gray-400 text-[9px] font-mono">{s.citation}</p>
                            {s.url && (
                              <p className="text-blue-400 text-[9px] font-mono break-all">{s.url}</p>
                            )}
                            <div className="flex items-center gap-3">
                              <span className="text-gray-600 text-[8px] font-mono">License: {s.license}</span>
                              <span className="text-gray-600 text-[8px] font-mono">Accessed: {s.access_date}</span>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <div className="border-t border-gray-800 pt-4">
                <p className="text-gray-600 text-[9px] font-mono leading-relaxed">
                  Amara Unmapped is a hackathon prototype. It is not a World Bank product.
                  Real policy decisions require more granular, validated data.
                  The dual-displacement thesis is a research framing, not a certified forecast.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
