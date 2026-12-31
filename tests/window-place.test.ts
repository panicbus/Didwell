import { expect, test } from 'vitest'
import { fitWindow, placeUnder } from '../src/core/window-place.ts'

const screen = { x: 0, y: 25, width: 1512, height: 870 }

test('opens in the desktop layout, centered, when nothing is saved', () => {
  expect(fitWindow(null, screen)).toEqual({ x: 206, y: 80, width: 1100, height: 760 })
})
test('opens where it was left', () => {
  const left = { x: 40, y: 60, width: 876, height: 700 }
  expect(fitWindow(left, screen)).toEqual(left)
})
test('stays on the screen when that shrank or moved', () => {
  const left = { x: 2000, y: -300, width: 1800, height: 1000 }
  expect(fitWindow(left, screen)).toEqual(screen)
  const small = { x: 1400, y: 900, width: 500, height: 700 }
  expect(fitWindow(small, screen)).toEqual({ x: 1012, y: 195, width: 500, height: 700 })
})
test('the small field opens under the icon, whole even at the edge', () => {
  const size = { width: 380, height: 128 }
  const icon = { x: 700, y: 0, width: 38, height: 25 }
  expect(placeUnder(icon, size, screen)).toEqual({ x: 529, y: 29, ...size })
  expect(placeUnder({ ...icon, x: 1470 }, size, screen).x).toBe(1512 - 380)
})
