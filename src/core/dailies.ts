import type { Category, ListedCategory } from './categories.ts'
import { findDuration } from './duration.ts'

/** What was picked the first time the app ran. */
export interface Setup {
  categories: Category[]
  shortcuts: string[]
}

/** The one-click buttons that setup offers. */
export const SHORTCUTS: Record<string, ListedCategory> = {
  'Morning routine': 'Exercise',
  Meditate: 'Self-care',
  Running: 'Exercise',
  Walk: 'Exercise',
  Gym: 'Exercise',
  Journal: 'Self-care',
  Read: 'Reading',
  Code: 'Coding',
  'Answer email': 'Misc computer',
  'Apply for a job': 'Job search',
  'Client call': 'Consulting',
  'Client work': 'Freelance',
  'Write a post': 'Posting',
  Cook: 'Home',
  'Tidy up': 'Home',
  Laundry: 'Home',
  Groceries: 'Errands',
  Appointment: 'Appointment',
  'Call a friend': 'People',
  Volunteer: 'Volunteer',
  'Kids time': 'Kids'
}

/** What logs from before setup have. */
export const FIRST_SHORTCUTS = ['Morning routine', 'Meditate', 'Running']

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

const asButton = (text: string): string => sameThing(text).replace('meditation', 'meditate')

/** "Meditate" and "meditation 20m" both count as the Meditate daily. */
export const matchesDaily = (text: string, daily: string): boolean =>
  asButton(text) === asButton(daily)

export const dailyCategories = ({ categories, shortcuts }: Setup): Map<string, Category> =>
  new Map(
    [
      ...Object.entries(SHORTCUTS).filter(([name]) => shortcuts.includes(name)),
      ...Object.entries(OTHER_WORDS)
    ]
      .filter(([, category]) => categories.includes(category))
      .map(([name, category]) => [sameThing(name), category])
  )
