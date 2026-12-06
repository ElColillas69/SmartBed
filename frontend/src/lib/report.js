// Generated with Claude (Anthropic, 2026): weekly sleep report.
// Groups the nightly summaries from /sleep/nights into Monday to Sunday weeks
// and compares a week with the one before it. Pure functions, so they are tested
// in report.test.js without a browser.
import { duration, nightLabel } from './time'

// A night is named after the evening it starts on: "2026-11-16" is Monday night.
// Built from local date parts, not toISOString(), which would shift to UTC.
export function dayKey(date) {
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${m}-${d}`
}

// The night `now` belongs to. Before noon it is still last night (same 12 hour
// shift the backend uses in summarise_nights).
export function currentNight(now = new Date()) {
  return dayKey(new Date(now.getTime() - 12 * 3600_000))
}

// The seven night keys of the week `weeksBack` weeks before the current one.
// setDate() instead of adding milliseconds, so clock changes don't skip a day.
export function weekDays(now = new Date(), weeksBack = 0) {
  const [y, m, d] = currentNight(now).split('-').map(Number)
  const day = new Date(y, m - 1, d)
  const monday = d - ((day.getDay() + 6) % 7) - weeksBack * 7
  return Array.from({ length: 7 }, (_, i) => dayKey(new Date(y, m - 1, monday + i)))
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

export function summariseWeek(nights, days, goal) {
  const byDay = new Map((nights ?? []).map((n) => [n.night, n]))
  const slots = days.map((day) => ({ day, night: byDay.get(day) ?? null }))
  const done = slots.map((s) => s.night).filter((n) => n && !n.in_progress)
  const humidity = done.map((n) => n.avg_humidity_percent).filter((v) => v != null)
  const byLength = [...done].sort((a, b) => a.in_bed_minutes - b.in_bed_minutes)
  return {
    days,
    slots,
    count: done.length,
    avgInBed: mean(done.map((n) => n.in_bed_minutes)),
    onGoal: done.filter((n) => n.in_bed_minutes >= goal).length,
    exits: done.reduce((a, n) => a + n.bed_exits, 0),
    exitsPerNight: mean(done.map((n) => n.bed_exits)),
    avgTemp: mean(done.map((n) => n.avg_temperature_c)),
    avgHumidity: mean(humidity),
    shortest: byLength[0] ?? null,
    longest: byLength.at(-1) ?? null,
  }
}

// "+25m", "−1h 05m", "same". Null when either week has nothing to compare.
export function minutesChange(now, before) {
  if (now == null || before == null) return null
  const diff = Math.round(now - before)
  if (Math.abs(diff) < 5) return 'same'
  return `${diff > 0 ? '+' : '−'}${duration(Math.abs(diff))}`
}

export function numberChange(now, before, digits = 1, unit = '') {
  if (now == null || before == null) return null
  const diff = Number((now - before).toFixed(digits))
  if (diff === 0) return 'same'
  return `${diff > 0 ? '+' : '−'}${Math.abs(diff).toFixed(digits)}${unit}`
}

// One line for the page title, written the way a carer would say it.
export function headline(week, previous) {
  if (!week.count) return 'Nothing recorded this week'
  if (!previous.count || week.avgInBed == null) {
    return `${week.count} night${week.count === 1 ? '' : 's'} recorded`
  }
  const diff = week.avgInBed - previous.avgInBed
  if (diff >= 15) return 'More time in bed than the week before'
  if (diff <= -15) return 'Less time in bed than the week before'
  return 'Much the same as the week before'
}

const short = (day) => nightLabel(day).replace(',', '')
const list = (items) => (items.length < 3 ? items.join(' and ') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`)

// Things a carer should look at. Most important first.
export function notes(week, care, today = currentNight()) {
  const out = []
  const nights = week.slots.map((s) => s.night).filter((n) => n && !n.in_progress)

  const missing = week.slots.filter((s) => !s.night && s.day < today).map((s) => short(s.day))
  if (missing.length) {
    out.push({ tag: 'gap', level: 'warning',
      text: `No readings for ${list(missing)}. The bed was empty or the Pi was off.` })
  }

  const under = nights.filter((n) => n.in_bed_minutes < care.sleepGoalMinutes)
  if (under.length) {
    const s = week.shortest
    out.push({ tag: 'short', level: under.length >= 3 ? 'warning' : 'info',
      text: `${under.length} night${under.length === 1 ? '' : 's'} under the ${duration(care.sleepGoalMinutes)} goal. ` +
        `Shortest was ${short(s.night)} at ${duration(s.in_bed_minutes)}.` })
  }

  const restless = [...nights].sort((a, b) => b.bed_exits - a.bed_exits)[0]
  if (restless && restless.bed_exits >= 3) {
    out.push({ tag: 'up', level: 'warning', text: `Up ${restless.bed_exits} times on ${short(restless.night)}.` })
  }

  const cold = nights.filter((n) => n.avg_temperature_c < care.lowTemp)
  const warm = nights.filter((n) => n.avg_temperature_c > care.highTemp)
  if (cold.length) out.push({ tag: 'room', level: 'warning', text: `Room averaged below ${care.lowTemp}°C on ${list(cold.map((n) => short(n.night)))}.` })
  if (warm.length) out.push({ tag: 'room', level: 'warning', text: `Room averaged above ${care.highTemp}°C on ${list(warm.map((n) => short(n.night)))}.` })

  const damp = nights.filter((n) => n.avg_humidity_percent != null && n.avg_humidity_percent > care.humidityLimit)
  if (damp.length) out.push({ tag: 'room', level: 'warning', text: `Humidity above ${care.humidityLimit}% on ${list(damp.map((n) => short(n.night)))}.` })

  return out.sort((a, b) => (a.level === b.level ? 0 : a.level === 'warning' ? -1 : 1))
}
