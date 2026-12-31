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

export type Category = (typeof CATEGORIES)[number]

export const isCategory = (value: unknown): value is Category =>
  (CATEGORIES as readonly unknown[]).includes(value)
