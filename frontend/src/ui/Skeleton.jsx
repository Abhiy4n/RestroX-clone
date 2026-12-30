const CHART_BARS = [38, 62, 46, 80, 54, 70, 32, 58, 88, 48, 66, 42]

export default function Skeleton({ className = '' }) {
  return <span className={`skeleton ${className}`.trim()} aria-hidden="true" />
}

// Stands in for one figure inside running text or a KPI.
export function SkeletonValue() {
  return <span role="status"><Skeleton className="skeleton--value" /><span className="sr-only">Loading</span></span>
}

export function SkeletonList({ rows = 3 }) {
  return <ul className="activity" aria-busy="true" aria-label="Loading">
    {Array.from({ length: rows }, (_, index) => <li key={index}><div><Skeleton /><Skeleton className="skeleton--short" /></div><Skeleton className="skeleton--tag" /></li>)}
  </ul>
}

export function SkeletonChart() {
  return <div className="chart chart--loading" role="status">
    {CHART_BARS.map((height, index) => <span className="skeleton" key={index} style={{ height: `${height}%` }} aria-hidden="true" />)}
    <span className="sr-only">Loading chart</span>
  </div>
}
