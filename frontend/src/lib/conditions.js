import { agoText, isWithinWindow, minutesText, parseTime } from './time'

// When did the bed last change state? readings are newest first.
export function lastChange(readings) {
  if (!readings?.length) return null
  const current = readings[0].occupied
  const flip = readings.findIndex((r) => r.occupied !== current)
  const since = readings[flip === -1 ? readings.length - 1 : flip - 1]
  return { occupied: current, since: parseTime(since.recorded_at), sinceKnown: flip !== -1 }
}

// The LDR goes through the MCP3008, a 10-bit ADC, so the Pi reports 0 (dark) to 1023 (full brightness).
// That raw number means nothing to a caretaker, so the dashboard shows it as a percentage instead.
// It is relative brightness, not lux: the LDR is not calibrated.
export const LIGHT_MAX = 1023

export const lightPercent = (raw) => (raw == null ? null : Math.round((Math.min(Math.max(raw, 0), LIGHT_MAX) / LIGHT_MAX) * 100))

// Percent from the Settings slider back to the raw value the backend stores.
export const lightRaw = (percent) => Math.round((percent / 100) * LIGHT_MAX)

export function lightLabel(raw, threshold) {
  if (raw == null) return '—'
  if (raw > threshold) return 'Bright'
  if (raw > threshold * 0.4) return 'Dim'
  return 'Dark'
}

// One word under each room reading, so it can be read without comparing numbers.
// level matches the alert colours: ok (green), warning (amber).
export function tempStatus(temp, care) {
  if (temp == null) return null
  if (temp < care.lowTemp) return { text: 'Too cold', level: 'warning' }
  if (temp > care.highTemp) return { text: 'Too warm', level: 'warning' }
  return { text: 'Comfortable', level: 'ok' }
}

export function humidityStatus(humidity, care) {
  if (humidity == null) return null
  if (humidity > care.humidityLimit) return { text: 'Too humid', level: 'warning' }
  if (humidity < 30) return { text: 'Dry', level: 'ok' }
  return { text: 'Comfortable', level: 'ok' }
}

export function lightStatus(raw, threshold) {
  const label = lightLabel(raw, threshold)
  if (label === 'Bright') return { text: 'Bright · lights may be on', level: 'warning' }
  if (label === 'Dim') return { text: 'Dim', level: 'ok' }
  if (label === 'Dark') return { text: 'Dark · good for sleep', level: 'ok' }
  return null
}

// Turn the latest data into things a caretaker should notice, most urgent first.
// Readings older than this are no longer treated as the current state of the room.
export const STALE_MINUTES = 5

export const isStale = (latest, now = new Date()) =>
  !!latest && (now - parseTime(latest.recorded_at)) / 60000 > STALE_MINUTES

// "18–26°C"
export const tempRange = (care) => `${care.lowTemp}–${care.highTemp}°C`

// `heating` is the saved preference ({ target_temperature_c, heating_enabled, light_warning_threshold }), if loaded.
export function deriveConditions({ latest, readings, commands, care, heating, now = new Date() }) {
  const out = []
  if (!latest) return out
  const updated = parseTime(latest.recorded_at)
  const staleMinutes = (now - updated) / 60000

  if (commands?.buzzer_on) {
    out.push({ id: 'alarm', level: 'info', title: 'Alarm is ringing', detail: 'The bedside buzzer is sounding.', alarmIds: commands.due_alarm_ids })
  }

  const stale = staleMinutes > STALE_MINUTES
  if (stale) {
    out.push({ id: 'stale', level: 'warning', title: 'No data from the bed', detail: `Last reading ${agoText(staleMinutes)}. Check the Pi is powered and online.` })
  }

  const change = lastChange(readings)
  if (change && !change.occupied) {
    const away = (now - change.since) / 60000
    const night = isWithinWindow(now, care.nightStart, care.nightEnd)
    if (night && away >= care.graceMinutes) {
      const title = away < 1 ? 'Just got out of bed' : `Out of bed for ${minutesText(away)}`
      const why = care.graceMinutes
        ? `That's past the ${minutesText(care.graceMinutes)} allowed at night.`
        : 'Set to alert straight away at night.'
      out.push({ id: 'exit', level: 'critical', title, detail: `${why} Check on ${care.residentName}.` })
    } else if (night) {
      const left = care.graceMinutes - away
      const sofar = away < 1 ? 'Got up a moment ago.' : `Up for ${minutesText(away)} so far.`
      out.push({ id: 'exit', level: 'info', title: 'Out of bed', detail: `${sofar} Alert in ${left < 1 ? 'under a minute' : minutesText(Math.ceil(left))} if not back.` })
    }
  }

  // With stale data, say what the last reading showed rather than what the room is like now.
  const is = stale ? 'was' : 'is'
  const reading = (v) => (stale ? `${v} at the last reading` : v)
  const temp = `${latest.temperature_c.toFixed(1)}°C`
  const heaterNote = !heating ? ''
    : heating.heating_enabled ? ` Heater target is ${heating.target_temperature_c}°C.`
    : ' Automatic heating is paused.'
  if (latest.temperature_c < care.lowTemp) {
    out.push({ id: 'cold', level: 'warning', title: `Room ${is} cold`, detail: `${reading(temp)}, below the preferred range (${tempRange(care)}).${heaterNote}` })
  } else if (latest.temperature_c > care.highTemp) {
    out.push({ id: 'hot', level: 'warning', title: `Room ${is} warm`, detail: `${reading(temp)}, above the preferred range (${tempRange(care)}).` })
  }
  if (latest.humidity_percent > care.humidityLimit) {
    out.push({ id: 'humid', level: 'warning', title: `Humidity ${is} high`, detail: `${reading(`${Math.round(latest.humidity_percent)}%`)}, above the ${care.humidityLimit}% limit.` })
  }

  // commands are re-evaluated against current settings; the stored flag is not
  if (commands ? commands.light_warning : latest.light_warning) {
    const limit = heating?.light_warning_threshold
    const above = limit == null ? 'above the warning level' : `above the ${lightPercent(limit)}% warning level`
    out.push({ id: 'light', level: 'warning', title: `Room ${is} bright`, detail: `${reading(`${lightPercent(latest.light_level)}% brightness`)}, ${above}. A light may be on.` })
  }

  const rank = { critical: 0, warning: 1, info: 2 }
  return out.sort((a, b) => rank[a.level] - rank[b.level])
}
