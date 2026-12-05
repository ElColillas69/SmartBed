// Generated with Claude (Anthropic, 2026).
import { describe, expect, it } from 'vitest'
import { CARE_DEFAULTS } from './care'
import { currentNight, headline, minutesChange, notes, numberChange, summariseWeek, weekDays } from './report'

const night = (day, minutes, extra = {}) => ({
  night: day, in_bed_minutes: minutes, bed_exits: 1, avg_temperature_c: 20, avg_humidity_percent: 50,
  in_progress: false, ...extra,
})

describe('weekly report', () => {
  it('counts a night until noon the next day', () => {
    expect(currentNight(new Date(2026, 10, 19, 9, 0))).toBe('2026-11-18')
    expect(currentNight(new Date(2026, 10, 19, 13, 0))).toBe('2026-11-19')
  })

  it('splits weeks Monday to Sunday', () => {
    const thu = new Date(2026, 10, 19, 15, 0)
    expect(weekDays(thu)).toEqual(['2026-11-16', '2026-11-17', '2026-11-18', '2026-11-19', '2026-11-20', '2026-11-21', '2026-11-22'])
    expect(weekDays(thu, 1)[0]).toBe('2026-11-09')
    // Monday morning still belongs to the previous week's Sunday night
    expect(weekDays(new Date(2026, 10, 16, 8, 0))[6]).toBe('2026-11-15')
    // across a month end
    expect(weekDays(new Date(2026, 10, 1, 15, 0))).toEqual(['2026-10-26', '2026-10-27', '2026-10-28', '2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01'])
    // the week the clocks went back (Sun 25 Oct 2026 in Ireland)
    expect(weekDays(new Date(2026, 9, 25, 15, 0))[0]).toBe('2026-10-19')
  })

  it('summarises only finished nights in the week', () => {
    const days = weekDays(new Date(2026, 10, 19, 15, 0))
    const week = summariseWeek([
      night('2026-11-16', 480), night('2026-11-17', 400, { bed_exits: 3 }),
      night('2026-11-19', 120, { in_progress: true }), night('2026-11-09', 300),
    ], days, 450)
    expect(week.count).toBe(2)
    expect(week.avgInBed).toBe(440)
    expect(week.onGoal).toBe(1)
    expect(week.exits).toBe(4)
    expect(week.shortest.night).toBe('2026-11-17')
  })

  it('describes the change from the week before', () => {
    expect(minutesChange(470, 440)).toBe('+30m')
    expect(minutesChange(400, 470)).toBe('−1h 10m')
    expect(minutesChange(442, 440)).toBe('same')
    expect(minutesChange(400, null)).toBe(null)
    expect(numberChange(1.5, 1)).toBe('+0.5')
    expect(numberChange(20.04, 20)).toBe('same')
    const w = (count, avgInBed) => ({ count, avgInBed })
    expect(headline(w(5, 470), w(7, 440))).toBe('More time in bed than the week before')
    expect(headline(w(5, 445), w(7, 440))).toBe('Much the same as the week before')
    expect(headline(w(1, 445), w(0, null))).toBe('1 night recorded')
    expect(headline(w(0, null), w(7, 440))).toBe('Nothing recorded this week')
  })

  it('flags missing, short, restless and cold nights', () => {
    const days = weekDays(new Date(2026, 10, 19, 15, 0))
    const week = summariseWeek([
      night('2026-11-16', 480), night('2026-11-17', 300, { bed_exits: 4, avg_temperature_c: 16.5 }),
    ], days, CARE_DEFAULTS.sleepGoalMinutes)
    const found = notes(week, CARE_DEFAULTS, '2026-11-19')
    const text = found.map((n) => n.text).join(' | ')
    // date wording depends on the browser's language, so match loosely
    expect(text).toMatch(/No readings for Wed[^|]*18[^|]*\. The bed/)   // Thursday is today, not missing
    expect(text).toContain('1 night under the 7h 30m goal')
    expect(text).toMatch(/Up 4 times on Tue[^|]*17/)
    expect(text).toMatch(/below 18°C on Tue[^|]*17/)
  })
})
