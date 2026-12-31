const HOURS = String.raw`(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)`
const MINUTES = String.raw`(\d+)\s*(?:minutes?|mins?|m)`
// "h" and "m" must end the word, so "6 miles" and "5 messages" are not times.
const PATTERN = new RegExp(String.raw`\b(?:${HOURS}(?:\s*${MINUTES})?|${MINUTES})(?![a-z])`, 'i')

export interface FoundDuration {
  start: number
  end: number
  minutes: number
}

/** Finds the first time in the text ("45m", "1h15m", "3 hours"). */
export function findDuration(text: string): FoundDuration | null {
  const match = PATTERN.exec(text)
  if (!match) return null
  const minutes = Math.round(Number(match[1] ?? 0) * 60) + Number(match[2] ?? match[3] ?? 0)
  return minutes > 0 ? { start: match.index, end: match.index + match[0].length, minutes } : null
}

export function parseDuration(text: string): number | null {
  return findDuration(text)?.minutes ?? null
}
