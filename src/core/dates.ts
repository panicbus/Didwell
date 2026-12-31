export const toMs = (iso: string): number => Date.parse(`${iso}T00:00:00Z`)
export const toIso = (ms: number): string => new Date(ms).toISOString().slice(0, 10)

function closest(candidates: number[], target: number): number {
  return candidates.reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a))
}

/** The real date closest to another day, whichever year that puts it in. */
export function dateNear(month: number, day: number, targetMs: number): number | null {
  const targetYear = new Date(targetMs).getUTCFullYear()
  const valid = [targetYear - 1, targetYear, targetYear + 1]
    .map((year) => Date.UTC(year, month - 1, day))
    .filter((ms) => new Date(ms).getUTCMonth() === month - 1)
  return valid.length > 0 ? closest(valid, targetMs) : null
}

export function localDay(instant: string | number, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(instant))
}
