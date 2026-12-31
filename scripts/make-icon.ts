// Draws the app and menu bar icons from the app's own window. Usage: node scripts/make-icon.ts
import { writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'
import { GOOD_DAY } from '../src/core/dailies.ts'
import {
  FULL_PANES,
  HUB,
  INNER_PANES,
  OUTER_PANES,
  paleColor,
  paneColor,
  sillBeams,
  WEDGES
} from '../src/renderer/src/glass.ts'

// Mac icons leave a clear margin: 824 of the 1024 pixels hold the art.
const beams = sillBeams({ left: 185, right: 839, y: 512 }, { width: 1024, height: 924 })
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024">
  <clipPath id="tile"><rect x="100" y="100" width="824" height="824" rx="185"/></clipPath>
  <g clip-path="url(#tile)">
    <rect width="1024" height="1024" fill="#faf7f2"/>
    ${beams.map((beam, k) => `<path d="${beam}" fill="${paleColor(k)}" opacity=".75"/>`).join('')}
    <g transform="translate(132 140) scale(1.9)" stroke="#d18a12" stroke-width="7" stroke-linejoin="round">
      ${WEDGES.map(
        (k) =>
          `<path d="${OUTER_PANES[k]}" fill="${paneColor(k)}"/>` +
          `<path d="${INNER_PANES[k]}" fill="${paleColor(k)}"/>`
      ).join('')}
      <path d="${HUB}" fill="#ffb12b"/>
      <path d="M18 196H382" stroke-width="12" stroke-linecap="round"/>
    </g>
  </g>
</svg>`

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1024, height: 1024 } })
await page.setContent(`<style>body{margin:0}svg{display:block}</style>${svg}`)
writeFileSync('build/icon.png', await page.screenshot({ omitBackground: true }))

// The menu bar ones are plain shapes that macOS colors to match the bar, so the
// lead between the panes is cut out and unlit panes are fainter. There is one for
// each number of things done. Kept narrow: a full menu bar hides wide ones.
const tray = (lit: number): string => {
  const panes = [...FULL_PANES, HUB].map((d, k) => {
    const on = d === HUB ? lit === GOOD_DAY : k < lit
    return `<path d="${d}" fill="${on ? '#fff' : '#666'}"/>`
  })
  return `<svg xmlns="http://www.w3.org/2000/svg" width="18" height="16" viewBox="24 -41 352 313">
  <mask id="lead"><g stroke="#000" stroke-width="22">${panes.join('')}</g></mask>
  <rect x="24" y="-41" width="352" height="313" mask="url(#lead)"/>
  <path d="M34 206H366" stroke="#000" stroke-width="20" stroke-linecap="round"/>
</svg>`
}
for (const [scale, suffix] of [
  [1, ''],
  [2, '@2x']
] as const) {
  const small = await browser.newPage({
    viewport: { width: 18, height: 16 },
    deviceScaleFactor: scale
  })
  for (let lit = 0; lit <= GOOD_DAY; lit++) {
    await small.setContent(`<style>body{margin:0}svg{display:block}</style>${tray(lit)}`)
    writeFileSync(
      `resources/tray${lit}Template${suffix}.png`,
      await small.screenshot({ omitBackground: true })
    )
  }
}
await browser.close()
