import { useEffect, useRef, useCallback } from 'react'
import * as d3 from 'd3'
import { useStore } from '../lib/store'
import { api, type ContextConfig } from '../lib/api'
import { useState } from 'react'
import { MOCK_CONTEXT_CONFIGS } from '../lib/mockData'

const SEVERITY_COLOR: Record<string, string> = {
  critical: '#ef4444',
  high:     '#f97316',
  medium:   '#eab308',
  low:      '#22c55e',
}

const MARGIN = { left: 56, right: 56, top: 28, bottom: 36 }
const HEIGHT  = 110

interface AnchorEvent {
  date: Date
  label: string
  severity: string
}

export default function TimelineScrubber() {
  const svgRef   = useRef<SVGSVGElement>(null)
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null)

  const { currentContext, dateRange, setDateRange } = useStore()
  const [anchors, setAnchors] = useState<AnchorEvent[]>([])

  // Full range per context
  const FULL_RANGE: Record<string, [Date, Date]> = {
    'ukraine-europe': [new Date('2022-01-01'), new Date('2024-12-31')],
    'myanmar-asean':  [new Date('2021-01-01'), new Date('2024-12-31')],
  }

  const [fullMin, fullMax] = FULL_RANGE[currentContext] ?? [new Date('2022-01-01'), new Date('2024-12-31')]

  // Load mock anchor events immediately, enrich with real API if available
  useEffect(() => {
    const mock = MOCK_CONTEXT_CONFIGS[currentContext as keyof typeof MOCK_CONTEXT_CONFIGS]
    if (mock) {
      setAnchors(mock.timeline_anchor_events.map(e => ({
        date: new Date(e.date), label: e.label, severity: e.severity,
      })))
    }
    api.context(currentContext).then((cfg: ContextConfig) => {
      if (cfg.timeline_anchor_events.length > 0) {
        setAnchors(cfg.timeline_anchor_events.map(e => ({
          date: new Date(e.date), label: e.label, severity: e.severity,
        })))
      }
    }).catch(() => {})
  }, [currentContext])

  const emitRange = useCallback((from: Date, to: Date) => {
    if (debounce.current) clearTimeout(debounce.current)
    debounce.current = setTimeout(() => {
      setDateRange({
        from: d3.timeFormat('%Y-%m-%d')(from),
        to:   d3.timeFormat('%Y-%m-%d')(to),
      })
    }, 200)
  }, [setDateRange])

  useEffect(() => {
    const svg = svgRef.current
    if (!svg) return

    const totalW = svg.parentElement?.clientWidth ?? 800
    const innerW = totalW - MARGIN.left - MARGIN.right
    const innerH = HEIGHT - MARGIN.top - MARGIN.bottom

    d3.select(svg).selectAll('*').remove()
    svg.setAttribute('width', String(totalW))
    svg.setAttribute('height', String(HEIGHT))

    const g = d3.select(svg).append('g')
      .attr('transform', `translate(${MARGIN.left},${MARGIN.top})`)

    const x = d3.scaleTime().domain([fullMin, fullMax]).range([0, innerW]).clamp(true)

    // Track bar
    g.append('rect')
      .attr('x', 0).attr('y', innerH / 2 - 4)
      .attr('width', innerW).attr('height', 8)
      .attr('rx', 4)
      .attr('fill', '#1f2937')

    // Selected range highlight
    const fromDate = new Date(dateRange.from)
    const toDate   = new Date(dateRange.to)
    const selX1 = x(fromDate)
    const selX2 = x(toDate)

    const selRect = g.append('rect')
      .attr('x', selX1).attr('y', innerH / 2 - 6)
      .attr('width', selX2 - selX1).attr('height', 12)
      .attr('rx', 4)
      .attr('fill', '#3b82f6').attr('opacity', 0.7)

    // Anchor event markers
    for (const anchor of anchors) {
      const ax = x(anchor.date)
      if (ax < 0 || ax > innerW) continue
      g.append('line')
        .attr('x1', ax).attr('x2', ax)
        .attr('y1', 4).attr('y2', innerH - 4)
        .attr('stroke', SEVERITY_COLOR[anchor.severity] ?? '#9ca3af')
        .attr('stroke-width', 2)
        .attr('stroke-dasharray', '4,3')

      g.append('text')
        .attr('x', ax).attr('y', 2)
        .attr('text-anchor', 'middle')
        .attr('dominant-baseline', 'auto')
        .attr('fill', SEVERITY_COLOR[anchor.severity] ?? '#d1d5db')
        .attr('font-size', '11px')
        .attr('font-family', 'monospace')
        .attr('font-weight', '600')
        .text(anchor.label.length > 22 ? anchor.label.slice(0, 20) + '…' : anchor.label)
    }

    // Axis
    g.append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(
        d3.axisBottom(x)
          .ticks(7)
          .tickFormat(d => d3.timeFormat('%b %Y')(d as Date))
      )
      .call(gg => {
        gg.select('.domain').attr('stroke', '#6b7280').attr('stroke-width', 1.5)
        gg.selectAll('text').attr('fill', '#e5e7eb').attr('font-size', '12px').attr('font-family', 'monospace')
        gg.selectAll('.tick line').attr('stroke', '#6b7280').attr('stroke-width', 1.5).attr('y2', 6)
      })

    // Drag handles
    let draggingFrom = false
    let draggingTo   = false
    let localFrom = fromDate
    let localTo   = toDate

    const handleRadius = 11

    const handleFrom = g.append('circle')
      .attr('cx', x(localFrom)).attr('cy', innerH / 2)
      .attr('r', handleRadius)
      .attr('fill', '#60a5fa').attr('stroke', '#1d4ed8').attr('stroke-width', 2.5)
      .attr('cursor', 'ew-resize')
      .style('user-select', 'none')

    const handleTo = g.append('circle')
      .attr('cx', x(localTo)).attr('cy', innerH / 2)
      .attr('r', handleRadius)
      .attr('fill', '#60a5fa').attr('stroke', '#1d4ed8').attr('stroke-width', 2.5)
      .attr('cursor', 'ew-resize')
      .style('user-select', 'none')

    function updateVisuals() {
      const x1 = x(localFrom)
      const x2 = x(localTo)
      handleFrom.attr('cx', x1)
      handleTo.attr('cx', x2)
      selRect.attr('x', x1).attr('width', Math.max(0, x2 - x1))
    }

    handleFrom.call(
      d3.drag<SVGCircleElement, unknown>()
        .on('start', () => { draggingFrom = true })
        .on('drag', (event) => {
          if (!draggingFrom) return
          const nx = Math.min(event.x, x(localTo) - 10)
          localFrom = x.invert(Math.max(0, nx))
          updateVisuals()
          emitRange(localFrom, localTo)
        })
        .on('end', () => { draggingFrom = false })
    )

    handleTo.call(
      d3.drag<SVGCircleElement, unknown>()
        .on('start', () => { draggingTo = true })
        .on('drag', (event) => {
          if (!draggingTo) return
          const nx = Math.max(event.x, x(localFrom) + 10)
          localTo = x.invert(Math.min(innerW, nx))
          updateVisuals()
          emitRange(localFrom, localTo)
        })
        .on('end', () => { draggingTo = false })
    )

  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anchors, currentContext, fullMin, fullMax])

  return (
    <div className="absolute bottom-0 left-0 right-0 bg-gray-900/95 backdrop-blur border-t border-gray-600 px-3 py-2">
      <div className="text-gray-300 text-xs font-mono font-semibold mb-1 pl-14 tracking-wide">
        {dateRange.from} &rarr; {dateRange.to}
      </div>
      <svg ref={svgRef} className="w-full" style={{ height: HEIGHT }} />
    </div>
  )
}
