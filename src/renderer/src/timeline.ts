import { formatShortDay } from './format.ts'

/** A day in the list, and how far down it starts. */
export interface Mark {
  date: string
  top: number
}
export interface Year {
  year: string
  /** The newest day of each month. */
  months: Mark[]
  /** Where the year ends in the list. */
  to: number
  /** Where the years next to it start, if there are any. */
  newer: Mark | undefined
  older: Mark | undefined
}

const yearOf = ({ date }: Mark): string => date.slice(0, 4)
const monthOf = ({ date }: Mark): string => date.slice(0, 7)

/** The first day listed for each month. */
export const monthStarts = (days: Mark[]): Mark[] =>
  days.filter((day, i) => i === 0 || monthOf(day) !== monthOf(days[i - 1]!))

/** The day at the top of the list. Days run from newest to oldest. */
export const dayAt = (days: Mark[], scrolled: number): Mark =>
  days.findLast(({ top }) => top <= scrolled) ?? days[0]!

/** The stretch of the list that holds the year being looked at. */
export function yearAt(all: Mark[], scrolled: number, end: number): Year {
  const year = yearOf(dayAt(all, scrolled))
  const newer = all.findLast((day) => yearOf(day) > year)
  const older = all.find((day) => yearOf(day) < year)
  return {
    year,
    months: monthStarts(all.filter((day) => yearOf(day) === year)),
    to: older ? older.top - 1 : end,
    newer: newer && all.find((day) => yearOf(day) === yearOf(newer)),
    older
  }
}

// Every month gets the same room on the slider, so the two below convert
// between places on the slider, from 0 to 1, and places in the list.

const stretch = ({ months, to }: Year, i: number): [from: number, to: number] => [
  months[i]!.top,
  months[i + 1]?.top ?? to
]

export function scrollAt(year: Year, part: number): number {
  const count = year.months.length
  const i = Math.min(count - 1, Math.floor(part * count))
  const [from, to] = stretch(year, i)
  return Math.round(from + (part * count - i) * (to - from))
}

export function partAt(year: Year, scrolled: number): number {
  const i = Math.max(
    0,
    year.months.findLastIndex(({ top }) => top <= scrolled)
  )
  const [from, to] = stretch(year, i)
  const within = to > from ? Math.min(1, (scrolled - from) / (to - from)) : 0
  return (i + within) / year.months.length
}

const DOT_ROOM = 20
const MOST_DOTS = 3

/** Month names down the slider, with evenly spaced dots between them. */
export function ticks(
  { months }: Year,
  height: number
): { names: { date: string; y: number; month: string }[]; dots: number[] } {
  const room = height / months.length
  const count = Math.max(0, Math.min(MOST_DOTS, Math.floor(room / DOT_ROOM) - 1))
  return {
    names: months.map(({ date }, i) => ({
      date,
      y: i * room,
      month: formatShortDay(date).slice(0, 3)
    })),
    dots: months.flatMap((_, i) =>
      Array.from({ length: count }, (_, k) => (i + (k + 1) / (count + 1)) * room)
    )
  }
}
