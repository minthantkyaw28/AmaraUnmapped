import { useStore, type InterfaceMode } from '../lib/store'
import { api, type DualDisplacementCorridor, type FlowRecord } from '../lib/api'
import { useEffect, useState, useMemo } from 'react'
import FlowAnimationPlayer from './FlowAnimationPlayer'
import { getPolicyMetricsByFrame, getWorkerScenariosByFrame, generateMockFlows, generateMockDDCorridors } from '../lib/mockData'

export default function DualInterfacePanel() {
  const { interfaceMode, setInterfaceMode, currentContext, animationFrame } = useStore()
  const [corridors, setCorridors]   = useState<DualDisplacementCorridor[]>([])
  const [allFlows, setAllFlows]     = useState<FlowRecord[]>([])
  const [flowsLoading, setFlowsLoading] = useState(true)

  useEffect(() => {
    // Load mock corridors immediately
    const mock = generateMockDDCorridors(currentContext).slice(0, 3)
    setCorridors(mock)
    // Enrich with real API if available
    api.dualDisplacement(currentContext)
      .then(d => {
        if (d.length > 0) setCorridors([...d].sort((a, b) => b.composite_score - a.composite_score).slice(0, 3))
      })
      .catch(() => {})
  }, [currentContext])

  // Load mock flows immediately for animation player, then enrich with real API
  useEffect(() => {
    let cancelled = false
    const mock = generateMockFlows(currentContext)
    setAllFlows(mock)
    setFlowsLoading(false)
    const range = currentContext === 'ukraine-europe'
      ? { from: '2022-01-01', to: '2024-12-31' }
      : { from: '2021-01-01', to: '2024-12-31' }
    api.flows(currentContext, range.from, range.to)
      .then(data => { if (!cancelled && data.length > 0) setAllFlows([...mock, ...data]) })
      .catch(() => {})
    return () => { cancelled = true }
  }, [currentContext])

  // Dynamic data driven by animation frame (or fall back to latest values)
  const frameYear  = animationFrame?.year  ?? (currentContext === 'ukraine-europe' ? 2024 : 2024)
  const frameMonth = animationFrame?.month ?? 12
  const scenarios = useMemo(() => getWorkerScenariosByFrame(currentContext, frameYear, frameMonth), [currentContext, frameYear, frameMonth])
  const metrics   = useMemo(() => getPolicyMetricsByFrame(currentContext, frameYear, frameMonth),   [currentContext, frameYear, frameMonth])

  return (
    <div className="absolute top-16 left-4 z-10 w-80 flex flex-col gap-2">
      {/* Mode toggle */}
      <div className="flex bg-gray-900/95 backdrop-blur border border-gray-600 rounded-lg overflow-hidden shadow-xl">
        {(['policymaker', 'worker'] as InterfaceMode[]).map(mode => (
          <button
            key={mode}
            onClick={() => setInterfaceMode(mode)}
            className={`flex-1 text-xs font-mono py-2 transition-colors font-semibold ${
              interfaceMode === mode
                ? 'bg-blue-600 text-white'
                : 'text-gray-400 hover:text-gray-100 hover:bg-gray-800'
            }`}
          >
            {mode === 'policymaker' ? 'Policymaker' : 'Displaced Worker'}
          </button>
        ))}
      </div>

      {/* Scrollable data panel — capped height so player is always below */}
      <div className="bg-gray-900/95 backdrop-blur border border-gray-600 rounded-lg overflow-hidden shadow-xl overflow-y-auto max-h-[38vh]">
        {interfaceMode === 'policymaker' ? (
          <>
            <div className="px-4 py-2.5 border-b border-gray-700 bg-gray-800/50 flex items-center justify-between">
              <span className="text-blue-300 text-xs font-mono uppercase tracking-wider font-semibold">FCV-Jobs Joint Policy Dashboard</span>
              {animationFrame && (
                <span className="text-gray-400 text-[10px] font-mono">{frameYear}-{String(frameMonth).padStart(2,'0')}</span>
              )}
            </div>
            <ul className="divide-y divide-gray-800">
              {metrics.map((m, i) => (
                <li key={i} className="px-4 py-2.5 flex items-start gap-3">
                  <span className={`text-sm mt-0.5 shrink-0 ${m.flag ? 'text-red-400' : 'text-green-400'}`}>
                    {m.flag ? '⚠' : '✓'}
                  </span>
                  <div className="flex flex-col gap-0.5">
                    <span className="text-gray-400 text-[11px] font-mono">{m.label}{m.est ? <span className="text-gray-600 ml-1">(est.)</span> : ''}</span>
                    <span className="text-white text-sm font-mono font-semibold">{m.value}</span>
                  </div>
                </li>
              ))}
            </ul>
            {corridors.length > 0 && (
              <div className="px-4 py-3 border-t border-gray-700 bg-gray-800/30">
                <span className="text-gray-400 text-[11px] font-mono uppercase tracking-wide block mb-2">Top corridors by composite score</span>
                {corridors.map((c, i) => (
                  <div key={i} className="flex justify-between items-center py-1">
                    <span className="text-gray-200 text-xs font-mono">{c.origin_unit} → {c.dest_country} ISCO-{c.isco_major}</span>
                    <span className="text-orange-400 text-xs font-mono font-bold">{(c.composite_score * 100).toFixed(1)}%</span>
                  </div>
                ))}
              </div>
            )}
          </>
        ) : (
          <>
            <div className="px-4 py-2.5 border-b border-gray-700 bg-gray-800/50 flex items-center justify-between">
              <span className="text-green-300 text-xs font-mono uppercase tracking-wider font-semibold">What Is My Path?</span>
              {animationFrame && (
                <span className="text-gray-400 text-[10px] font-mono">{frameYear}-{String(frameMonth).padStart(2,'0')}</span>
              )}
            </div>
            <ul className="divide-y divide-gray-800">
              {scenarios.map((s, i) => (
                <li key={i} className="px-4 py-3 flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-gray-300 text-xs font-mono font-semibold">{s.origin} → {s.dest}</span>
                    <span className="text-red-400 text-[11px] font-mono ml-auto font-bold">{s.risk}</span>
                  </div>
                  <span className="text-gray-400 text-[11px] font-mono">{s.sector}</span>
                  <span className="text-green-300 text-xs font-mono leading-snug">→ {s.path}</span>
                </li>
              ))}
            </ul>
            <div className="px-4 py-2 border-t border-gray-700">
              <span className="text-gray-500 text-[10px] font-mono">Scenarios derived from UNHCR cohort profiles + ISCO-08 mapping</span>
            </div>
          </>
        )}
      </div>

      {/* Animation player — always visible, outside scroll container */}
      <div className="bg-gray-900/95 backdrop-blur border border-gray-600 rounded-lg shadow-xl overflow-hidden">
        <FlowAnimationPlayer allFlows={allFlows} loading={flowsLoading} />
      </div>
    </div>
  )
}
