import type { DaySummary } from '../../preload/api.ts'
import { GOOD_DAY } from '../../core/dailies.ts'
import { findDuration } from '../../core/duration.ts'

export const wasGoodDay = (count: number): boolean => count >= GOOD_DAY

/** Says what is done. Never what is missing. */
export function summarize(count: number): string {
  if (count === 0) return 'Nothing logged yet'
  if (count === 1) return '1 thing done'
  return wasGoodDay(count) ? `A good day. ${count} things done.` : `${count} things done`
}

/** Splits an entry around its typed time: [before, time, after]. */
export function splitTime(text: string): [string, string, string] {
  const time = findDuration(text)
  return time
    ? [text.slice(0, time.start), text.slice(time.start, time.end), text.slice(time.end)]
    : [text, '', '']
}

export interface WeekDay {
  date: string
  name: string
  count: number
}

/** The seven days ending today, oldest first. */
export function lastWeek(today: string, days: DaySummary[]): WeekDay[] {
  const counts = new Map(days.map((day) => [day.date, day.activities.length]))
  return [6, 5, 4, 3, 2, 1, 0].map((ago) => {
    const day = new Date(`${today}T00:00:00Z`)
    day.setUTCDate(day.getUTCDate() - ago)
    const date = day.toISOString().slice(0, 10)
    const name = day.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' })
    return { date, name, count: counts.get(date) ?? 0 }
  })
}
