import { useEffect, useState } from 'react'
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts'
import { useStore } from '../lib/store'
import { api, type Signals, type SourceRecord } from '../lib/api'
import { generateMockSignals } from '../lib/mockData'

function Sparkline({ data, dataKey, color, label, source }: {
  data: Record<string, unknown>[]
  dataKey: string
  color: string
  label: string
  source: string
}) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-gray-300 text-[11px] font-mono uppercase tracking-wide font-semibold">{label}</span>
      <div style={{ height: 44 }}>
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data}>
            <Line type="monotone" dataKey={dataKey} stroke={color} dot={false} strokeWidth={2} />
            <Tooltip
              contentStyle={{ background: '#111827', border: '1px solid #374151', borderRadius: 4, fontSize: 11, fontFamily: 'monospace' }}
              labelStyle={{ color: '#d1d5db' }}
              itemStyle={{ color }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
      <span className="text-gray-500 text-[9px] font-mono">{source}</span>
    </div>
  )
}

export default function EconometricSparklines() {
  const { currentContext } = useStore()
  const [signals, setSignals]   = useState<Signals | null>(null)
  const [sources, setSources]   = useState<SourceRecord[]>([])

  const HOST = currentContext === 'ukraine-europe' ? 'POL' : 'THA'

  useEffect(() => {
    // Load mock signals immediately
    setSignals(generateMockSignals(currentContext, HOST))
    // Enrich with real API if available
    Promise.all([
      api.signals(currentContext, HOST),
      api.sources(),
    ]).then(([s, src]) => {
      setSignals(s)
      setSources(src)
    }).catch(() => {})
  }, [currentContext, HOST])

  if (!signals) return null

  const wageData = signals.wage_growth.map(w => ({ t: `${w.year}-${w.month}`, wage_index: w.wage_index }))
  const rteData  = signals.returns_to_education.map(r => ({ country: r.country, premium: r.premium }))
  const infData  = signals.informal_employment.map(i => ({ t: `${i.year}-${i.month}`, informal_share: i.informal_share * 100 }))

  const wageSource = sources.find(s => s.name.toLowerCase().includes('ilostat'))?.citation ?? 'ILOSTAT 2024'
  const rteSource  = sources.find(s => s.name.toLowerCase().includes('wdi') || s.name.toLowerCase().includes('world bank'))?.citation ?? 'World Bank WDI 2024'
  const infSource  = sources.find(s => s.name.toLowerCase().includes('informal'))?.citation ?? 'ILO 2024'

  return (
    <div className="absolute bottom-44 right-4 z-10 w-64 bg-gray-900/95 backdrop-blur border border-gray-600 rounded-lg p-4 flex flex-col gap-4 shadow-xl">
      <span className="text-white text-xs font-mono uppercase tracking-wider border-b border-gray-700 pb-2 font-semibold">
        Economic Signals — {HOST}
      </span>
      {wageData.length > 0 && (
        <Sparkline data={wageData} dataKey="wage_index" color="#60a5fa" label="Wage Index" source={wageSource.slice(0, 40)} />
      )}
      {rteData.length > 0 && (
        <Sparkline data={rteData} dataKey="premium" color="#34d399" label="Returns to Education" source={rteSource.slice(0, 40)} />
      )}
      {infData.length > 0 && (
        <Sparkline data={infData} dataKey="informal_share" color="#fb923c" label="Informal Employment %" source={infSource.slice(0, 40)} />
      )}
    </div>
  )
}
