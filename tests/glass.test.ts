import { expect, test } from 'vitest'
import { paneColor, sillBeams } from '../src/renderer/src/glass.ts'
import { lastWeek, splitTime, summarize, wasGoodDay } from '../src/renderer/src/day.ts'

test('panes light in order and repeat after five', () => {
  expect(paneColor(0)).not.toBe(paneColor(1))
  expect(paneColor(5)).toBe(paneColor(0))
})
test('the summary counts what is done and never what is missing', () => {
  expect(summarize(0)).toBe('Nothing logged yet')
  expect(summarize(1)).toBe('1 thing done')
  expect(summarize(4)).toBe('4 things done')
  expect(summarize(5)).toBe('A good day. 5 things done.')
})
test('five things make a good day', () => {
  expect([4, 5, 6].map(wasGoodDay)).toEqual([false, true, true])
})
test('finds the typed time without changing the words', () => {
  expect(splitTime('Read 45m at lunch')).toEqual(['Read ', '45m', ' at lunch'])
  expect(splitTime('Read')).toEqual(['Read', '', ''])
})
test('the week ends today and includes days with nothing logged', () => {
  const week = lastWeek('2027-01-01', [
    {
      date: '2027-01-01',
      activities: [{ id: 1, text: 'Read', minutes: null, category: null, unsure: false }]
    },
    {
      date: '2026-12-26',
      activities: [{ id: 2, text: 'Ran', minutes: null, category: null, unsure: false }]
    }
  ])
  expect(week.map((day) => day.name)).toEqual(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'])
  expect(week.map((day) => day.count)).toEqual([1, 0, 0, 0, 0, 0, 1])
})
test('light spreads evenly in the narrow layout', () => {
  const beams = sillBeams({ left: 24, right: 376, y: 200 }, { width: 400, height: 860 })
  const left = Number(/L(-?[\d.]+) 860Z/.exec(beams[0]!)![1])
  const right = Number(/L(-?[\d.]+) 860L/.exec(beams[4]!)![1])
  expect(left + right).toBeCloseTo(400)
})
test('light falls from the sill to the bottom of the window', () => {
  const beams = sillBeams({ left: 20, right: 380, y: 200 }, { width: 400, height: 760 })
  expect(beams).toHaveLength(5)
  expect(beams[0]).toMatch(/^M20 200L92 200L/)
  expect(beams.every((beam) => beam.includes(' 760'))).toBe(true)
})
