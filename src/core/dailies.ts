import type { Category } from './categories.ts'
import { findDuration } from './duration.ts'

const DAILY_CATEGORIES: Record<string, Category> = {
  'Morning routine': 'Exercise',
  Meditate: 'Self-care',
  Running: 'Exercise'
}
export const DAILIES = Object.keys(DAILY_CATEGORIES)

/** These had buttons of their own once, and may still be typed. */
const OTHER_WORDS: Record<string, Category> = {
  Stretching: 'Exercise',
  Situps: 'Exercise',
  Pushups: 'Exercise',
  Meditation: 'Self-care'
}

/** How many things make a good day. */
export const GOOD_DAY = 5

/** What was done, without how long it took: "Meditation 20m" → "meditation". */
export function sameThing(text: string): string {
  const time = findDuration(text)
  const words = time ? text.slice(0, time.start) + text.slice(time.end) : text
  return words.trim().toLowerCase()
}

/** "Meditate" and "meditation 20m" both count as the Meditate daily. */
export const matchesDaily = (text: string, daily: string): boolean =>
  sameThing(text).replace('meditation', 'meditate') === daily.toLowerCase()

export const dailyCategories = (): Map<string, Category> =>
  new Map(
    Object.entries({ ...DAILY_CATEGORIES, ...OTHER_WORDS }).map(([name, category]) => [
      sameThing(name),
      category
    ])
  )
