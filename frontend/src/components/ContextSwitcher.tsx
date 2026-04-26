import { useStore } from '../lib/store'

const CONTEXTS = [
  { id: 'ukraine-europe', label: 'Ukraine → Europe',  dateRange: { from: '2022-01-01', to: '2024-12-31' } },
  { id: 'myanmar-asean',  label: 'Myanmar → ASEAN',   dateRange: { from: '2021-01-01', to: '2024-12-31' } },
]

export default function ContextSwitcher() {
  const { currentContext, setContext, setDateRange } = useStore()

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const ctx = CONTEXTS.find(c => c.id === e.target.value)
    if (!ctx) return
    setDateRange(ctx.dateRange)
    setContext(ctx.id)
  }

  return (
    <div className="absolute top-4 left-1/2 -translate-x-1/2 z-10">
      <select
        value={currentContext}
        onChange={handleChange}
        className="bg-gray-900/95 backdrop-blur text-white text-sm font-mono font-semibold border border-gray-500 rounded-lg px-4 py-2 cursor-pointer focus:outline-none focus:border-blue-400 shadow-lg"
      >
        {CONTEXTS.map(c => (
          <option key={c.id} value={c.id}>{c.label}</option>
        ))}
      </select>
    </div>
  )
}
