import { formatDay, formatMonth, formatShortDay } from './format.ts'

/** Two days and everything between them. Dates are YYYY-MM-DD, so they compare as text. */
export interface Range {
  from: string
  to: string
}

const DAY = 86_400_000

export const addDays = (date: string, days: number): string =>
  new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10)

/** How many days later the second date is. */
export const daysTo = (from: string, to: string): number =>
  (Date.parse(to) - Date.parse(from)) / DAY

export const datesIn = ({ from, to }: Range): string[] =>
  Array.from({ length: daysTo(from, to) + 1 }, (_, i) => addDays(from, i))

export const isSame = (a: Range, b: Range): boolean => a.from === b.from && a.to === b.to

export const between = (a: string, b: string): Range =>
  a < b ? { from: a, to: b } : { from: b, to: a }

/** Moves a range by some days, keeping its length and staying inside the log. */
export function slide(range: Range, days: number, all: Range): Range {
  const by = Math.min(daysTo(range.to, all.to), Math.max(daysTo(range.from, all.from), days))
  return { from: addDays(range.from, by), to: addDays(range.to, by) }
}

const inside = ({ from, to }: Range, all: Range): Range => ({
  from: from < all.from ? all.from : from,
  to: to > all.to ? all.to : to
})

export const lastDays = (days: number, all: Range): Range =>
  inside({ from: addDays(all.to, 1 - days), to: all.to }, all)

/** The part of a day's month that the log covers. */
export function monthIn(date: string, all: Range): Range {
  const first = `${date.slice(0, 7)}-01`
  const next = `${addDays(first, 31).slice(0, 7)}-01`
  return inside({ from: first, to: addDays(next, -1) }, all)
}

/** Every month in the range, oldest first. */
export const monthsIn = (range: Range): Range[] =>
  datesIn(range)
    .filter((date, i) => i === 0 || date.endsWith('-01'))
    .map((date) => monthIn(date, range))

export function nameOf(range: Range, all: Range): string {
  if (isSame(range, all)) return 'All time'
  for (const days of [7, 30]) {
    if (isSame(range, lastDays(days, all))) return `Last ${days} days`
  }
  if (range.from === range.to) return formatDay(range.from)
  if (isSame(range, monthIn(range.from, all))) return formatMonth(range.from)
  return `${formatShortDay(range.from)} to ${formatShortDay(range.to)}`
}
