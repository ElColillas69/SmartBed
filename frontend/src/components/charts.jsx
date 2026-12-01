import { clock, duration, parseTime } from '../lib/time'

export function downsample(points, buckets = 60) {
  if (points.length <= buckets) return points
  const t0 = points[0].t
  const size = (points.at(-1).t - t0) / buckets || 1
  const groups = new Map()
  for (const p of points) {
    const k = Math.min(buckets - 1, Math.floor((p.t - t0) / size))
    const g = groups.get(k) ?? { t: 0, v: 0, n: 0 }
    g.t += p.t; g.v += p.v; g.n += 1
    groups.set(k, g)
  }
  return [...groups.values()].map((g) => ({ t: g.t / g.n, v: g.v / g.n }))
}

// A small trend chart that can be read on its own: the scale on the left, the time span
// underneath, a dot on the latest value, and the low/high of the period in words.
// band: [low, high] shaded as the preferred range. limit: a dashed line where an alert starts.
// format: how values are written, e.g. (v) => `${v.toFixed(1)}°C`.
export function Sparkline({ points: raw, band, limit, color = 'var(--ink)', label, minSpan = 1, format = (v) => String(Math.round(v)) }) {
  const points = downsample(raw)
  if (points.length < 2) return <div className="spark" aria-hidden />
  const W = 300
  const H = 48
  const values = points.map((p) => p.v)
  const marks = [...(band ?? []), ...(limit != null ? [limit] : [])]
  let lo = Math.min(...values, ...marks)
  let hi = Math.max(...values, ...marks)
  if (hi - lo < minSpan) { const mid = (hi + lo) / 2; hi = mid + minSpan / 2; lo = mid - minSpan / 2 }
  const t0 = points[0].t
  const span = points.at(-1).t - t0 || 1
  const x = (t) => ((t - t0) / span) * W
  const y = (v) => H - 3 - ((v - lo) / (hi - lo)) * (H - 6)
  const d = points.map((p, i) => `${i ? 'L' : 'M'}${x(p.t).toFixed(1)},${y(p.v).toFixed(1)}`).join('')
  const rawValues = raw.map((p) => p.v)
  const low = Math.min(...rawValues)
  const high = Math.max(...rawValues)
  const last = points.at(-1)
  const pct = (v) => `${(y(v) / H) * 100}%`
  const key = [band && 'shaded = preferred range', limit != null && `dashes = alert at ${format(limit)}`].filter(Boolean).join(' · ')
  return (
    <figure className="spark-fig">
      <div className="spark-plot">
        <div className="spark-axis" aria-hidden><span>{format(hi)}</span><span>{format(lo)}</span></div>
        <div className="spark-area">
          <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img"
            aria-label={`${label}: low ${format(low)}, high ${format(high)}, now ${format(raw.at(-1).v)}`}>
            {band && (
              <rect x="0" width={W} y={y(band[1])} height={Math.max(0, y(band[0]) - y(band[1]))} fill="var(--band)" />
            )}
            {limit != null && (
              <line x1="0" x2={W} y1={y(limit)} y2={y(limit)} stroke="var(--ink-3)" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />
            )}
            <path d={d} fill="none" stroke={color} strokeWidth="1.5" vectorEffect="non-scaling-stroke" strokeLinejoin="round" />
          </svg>
          <span className="spark-dot" style={{ top: pct(last.v), background: color }} aria-hidden />
        </div>
      </div>
      <div className="spark-time" aria-hidden><span>{clock(new Date(points[0].t))}</span><span>now</span></div>
      <figcaption className="spark-cap">
        Low {format(low)} · High {format(high)}
        {key && <><br />{key}</>}
      </figcaption>
    </figure>
  )
}

export function GoalBar({ minutes, goal }) {
  const total = Math.max(goal, minutes ?? 0)
  const hours = Math.floor(total / 60)
  return (
    <div className="goal">
      <div className="goal-track" role="img" aria-label={`${duration(minutes)} of a ${duration(goal)} goal`}>
        <span className="goal-fill" style={{ width: `${Math.min(100, ((minutes ?? 0) / total) * 100)}%` }} />
        {Array.from({ length: hours }, (_, i) => (
          <i key={i} style={{ left: `${(((i + 1) * 60) / total) * 100}%` }} />
        ))}
        <b className="goal-mark" style={{ left: `${(goal / total) * 100}%` }} />
      </div>
    </div>
  )
}

export function OccupancyStrip({ readings, hours = 8, now = new Date() }) {
  const end = now.getTime()
  const start = end - hours * 3600_000
  const asc = readings
    .map((r) => ({ t: parseTime(r.recorded_at).getTime(), occupied: r.occupied }))
    .filter((r) => r.t >= start)
    .reverse()
  const segments = []
  let cursor = start
  asc.forEach((r, i) => {
    const next = asc[i + 1]?.t ?? end
    if (r.t > cursor) segments.push({ kind: 'gap', from: cursor, to: r.t })
    const to = Math.min(next, r.t + 10 * 60_000) // don't stretch over long silences
    const kind = r.occupied ? 'in' : 'out'
    const prev = segments.at(-1)
    if (prev?.kind === kind && prev.to === r.t) prev.to = to
    else segments.push({ kind, from: r.t, to })
    cursor = to
  })
  if (cursor < end) segments.push({ kind: 'gap', from: cursor, to: end })
  const ticks = Array.from({ length: hours + 1 }, (_, i) => new Date(start + i * 3600_000))
  return (
    <div className="timeline">
      <div className="strip" role="img" aria-label={`Bed occupancy over the last ${hours} hours`}>
        {segments.map((s, i) => (
          <span key={i} className={s.kind} style={{ width: `${((s.to - s.from) / (end - start)) * 100}%` }}
            title={`${s.kind === 'in' ? 'In bed' : s.kind === 'out' ? 'Out of bed' : 'No data'} ${clock(new Date(s.from))}–${clock(new Date(s.to))}`} />
        ))}
      </div>
      <div className="axis">
        {ticks.map((t, i) => (
          <span key={i} style={{ left: `${(i / hours) * 100}%` }}>{i === hours ? 'now' : i % 2 ? '' : clock(t)}</span>
        ))}
      </div>
    </div>
  )
}
