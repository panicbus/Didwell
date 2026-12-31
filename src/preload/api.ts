import type { Category } from '../core/categories.ts'
import type { Setup } from '../core/dailies.ts'

export interface Activity {
  id: number
  text: string
  minutes: number | null
  /** Null until it is sorted. */
  category: Category | null
  /** The category is a guess that wants a look. */
  unsure: boolean
}

export interface DaySummary {
  /** Local calendar day, YYYY-MM-DD. */
  date: string
  activities: Activity[]
}

export interface Log {
  today: DaySummary
  /** Days before today, newest first. */
  earlier: DaySummary[]
  /** Null on a new install, until setup is done. */
  setup: Setup | null
}

/** One unsure entry to look at, or null when there are none. */
export interface Review {
  entry: (Omit<Activity, 'minutes'> & { date: string }) | null
  left: number
}

export interface Api {
  getLog: () => Promise<Log>
  saveSetup: (setup: Setup) => Promise<void>
  /** Logs to the current day, or to the past day the words end with. */
  add: (text: string) => Promise<Activity>
  edit: (id: number, text: string) => Promise<void>
  setCategory: (id: number, category: Category) => Promise<void>
  remove: (id: number) => Promise<void>
  restore: (id: number) => Promise<void>
  /**
   * Runs after the model sorted entries, with the ids of those that had no
   * category, and after the menu bar field logged one, with none.
   */
  onSorted: (listener: (ids: number[]) => void) => () => void
  nextToReview: (skipped: number[]) => Promise<Review>
  undoSorting: (ids: number[]) => Promise<void>
  /** Puts the menu bar field away. */
  hideQuick: () => Promise<void>
}
