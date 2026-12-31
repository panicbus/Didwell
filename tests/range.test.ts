import { expect, test } from 'vitest'
import {
  between,
  datesIn,
  lastDays,
  monthIn,
  monthsIn,
  nameOf,
  slide,
  type Range
} from '../src/renderer/src/range.ts'

const ALL: Range = { from: '2026-11-16', to: '2027-01-02' }

test('lists every day, across months and years', () => {
  expect(datesIn({ from: '2026-12-30', to: '2027-01-02' })).toEqual([
    '2026-12-30',
    '2026-12-31',
    '2027-01-01',
    '2027-01-02'
  ])
})
test('takes two days in either order', () => {
  expect(between('2026-12-05', '2026-12-01')).toEqual({ from: '2026-12-01', to: '2026-12-05' })
})
test('slides without changing length, and stops at the ends', () => {
  const week = { from: '2026-12-01', to: '2026-12-07' }
  expect(slide(week, 3, ALL)).toEqual({ from: '2026-12-04', to: '2026-12-10' })
  expect(slide(week, 900, ALL)).toEqual({ from: '2026-12-27', to: '2027-01-02' })
  expect(slide(week, -900, ALL)).toEqual({ from: '2026-11-16', to: '2026-11-22' })
})
test('shortcuts stay inside the log', () => {
  expect(lastDays(7, ALL)).toEqual({ from: '2026-12-27', to: '2027-01-02' })
  expect(lastDays(90, ALL)).toEqual(ALL)
  expect(monthIn('2026-11-20', ALL)).toEqual({ from: '2026-11-16', to: '2026-11-30' })
  expect(monthIn('2027-01-01', ALL)).toEqual({ from: '2027-01-01', to: '2027-01-02' })
  expect(monthsIn(ALL).map(({ from }) => from)).toEqual(['2026-11-16', '2026-12-01', '2027-01-01'])
})
test('names a range the way a person would', () => {
  expect(nameOf(ALL, ALL)).toBe('All time')
  expect(nameOf(lastDays(30, ALL), ALL)).toBe('Last 30 days')
  expect(nameOf(monthIn('2026-12-01', ALL), ALL)).toBe('December 2026')
  expect(nameOf({ from: '2026-12-03', to: '2026-12-09' }, ALL)).toBe('Dec 3 to Dec 9')
  expect(nameOf({ from: '2026-12-03', to: '2026-12-03' }, ALL)).toBe('Thursday, December 3')
})
