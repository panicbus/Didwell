import { dateNear, toIso, toMs } from './dates.ts'

const DAY_MS = 86_400_000
/** An older date needs its year, so "finished part 3/4" stays as words. */
const RECENT_DAYS = 60
const ENDING =
  /^(.*?\S)\s+(?:(?:on\s+)?(\d{1,2})\/(\d{1,2})(?:\/(?:20)?(\d{2}))?|(yesterday))\s*$/is

/**
 * An entry that ends with a past date belongs to that day: "Exercise 12/30/26",
 * "Exercise 12/30" or "Exercise yesterday". A date still to come is only words.
 */
export function readDay(typed: string, today: string): { text: string; date: string } {
  const asTyped = { text: typed, date: today }
  const match = ENDING.exec(typed)
  if (!match) return asTyped
  const [, text, month, day, year, yesterday] = match
  const near = year ? toMs(`20${year}-${month!.padStart(2, '0')}-01`) : toMs(today)
  const ms = yesterday ? near - DAY_MS : dateNear(Number(month), Number(day), near)
  if (ms === null || !(ms <= toMs(today))) return asTyped
  if (!year && ms < toMs(today) - RECENT_DAYS * DAY_MS) return asTyped
  const date = toIso(ms)
  if (year && date.slice(2, 4) !== year) return asTyped
  return { text: text!, date }
}
