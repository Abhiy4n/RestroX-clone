import { useState, useSyncExternalStore } from 'react'
import { formatMoney } from '../ui/format.js'

const HEIGHT = 220
const PLOT = { left: 48, top: 14, bottom: 186 }
// Phones get a narrower drawing with fewer days, so the labels stay readable.
const WIDE = { width: 980, days: 14 }
const NARROW = { width: 380, days: 7 }
const narrowQuery = window.matchMedia('(max-width: 560px)')
const MAX_BAR = 24

// Money in and out per day, built from the wallet transactions already loaded.
export default function ActivityChart({ transactions, currency = 'NPR' }) {
  const [active, setActive] = useState(null)
  const { width, days: maxDays } = useSyncExternalStore(subscribeToWidth, () => narrowQuery.matches) ? NARROW : WIDE
  const right = width - 10
  const days = groupByDay(transactions).slice(-maxDays)
  if (!days.length) return <p className="card__note">Activity appears here after your first transaction.</p>

  const ceiling = niceCeiling(Math.max(...days.flatMap((day) => [day.credit, day.debit])) / 100) * 100
  const band = (right - PLOT.left) / days.length
  const bar = Math.min(MAX_BAR, band / 3)
  const height = (value) => (value / ceiling) * (PLOT.bottom - PLOT.top)
  const labelEvery = Math.ceil(days.length / 7)
  const hovered = days[active]
  const tipEdge = width === NARROW.width ? 30 : 14

  return <div className="chart" onPointerLeave={() => setActive(null)}>
    <svg viewBox={`0 0 ${width} ${HEIGHT}`} role="img" aria-label={`Money in and out for the last ${days.length} active days. Values are in the table that follows.`}>
      {[0, 0.5, 1].map((step) => {
        const y = PLOT.bottom - step * (PLOT.bottom - PLOT.top)
        return <g key={step}><line className="chart__grid" x1={PLOT.left} x2={right} y1={y} y2={y} /><text className="chart__axis" x={PLOT.left - 10} y={y + 4} textAnchor="end">{axisLabel((ceiling * step) / 100)}</text></g>
      })}
      {days.map((day, index) => {
        const center = PLOT.left + band * (index + 0.5)
        return <g key={day.key} onPointerEnter={() => setActive(index)}>
          <rect className={`chart__band${active === index ? ' is-active' : ''}`} x={center - band / 2} y={PLOT.top} width={band} height={PLOT.bottom - PLOT.top} />
          <path className="chart__bar chart__bar--in" d={column(center - bar - 1, height(day.credit), bar)} />
          <path className="chart__bar chart__bar--out" d={column(center + 1, height(day.debit), bar)} />
          {index % labelEvery === 0 && <text className="chart__axis" x={center} y={HEIGHT - 10} textAnchor="middle">{day.label}</text>}
        </g>
      })}
    </svg>
    {hovered && <div className="chart__tip" style={{ left: `${Math.min(100 - tipEdge, Math.max(tipEdge, ((PLOT.left + band * (active + 0.5)) / width) * 100))}%` }}>
      <strong>{hovered.label}</strong>
      <span><i className="swatch swatch--in" />In<b>{formatMoney(hovered.credit, currency)}</b></span>
      <span><i className="swatch swatch--out" />Out<b>{formatMoney(hovered.debit, currency)}</b></span>
    </div>}
    <table className="sr-only"><caption>Money in and out by day</caption><thead><tr><th>Day</th><th>In</th><th>Out</th></tr></thead><tbody>{days.map((day) => <tr key={day.key}><td>{day.label}</td><td>{formatMoney(day.credit, currency)}</td><td>{formatMoney(day.debit, currency)}</td></tr>)}</tbody></table>
  </div>
}

export function ActivityLegend() {
  return <div className="chart-legend"><span><i className="swatch swatch--in" />Money in</span><span><i className="swatch swatch--out" />Money out</span></div>
}

function subscribeToWidth(listener) {
  narrowQuery.addEventListener('change', listener)
  return () => narrowQuery.removeEventListener('change', listener)
}

function groupByDay(transactions) {
  const days = new Map()
  for (const transaction of transactions) {
    const date = new Date(transaction.posted_at)
    if (Number.isNaN(date.getTime())) continue
    const key = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
    const day = days.get(key) || { key, label: date.toLocaleDateString(undefined, { day: 'numeric', month: 'short' }), credit: 0, debit: 0 }
    day[transaction.direction === 'credit' ? 'credit' : 'debit'] += transaction.amount_minor
    days.set(key, day)
  }
  return [...days.values()].sort((a, b) => a.key - b.key)
}

function niceCeiling(value) {
  const magnitude = 10 ** Math.floor(Math.log10(Math.max(value, 1)))
  return [1, 2, 4, 5, 10].find((step) => step * magnitude >= value) * magnitude
}

function axisLabel(value) {
  return value >= 10000 ? `${Number((value / 1000).toFixed(1))}K` : value.toLocaleString('en-US')
}

// A column with a rounded top and a square baseline.
function column(x, height, width) {
  if (height <= 0) return ''
  const radius = Math.min(4, height, width / 2)
  const top = PLOT.bottom - height
  return `M${x} ${PLOT.bottom}V${top + radius}q0-${radius} ${radius}-${radius}h${width - radius * 2}q${radius} 0 ${radius} ${radius}V${PLOT.bottom}Z`
}
