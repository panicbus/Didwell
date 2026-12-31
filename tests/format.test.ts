import { expect, test } from 'vitest'
import { formatDay, formatWeekday } from '../src/renderer/src/format.ts'

test('formats a day without shifting it by time zone', () => {
  expect(formatDay('2026-12-30')).toBe('Wednesday, December 30')
  expect(formatWeekday('2026-12-30')).toBe('Wednesday')
})
