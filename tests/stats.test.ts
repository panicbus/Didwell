import { expect, test } from 'vitest'
import type { Category } from '../src/core/categories.ts'
import type { DaySummary } from '../src/preload/api.ts'
import { biggest, listText, only, search, totals, weekdays } from '../src/renderer/src/stats.ts'

let id = 0
const day = (date: string, ...entries: [string, Category | null][]): DaySummary => ({
  date,
  activities: entries.map(([text, category]) => ({
    id: id++,
    text,
    minutes: null,
    category,
    unsure: false
  }))
})
const DAYS = [
  day('2026-12-14', ['Fixed a bug', 'Coding'], ['Client call', 'Consulting']),
  day(
    '2026-12-11',
    ['Wrote tests', 'Coding'],
    ['Stretching', 'Exercise'],
    ['Invoiced a client', null]
  ),
  day('2026-12-07', ['Called the client about a bug', 'Consulting']),
  day('2026-12-06')
]

test('counts each category, most first', () => {
  expect(totals(DAYS)).toEqual([
    { category: 'Coding', count: 2 },
    { category: 'Consulting', count: 2 },
    { category: 'Exercise', count: 1 },
    { category: null, count: 1 }
  ])
})
test('averages weekdays over the days something was logged', () => {
  // Monday first. The empty Sunday is left out, not counted as zero.
  expect(weekdays(DAYS)).toEqual([1.5, 0, 0, 0, 3, 0, 0])
  // With one category, the days logged without it still count.
  expect(weekdays(DAYS, 'Coding')).toEqual([0.5, 0, 0, 0, 1, 0, 0])
})
test('finds the biggest day', () => {
  expect(biggest(DAYS)).toEqual({ date: '2026-12-11', count: 3 })
  expect(biggest(only(DAYS, 'Consulting'))).toEqual({ date: '2026-12-14', count: 1 })
  expect(biggest([])).toBeNull()
})
test('finds entries with all the words, in any order and any case', () => {
  const texts = (words: string, category: Category | null = null): string[] =>
    search(DAYS, words, category).flatMap((d) => d.activities.map((a) => a.text))
  expect(texts('client')).toEqual([
    'Client call',
    'Invoiced a client',
    'Called the client about a bug'
  ])
  expect(texts('BUG client')).toEqual(['Called the client about a bug'])
  expect(texts('client', 'Consulting')).toEqual(['Client call', 'Called the client about a bug'])
  expect(texts('  ')).toHaveLength(6)
})
test('copies as plain text, with the year', () => {
  expect(listText(search(DAYS, 'bug', null))).toBe(
    'Monday, December 14, 2026\nFixed a bug\n\nMonday, December 7, 2026\nCalled the client about a bug\n'
  )
})
