// Generated with Claude (Anthropic, 2026): weekly sleep report page.
import { NavLink } from 'react-router-dom'
import { Printer } from 'lucide-react'
import { useState } from 'react'
import { Card, PageHead } from '../components/ui'
import { api } from '../lib/api'
import { useBed } from '../lib/BedData'
import { currentNight, headline, minutesChange, notes, numberChange, summariseWeek, weekDays } from '../lib/report'
import { duration, nightLabel } from '../lib/time'
import { usePoll } from '../lib/usePoll'
import NoData from './NoData'

// 31 days (the backend's limit) covers "2 weeks ago" and the week before it.
const WEEKS = [
  { back: 0, label: 'This week' },
  { back: 1, label: 'Last week' },
  { back: 2, label: '2 weeks ago' },
]

const longDate = (day) => new Date(`${day}T12:00:00`).toLocaleDateString([], { day: 'numeric', month: 'short' })
const fixed = (v, digits = 1, unit = '') => (v == null ? '—' : `${v.toFixed(digits)}${unit}`)

// The tabs at the top of the Nights section.
export function NightsTabs() {
  return (
    <div className="seg nights-tabs no-print" role="navigation" aria-label="Nights">
      <NavLink to="/sleep" end>Last 7 nights</NavLink>
      <NavLink to="/sleep/week">Weekly report</NavLink>
    </div>
  )
}

function Change({ value, better }) {
  if (value == null) return <p>no week before to compare</p>
  if (value === 'same') return <p>same as the week before</p>
  const up = value.startsWith('+')
  const tone = better === undefined ? '' : up === (better === 'up') ? 'better' : 'worse'
  return <p><span className={`change ${tone}`}>{value}</span> on the week before</p>
}

export default function WeekReport() {
  const { care } = useBed()
  const [back, setBack] = useState(0)
  const history = usePoll(() => api.nights(31), 60000)

  if (!history.data) return <><NightsTabs /><NoData state={history} /></>

  const now = new Date()
  const goal = care.sleepGoalMinutes
  const days = weekDays(now, back)
  const week = summariseWeek(history.data, days, goal)
  const prev = summariseWeek(history.data, weekDays(now, back + 1), goal)
  const today = currentNight(now)
  const flagged = notes(week, care, today)
  const max = Math.max(goal * 1.15, ...week.slots.map((s) => s.night?.in_bed_minutes ?? 0), ...prev.slots.map((s) => s.night?.in_bed_minutes ?? 0))

  return (
    <>
      <NightsTabs />
      <PageHead kicker={`${care.residentName} · ${longDate(days[0])} to ${longDate(days[6])}`} title={headline(week, prev)}>
        <div className="report-tools no-print">
          <div className="seg" role="group" aria-label="Week">
            {WEEKS.map((w) => (
              <button key={w.back} type="button" aria-pressed={back === w.back} onClick={() => setBack(w.back)}>{w.label}</button>
            ))}
          </div>
          <button type="button" className="btn ghost sm" onClick={() => window.print()}>
            <Printer size={16} strokeWidth={1.75} /> Print
          </button>
        </div>
      </PageHead>

      <dl className="facts summary">
        <div>
          <dt>Average in bed</dt><dd>{duration(week.avgInBed)}</dd>
          <Change value={minutesChange(week.avgInBed, prev.avgInBed)} better="up" />
        </div>
        <div>
          <dt>Nights on goal</dt><dd>{week.onGoal}<small> / {week.count}</small></dd>
          <p>goal is {duration(goal)}</p>
        </div>
        <div>
          <dt>Times up a night</dt><dd>{fixed(week.exitsPerNight)}</dd>
          <Change value={numberChange(week.exitsPerNight, prev.exitsPerNight)} better="down" />
        </div>
        <div>
          <dt>Room while in bed</dt><dd>{fixed(week.avgTemp, 1, '°C')}</dd>
          <p>{week.avgHumidity != null ? `${Math.round(week.avgHumidity)}% humidity` : 'average'}</p>
        </div>
      </dl>

      <Card title="Worth a look">
        {!week.count ? (
          <p className="all-clear">No finished nights in this week yet.</p>
        ) : flagged.length ? (
          <ul className="log">
            {flagged.map((n, i) => (
              <li key={i} className={`log-item ${n.level}`}><span className="tag">{n.tag}</span><strong>{n.text}</strong></li>
            ))}
          </ul>
        ) : (
          <p className="all-clear">Nothing unusual. Every night met the goal and the room stayed in range.</p>
        )}
      </Card>

      <Card title="Each night" action={
        <div className="legend">
          <span><i className="in" />goal met</span>
          <span><i className="short" />short</span>
          <span><i className="prev" />week before</span>
        </div>
      }>
        <div className="bars" style={{ '--cols': 7 }}>
          <div className="goal-line" style={{ bottom: `${(goal / max) * 100}%` }}><span>goal</span></div>
          {week.slots.map(({ day, night }, i) => {
            const before = prev.slots[i].night
            return (
              <div className="bar-col" key={day}>
                {before && !before.in_progress && (
                  <span className="bar-prev" style={{ bottom: `${(before.in_bed_minutes / max) * 100}%` }}
                    title={`${nightLabel(before.night)}: ${duration(before.in_bed_minutes)}`} />
                )}
                {night ? (
                  <div className={`bar ${night.in_bed_minutes < goal && !night.in_progress ? 'short' : ''} ${night.in_progress ? 'live' : ''}`}
                    style={{ height: `${(night.in_bed_minutes / max) * 100}%` }}
                    title={`${nightLabel(day)}: ${duration(night.in_bed_minutes)}`}>
                    <span className="bar-val">{duration(night.in_bed_minutes).replace(' ', '')}</span>
                  </div>
                ) : (
                  <span className="bar-none">{day < today ? 'no data' : ''}</span>
                )}
              </div>
            )
          })}
        </div>
        <div className="bar-days" style={{ '--cols': 7 }}>
          {days.map((d) => <span key={d}>{d === today ? 'tonight' : nightLabel(d).split(' ')[0].replace(',', '')}</span>)}
        </div>
      </Card>

      <Card title="Compared with the week before">
        <div className="table-wrap">
          <table className="table compare">
            <thead><tr><th /><th>This week</th><th>Week before</th><th>Change</th></tr></thead>
            <tbody>
              <tr><td>Nights recorded</td><td className="num">{week.count}</td><td className="num">{prev.count}</td><td className="num">{back === 0 ? 'week not over' : numberChange(week.count, prev.count, 0) ?? '—'}</td></tr>
              <tr><td>Average in bed</td><td className="num">{duration(week.avgInBed)}</td><td className="num">{duration(prev.avgInBed)}</td><td className="num">{minutesChange(week.avgInBed, prev.avgInBed) ?? '—'}</td></tr>
              <tr><td>Longest night</td><td className="num">{duration(week.longest?.in_bed_minutes)}</td><td className="num">{duration(prev.longest?.in_bed_minutes)}</td><td className="num">{minutesChange(week.longest?.in_bed_minutes, prev.longest?.in_bed_minutes) ?? '—'}</td></tr>
              <tr><td>Shortest night</td><td className="num">{duration(week.shortest?.in_bed_minutes)}</td><td className="num">{duration(prev.shortest?.in_bed_minutes)}</td><td className="num">{minutesChange(week.shortest?.in_bed_minutes, prev.shortest?.in_bed_minutes) ?? '—'}</td></tr>
              <tr><td>Times up, in total</td><td className="num">{week.exits}</td><td className="num">{prev.exits}</td><td className="num">{numberChange(week.exits, prev.exits, 0) ?? '—'}</td></tr>
              <tr><td>Room temperature</td><td className="num">{fixed(week.avgTemp, 1, '°')}</td><td className="num">{fixed(prev.avgTemp, 1, '°')}</td><td className="num">{numberChange(week.avgTemp, prev.avgTemp, 1, '°') ?? '—'}</td></tr>
              <tr><td>Humidity</td><td className="num">{fixed(week.avgHumidity, 0, '%')}</td><td className="num">{fixed(prev.avgHumidity, 0, '%')}</td><td className="num">{numberChange(week.avgHumidity, prev.avgHumidity, 0, '%') ?? '—'}</td></tr>
            </tbody>
          </table>
        </div>
      </Card>

      <p className="note print-only">Printed {now.toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })} from smartbed.</p>
    </>
  )
}
