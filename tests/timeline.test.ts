import { expect, test } from 'vitest'
import { dayAt, partAt, scrollAt, ticks, yearAt } from '../src/renderer/src/timeline.ts'

const DAYS = [
  { date: '2027-01-02', top: 0 },
  { date: '2027-01-01', top: 400 },
  { date: '2026-12-31', top: 1000 },
  { date: '2026-12-20', top: 2000 },
  { date: '2026-11-30', top: 4000 }
]
const YEAR = yearAt(DAYS, 1000, 5000)

test('finds the day at the top of the list', () => {
  expect(dayAt(DAYS, 0).date).toBe('2027-01-02')
  expect(dayAt(DAYS, 1999).date).toBe('2026-12-31')
  expect(dayAt(DAYS, 2000).date).toBe('2026-12-20')
})
test('covers one year, and starts over when the list reaches another', () => {
  expect(yearAt(DAYS, 999, 5000)).toEqual({
    year: '2027',
    months: [DAYS[0]],
    to: 999,
    newer: undefined,
    older: DAYS[2]
  })
  expect(YEAR).toEqual({
    year: '2026',
    months: [DAYS[2], DAYS[4]],
    to: 5000,
    newer: DAYS[0],
    older: undefined
  })
})
test('gives each month the same room, however much it holds', () => {
  expect([0, 0.25, 0.5, 0.75, 1].map((part) => scrollAt(YEAR, part))).toEqual([
    1000, 2500, 4000, 4500, 5000
  ])
  expect([1000, 2500, 4000, 4500, 5000].map((top) => partAt(YEAR, top))).toEqual([
    0, 0.25, 0.5, 0.75, 1
  ])
})
test('puts the same dots between all months', () => {
  expect(ticks(YEAR, 200)).toEqual({
    names: [
      { date: '2026-12-31', y: 0, month: 'Dec' },
      { date: '2026-11-30', y: 100, month: 'Nov' }
    ],
    dots: [25, 50, 75, 125, 150, 175]
  })
  expect(ticks(YEAR, 80).dots).toEqual([20, 60])
})
