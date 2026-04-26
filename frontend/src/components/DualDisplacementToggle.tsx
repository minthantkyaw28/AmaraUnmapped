import { useState, useEffect, useMemo } from 'react'
import { useStore } from '../lib/store'
import { api, type DualDisplacementCorridor } from '../lib/api'
import { iscoHex } from '../lib/isco_colors'
import { getDDCorridorsByFrame } from '../lib/mockData'

export default function DualDisplacementToggle() {
  const { dualDisplacementOn, toggleDualDisplacement, currentContext, animationFrame } = useStore()
  const [realCorridors, setRealCorridors] = useState<DualDisplacementCorridor[]>([])
  const [loading, setLoading]     = useState(false)

  useEffect(() => {
    if (!dualDisplacementOn) return
    // Real API optional — mock always loads
    setLoading(false)
    api.dualDisplacement(currentContext)
      .then(data => {
        if (data.length > 0) setRealCorridors([...data].sort((a, b) => b.composite_score - a.composite_score))
      })
      .catch(() => {})
  }, [dualDisplacementOn, currentContext])

  // Merge real API corridors with timeframe-driven mock corridors
  const corridors = useMemo(() => {
    const frameYear  = animationFrame?.year  ?? (currentContext === 'ukraine-europe' ? 2024 : 2024)
    const frameMonth = animationFrame?.month ?? 12
    const mockCorrs = getDDCorridorsByFrame(currentContext, frameYear, frameMonth)
    // Build a set of real corridor keys so we don't duplicate
    const realKeys = new Set(realCorridors.map(c => `${c.origin_unit}|${c.dest_country}|${c.isco_major}`))
    const mergedMock: DualDisplacementCorridor[] = mockCorrs
      .filter(m => !realKeys.has(`${m.origin_unit}|${m.dest_country}|${m.isco_major}`))
    return [...realCorridors, ...mergedMock]
      .sort((a, b) => b.composite_score - a.composite_score)
      .slice(0, 10)
  }, [realCorridors, animationFrame, currentContext])

  return (
    <div className="absolute top-16 right-4 z-10 w-80">
      {/* Toggle button */}
      <button
        onClick={toggleDualDisplacement}
        className={`w-full text-sm font-mono px-4 py-2.5 rounded-lg border transition-all duration-300 font-semibold shadow-lg ${
          dualDisplacementOn
            ? 'bg-orange-500 border-orange-400 text-white shadow-orange-500/40'
            : 'bg-gray-900/95 border-gray-500 text-gray-200 hover:border-orange-400 hover:text-orange-300'
        }`}
      >
        {dualDisplacementOn ? '◉ Second Displacement ON' : '○ Show Second Displacement'}
      </button>

      {/* Explanation badge */}
      {dualDisplacementOn && (
        <div className="mt-2 bg-gray-900/95 backdrop-blur border border-orange-500/40 rounded-lg px-4 py-2">
          <p className="text-orange-200 text-xs font-mono leading-relaxed">
            Arc destination ends now show automation risk (Frey-Osborne × LMIC calibration).
            Orange = high risk. Red = critical.
          </p>
        </div>
      )}

      {/* Top-10 corridors panel */}
      {dualDisplacementOn && (
        <div className="mt-2 bg-gray-900/95 backdrop-blur border border-gray-600 rounded-lg overflow-hidden shadow-xl">
          <div className="px-4 py-2.5 border-b border-gray-700 bg-gray-800/50">
            <span className="text-white text-xs font-mono uppercase tracking-wider font-semibold">
              Top Dual-Displacement Corridors
            </span>
          </div>
          {loading ? (
            <div className="px-4 py-3 text-gray-400 text-xs font-mono">Loading...</div>
          ) : (
            <ul className="divide-y divide-gray-800">
              {corridors.map((c, i) => (
                <li key={i} className="px-4 py-2 flex items-center gap-3">
                  <span
                    className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: iscoHex(c.isco_major) }}
                  />
                  <span className="text-gray-200 text-xs font-mono flex-1 truncate">
                    {c.origin_unit} → {c.dest_country}
                    <span className="text-gray-500 ml-1.5">ISCO-{c.isco_major}</span>
                  </span>
                  <span className="text-orange-400 text-xs font-mono shrink-0 font-bold">
                    {(c.composite_score * 100).toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
