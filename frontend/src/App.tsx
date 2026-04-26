import Globe from './components/Globe'
import TimelineScrubber from './components/TimelineScrubber'
import ContextSwitcher from './components/ContextSwitcher'
import DualDisplacementToggle from './components/DualDisplacementToggle'
import DualInterfacePanel from './components/DualInterfacePanel'
import EconometricSparklines from './components/EconometricSparklines'
import HonestLimitsPanel from './components/HonestLimitsPanel'

// Layout z-index guide:
//   Globe (canvas) — z-0
//   Map controls (MapLibre) — z-1
//   Overlay panels — z-10
//   HonestLimitsPanel slide-out — z-30

export default function App() {
  return (
    <div className="w-screen h-screen bg-gray-950 overflow-hidden relative">
      {/* Full-screen globe */}
      <Globe />

      {/* Top-center: context switcher */}
      <ContextSwitcher />

      {/* Left panel: interface mode + worker/policy content (top-16 to avoid ContextSwitcher) */}
      <DualInterfacePanel />

      {/* Right panel: dual-displacement toggle + corridors (top-16) */}
      <DualDisplacementToggle />

      {/* Bottom-right above scrubber: econometric sparklines */}
      <EconometricSparklines />

      {/* Bottom-right: limits & sources trigger + slide-out */}
      <HonestLimitsPanel />

      {/* Bottom bar: D3 timeline scrubber */}
      <TimelineScrubber />

      {/* Map legend — explains the three visual elements */}
      <div className="absolute bottom-40 left-4 z-10 bg-gray-900/95 backdrop-blur border border-gray-600 rounded-lg px-3 py-2.5 flex flex-col gap-1.5 shadow-xl">
        <span className="text-gray-400 text-[10px] font-mono uppercase tracking-wider mb-0.5">Map Legend</span>
        <div className="flex items-center gap-2">
          <svg width="22" height="10" className="shrink-0"><line x1="0" y1="5" x2="22" y2="5" stroke="#60a5fa" strokeWidth="3" markerEnd="url(#arr)"/><defs><marker id="arr" markerWidth="6" markerHeight="6" refX="6" refY="3" orient="auto"><path d="M0,0 L6,3 L0,6 Z" fill="#60a5fa"/></marker></defs></svg>
          <span className="text-gray-200 text-xs font-mono">Arcs — skill-flow corridors (ISCO color)</span>
        </div>
        <div className="flex items-center gap-2">
          <svg width="22" height="14" className="shrink-0"><polygon points="11,2 20,7 20,12 11,17 2,12 2,7" fill="#a78bfa" opacity="0.85" transform="scale(0.75) translate(3,0)"/></svg>
          <span className="text-gray-200 text-xs font-mono">Hexagons — instability towers (host cities)</span>
        </div>
        <div className="flex items-center gap-2">
          <svg width="22" height="14" className="shrink-0"><circle cx="11" cy="7" r="5" fill="#ef4444" opacity="0.8"/></svg>
          <span className="text-gray-200 text-xs font-mono">Circles — ACLED conflict events</span>
        </div>
      </div>
    </div>
  )
}
