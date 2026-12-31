import type { Category } from '../../core/categories.ts'
import type { DaySummary } from '../../preload/api.ts'
import { formatDay } from './format.ts'

/** The days with only the entries of one category. Null keeps everything. */
export const only = (days: DaySummary[], category: Category | null): DaySummary[] =>
  category
    ? days.map(({ date, activities }) => ({
        date,
        activities: activities.filter((activity) => activity.category === category)
      }))
    : days

export const countAll = (days: DaySummary[]): number =>
  days.reduce((sum, day) => sum + day.activities.length, 0)

export interface Total {
  /** Null for entries that are not sorted yet. */
  category: Category | null
  count: number
}

/** How many of each category, most first. */
export function totals(days: DaySummary[]): Total[] {
  const counts = new Map<Category | null, number>()
  for (const { category } of days.flatMap((day) => day.activities)) {
    counts.set(category, (counts.get(category) ?? 0) + 1)
  }
  return [...counts]
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
}

/** Things done on an average Monday, Tuesday and so on. Days without a log are left out. */
export function weekdays(days: DaySummary[], category: Category | null = null): number[] {
  const logged = days.filter((day) => day.activities.length > 0)
  return [1, 2, 3, 4, 5, 6, 0].map((weekday) => {
    const same = logged.filter(({ date }) => new Date(date).getUTCDay() === weekday)
    return same.length ? countAll(only(same, category)) / same.length : 0
  })
}

export function biggest(days: DaySummary[]): { date: string; count: number } | null {
  return days
    .map(({ date, activities }) => ({ date, count: activities.length }))
    .reduce<{ date: string; count: number } | null>(
      (top, day) => (day.count > (top?.count ?? 0) ? day : top),
      null
    )
}

export const wordsOf = (typed: string): string[] => typed.toLowerCase().split(/\s+/).filter(Boolean)

/** The entries that hold every word, under their days. */
export function search(days: DaySummary[], typed: string, category: Category | null): DaySummary[] {
  const words = wordsOf(typed)
  return only(days, category)
    .map(({ date, activities }) => ({
      date,
      activities: activities.filter(({ text }) => {
        const lower = text.toLowerCase()
        return words.every((word) => lower.includes(word))
      })
    }))
    .filter((day) => day.activities.length > 0)
}

/** The list as plain text, to paste somewhere else. */
export const listText = (days: DaySummary[]): string =>
  days
    .map(({ date, activities }) =>
      [`${formatDay(date)}, ${date.slice(0, 4)}`, ...activities.map(({ text }) => text), ''].join(
        '\n'
      )
    )
    .join('\n')
