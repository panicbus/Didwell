import { expect, test } from 'vitest'
import { readDay } from '../src/core/past-day.ts'

const TODAY = '2026-12-31'

test.each([
  ['Exercise 12/30/26', 'Exercise', '2026-12-30'],
  ['Exercise 12/30/2026', 'Exercise', '2026-12-30'],
  ['Exercise 12/30', 'Exercise', '2026-12-30'],
  ['Exercise 45m on 12/30 ', 'Exercise 45m', '2026-12-30'],
  ['Exercise yesterday', 'Exercise', '2026-12-30'],
  ['Exercise 12/31', 'Exercise', TODAY]
])('%s goes to that day', (typed, text, date) => {
  expect(readDay(typed, TODAY)).toEqual({ text, date })
})

test('a date with no year is the latest one', () => {
  expect(readDay('Exercise 12/30', '2027-01-02').date).toBe('2026-12-30')
})

test.each([
  'Exercise',
  'Booked the dentist for 1/15',
  'Booked flights for 3/2/27',
  'Read 12/30 pages',
  'Fixed 13/45',
  'Fixed 2/30/26',
  'Ran 112/30',
  'Finished part 9/10',
  '12/30',
  'yesterday',
  ''
])('"%s" is only words, for today', (typed) => {
  expect(readDay(typed, TODAY)).toEqual({ text: typed, date: TODAY })
})
