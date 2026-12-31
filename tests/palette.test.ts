import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { paleColor } from '../src/renderer/src/glass.ts'

const css = readFileSync('src/renderer/src/tokens.css', 'utf8')
const color = Object.fromEntries(
  [...css.matchAll(/--([\w-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]!])
)

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(color[a]!), luminance(color[b]!)].sort((x, y) => y - x)
  return (hi! + 0.05) / (lo! + 0.05)
}

const surfaces = ['bg', 'card', 'tile']
for (const surface of surfaces) {
  for (const text of ['text', 'text-soft', 'label', 'accent-text', 'danger']) {
    test(`${text} is readable on ${surface}`, () => {
      expect(contrast(text, surface)).toBeGreaterThanOrEqual(4.5)
    })
  }
  for (const line of ['focus', 'border-strong']) {
    test(`${line} is visible on ${surface}`, () => {
      expect(contrast(line, surface)).toBeGreaterThanOrEqual(3)
    })
  }
}
for (const glass of ['glass-clear', 'glass-amber']) {
  test(`a daily is readable on ${glass}`, () => {
    expect(contrast('text', glass)).toBeGreaterThanOrEqual(4.5)
  })
}
test('text is readable in the brightest light', () => {
  const strength = Number(/--beam-bright: ([\d.]+)/.exec(css)![1])
  const mix = (glass: string): string =>
    [1, 3, 5].reduce((hex, i) => {
      const [light, page] = [glass, color['bg']!].map((c) => parseInt(c.slice(i, i + 2), 16))
      const value = Math.round(light! * strength + page! * (1 - strength))
      return hex + value.toString(16).padStart(2, '0')
    }, '#')
  for (const k of [0, 1, 2, 3, 4]) {
    color['beam'] = mix(paleColor(k))
    for (const text of ['text', 'text-soft', 'accent-text']) {
      expect(contrast(text, 'beam'), `${text} on beam ${k}`).toBeGreaterThanOrEqual(4.5)
    }
  }
})
test('ink is readable on amber', () => {
  expect(contrast('on-accent', 'accent')).toBeGreaterThanOrEqual(4.5)
})
