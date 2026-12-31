export const CATEGORIES = [
  'Exercise',
  'Self-care',
  'Reading',
  'Coding',
  'Misc computer',
  'Job search',
  'Consulting',
  'Freelance',
  'Posting',
  'Home',
  'Errands',
  'Appointment',
  'People',
  'Volunteer',
  'Kids'
] as const

export type ListedCategory = (typeof CATEGORIES)[number]

/** One of the above, or a name typed at setup. */
export type Category = string

export const isListed = (category: Category): category is ListedCategory =>
  (CATEGORIES as readonly Category[]).includes(category)
