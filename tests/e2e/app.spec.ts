import { mkdtempSync } from 'node:fs'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  _electron,
  expect,
  test,
  type ElectronApplication,
  type Locator,
  type Page
} from '@playwright/test'
import { CATEGORIES } from '../../src/core/categories.ts'
import { FIRST_SHORTCUTS } from '../../src/core/dailies.ts'
import { openDb, saveActivities, saveSetup } from '../../src/core/db.ts'
import { wordVectors } from '../word-vectors.ts'

let app: ElectronApplication
let page: Page
let path: string
const NO_OLLAMA = 'http://127.0.0.1:9'
let ollama = NO_OLLAMA

async function launch(): Promise<void> {
  app = await _electron.launch({
    args: ['.', ...(process.platform === 'linux' ? ['--no-sandbox', '--disable-gpu'] : [])],
    env: { ...(process.env as Record<string, string>), DIDWELL_DB: path, DIDWELL_OLLAMA: ollama }
  })
  page = await app.firstWindow()
  // The real mouse would otherwise cut in on the simulated one.
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0]!.setIgnoreMouseEvents(true)
  )
}

const today = (): Locator => page.getByRole('region', { name: 'Today' }).getByRole('listitem')
const words = (): Locator => today().locator('[role=button]')
const daily = (name: string): Locator =>
  page.getByRole('group', { name: 'Dailies' }).getByRole('button', { name })
const beams = (): Locator => page.locator('main > svg path')

async function log(text: string): Promise<void> {
  await page.getByRole('textbox', { name: 'What did you do?' }).fill(text)
  await page.keyboard.press('Enter')
  await expect(page.getByRole('textbox', { name: 'What did you do?' })).toHaveValue('')
}

async function resize(width: number, height: number): Promise<void> {
  await app.evaluate(
    ({ BrowserWindow }, [w, h]) => BrowserWindow.getAllWindows()[0]!.setContentSize(w, h),
    [width, height] as const
  )
  await expect.poll(() => page.evaluate(() => innerWidth)).toBe(width)
  const pokingOut = await page.evaluate(() =>
    [...document.querySelectorAll('main, main div, main button')]
      .filter((el) => el.scrollWidth > el.clientWidth + 1)
      // The grips on the date strip hang over its ends on purpose.
      .filter((el) => !el.closest('[aria-label=Dates]'))
      // At phone width the categories are one row to swipe through.
      .filter((el) => el.getAttribute('aria-label') !== 'Category')
      .map((el) => el.className || el.textContent)
  )
  expect(pokingOut).toEqual([])
}

test.beforeEach(async () => {
  path = join(mkdtempSync(join(tmpdir(), 'didwell-')), 'test.db')
  const db = openDb(path)
  saveSetup(db, { categories: [...CATEGORIES], shortcuts: FIRST_SHORTCUTS })
  const row = {
    sourceList: 'list-1',
    position: 0,
    notes: null,
    minutes: null,
    review: null,
    excluded: null
  }
  saveActivities(db, [
    { ...row, sourceId: 'a', date: '2026-07-20', text: 'Planted herbs' },
    { ...row, sourceId: 'b', date: '2026-07-19', text: 'Repotted the fern' }
  ])
  db.close()
  await launch()
})
test.afterEach(() => app.close())

test('logs a day, celebrates at five and keeps it', async () => {
  const status = page.getByRole('status').first()
  await expect(status).toHaveText('Nothing logged yet')
  await expect(beams()).toHaveCount(0)
  await daily('Meditate').click()
  await expect(daily('Meditate')).toHaveAttribute('aria-pressed', 'true')
  await expect(beams()).toHaveCount(1)
  await log('Wrote importer tests 1h15m')
  await log('Called the dentist')
  await expect(status).toHaveText('3 things done')
  await expect(beams()).toHaveCount(3)
  await page.waitForTimeout(1000)
  await resize(390, 860)
  await page.screenshot({ path: 'test-results/portrait.png' })
  await resize(1100, 700)
  await page.screenshot({ path: 'test-results/landscape.png' })

  await daily('Morning routine').click()
  await expect(today()).toHaveCount(4)
  await expect(page.locator('canvas')).toHaveCount(0)
  await log('Walked to the library 45m')
  await expect(status).toHaveText('A good day. 5 things done.')
  await expect(page.locator('canvas')).toBeAttached()
  await page.waitForTimeout(1100)
  await page.screenshot({ path: 'test-results/landscape-good.png' })
  await expect(page.getByText('Planted herbs')).toBeAttached()

  await app.close()
  await launch()
  await expect(today()).toHaveCount(5)
  await expect(page.locator('canvas')).toHaveCount(0)
  await resize(400, 860)
  await page.getByRole('button', { name: 'Remove Walked' }).click()
  await page.getByRole('button', { name: 'Undo' }).click()
  await page.waitForTimeout(1000)
  await page.screenshot({ path: 'test-results/portrait-good.png' })
})

test('at phone width, the tools and tabs stay at the bottom', async () => {
  await app.close()
  fill()
  await launch()
  await resize(390, 844)
  // A phone's scrollbars take no room.
  await page.addStyleTag({ content: '* { scrollbar-width: none !important }' })
  const tabs = page.getByRole('navigation', { name: 'Screens' }).last()
  const y = async (part: Locator): Promise<number> => (await part.boundingBox())!.y
  const scroll = (): Promise<void> => page.mouse.wheel(0, 900)
  const box = page.getByRole('textbox', { name: 'What did you do?' })

  for (const name of ['Morning routine', 'Meditate']) await daily(name).click()
  await box.pressSequentially('Read a chapter 30m')
  // Typing in the dock leaves the page where it was.
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 })
  await page.keyboard.press('Enter')
  await page.waitForTimeout(1000)
  await page.screenshot({ path: 'test-results/phone-today.png' })
  await page.mouse.move(195, 300)
  for (const move of [async () => {}, scroll]) {
    await move()
    await page.waitForTimeout(200)
    expect(await y(daily('Running'))).toBeGreaterThan(600)
    expect(await y(box)).toBeGreaterThan(await y(daily('Running')))
    expect(await y(tabs)).toBeGreaterThan(await y(box))
    await expect(tabs).toBeInViewport({ ratio: 1 })
  }
  await page.screenshot({ path: 'test-results/phone-earlier.png' })

  await tabs.getByRole('button', { name: 'Look back' }).click()
  const dates = page.getByRole('group', { name: 'Dates' })
  await scroll()
  await page.waitForTimeout(200)
  await page.screenshot({ path: 'test-results/phone-look-back.png' })
  expect(await y(dates)).toBeGreaterThan(600)
  expect(await y(page.getByRole('button', { name: '30 days' }))).toBeGreaterThan(await y(dates))
  await expect(tabs).toBeInViewport({ ratio: 1 })

  await tabs.getByRole('button', { name: 'Find' }).click()
  const search = page.getByRole('searchbox')
  await scroll()
  await page.waitForTimeout(200)
  await page.screenshot({ path: 'test-results/phone-find.png' })
  expect(await y(search)).toBeGreaterThan(600)
  await search.fill('no such thing')
  await expect(page.getByText('Nothing matches')).toBeVisible()
  expect(await y(search)).toBeGreaterThan(600)
  await tabs.getByRole('button', { name: 'Today' }).click()
  await page.getByRole('button', { name: 'Back to top' }).last().click()
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport({ ratio: 1 })
  await page.waitForTimeout(500)

  // The smallest phone still in use, then the height a keyboard leaves.
  await app.evaluate(({ BrowserWindow }) =>
    BrowserWindow.getAllWindows()[0]!.setMinimumSize(300, 300)
  )
  await resize(375, 667)
  await page.screenshot({ path: 'test-results/phone-small.png' })
  await resize(390, 508)
  await page.getByRole('heading', { level: 1 }).click()
  await expect(tabs).toBeVisible()
  await box.focus()
  await expect(tabs).toBeHidden()
  await expect(box).toBeInViewport({ ratio: 1 })
  await page.screenshot({ path: 'test-results/phone-typing.png' })
})

test('long entries wrap, so all the words stay in view', async () => {
  const input = page.getByRole('textbox', { name: 'What did you do?' })
  const short = (await input.boundingBox())!.height
  const long = 'Sorted the seed packets by month and wrote labels for every tray'
  await input.fill(long)
  await expect.poll(async () => (await input.boundingBox())!.height).toBeGreaterThan(short)
  await page.keyboard.press('Enter')
  await expect(words()).toHaveText([long])
})

test('everything fits on the longest day name, and dailies have the same space on both sides at every width', async () => {
  await page.getByRole('heading', { level: 1 }).evaluate((h) => (h.textContent = 'Wednesday'))
  for (const width of [390, 400, 800, 1100]) {
    await resize(width, 800)
    const gaps = await page
      .getByRole('group', { name: 'Dailies' })
      .getByRole('button')
      .evaluateAll((buttons) =>
        buttons.map((button) => {
          const box = button.getBoundingClientRect()
          const content = document.createRange()
          content.selectNodeContents(button)
          const inner = content.getBoundingClientRect()
          return [Math.round(inner.left - box.left), Math.round(box.right - inner.right)]
        })
      )
    for (const [left, right] of gaps) {
      expect(left).toBeGreaterThanOrEqual(12)
      expect(Math.abs(left! - right!)).toBeLessThanOrEqual(1)
    }
  }
})

test('each earlier day is its own labeled box', async () => {
  const day = page.getByRole('region', { name: 'Monday, July 20' })
  await expect(day.getByRole('listitem')).toContainText(['Planted herbs'])
})

test('click an entry to edit it, click out to save', async () => {
  await log('Red a book')
  await page.getByText('Red a book', { exact: true }).click({ position: { x: 24, y: 24 } })
  await page.keyboard.press(process.platform === 'darwin' ? 'Meta+ArrowRight' : 'End')
  await page.keyboard.type(' 45m')
  // Leaving by way of a button saves the entry and still presses the button.
  await daily('Running').click()
  await expect(words()).toHaveText(['Red a book 45m', 'Running'])
  await expect(page.locator('strong')).toHaveText('45m')

  await words().first().click()
  // The focus ring sits evenly around the words, clear of the line above and the category.
  const ring = await page.getByRole('textbox', { name: 'Edit entry' }).evaluate((box) => {
    const { outlineOffset, outlineWidth, paddingTop, paddingBottom } = getComputedStyle(box)
    const reach = parseFloat(outlineOffset) + parseFloat(outlineWidth)
    const { top, bottom } = box.getBoundingClientRect()
    return {
      uneven: parseFloat(paddingTop) - parseFloat(paddingBottom),
      above: top - reach - box.closest('li')!.getBoundingClientRect().top,
      below: box.nextElementSibling!.getBoundingClientRect().top + 4 - bottom - reach
    }
  })
  expect(ring.uneven).toBe(0)
  expect(ring.above).toBeGreaterThanOrEqual(4)
  expect(ring.below).toBeGreaterThanOrEqual(2)
  await page.screenshot({ path: 'test-results/editing.png' })
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type('Not this')
  await page.keyboard.press('Escape')
  await expect(words().first()).toHaveText('Red a book 45m')
})

test('an entry can change category, and keeps it', async () => {
  await daily('Running').click()
  await expect(page.getByRole('button', { name: 'Category: Exercise' })).toBeVisible()
  await page.getByRole('button', { name: 'Category: Exercise' }).click()
  await page
    .getByRole('group', { name: 'Categories' })
    .getByRole('button', { name: 'Kids' })
    .click()
  await expect(page.getByRole('group', { name: 'Categories' })).toHaveCount(0)
  await app.close()
  await launch()
  await expect(page.getByRole('button', { name: 'Category: Kids' })).toBeVisible()
  // The height that a 13-inch screen leaves for the window.
  await resize(400, 738)
  await page.getByRole('button', { name: 'Category: Unsorted' }).first().click()
  const picker = page.getByRole('group', { name: 'Categories' }).getByRole('button')
  await expect(picker.first()).toBeInViewport({ ratio: 1 })
  await expect(picker.last()).toBeInViewport({ ratio: 1 })
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/picker.png' })
})

/** Restarts the app next to a stand-in for Ollama. */
async function withModel(run: () => Promise<void>): Promise<void> {
  const server = createServer(async (request, response) => {
    let body = ''
    for await (const chunk of request) body += chunk
    const { input } = JSON.parse(body) as { input: string[] }
    response.end(JSON.stringify({ embeddings: wordVectors(input) }))
  }).listen(0, '127.0.0.1')
  await expect.poll(() => server.listening).toBe(true)
  await app.close()
  ollama = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  try {
    await launch()
    await run()
  } finally {
    ollama = NO_OLLAMA
    server.close()
  }
}

test('sorts the log with the local model, and can take it back', () =>
  withModel(async () => {
    await expect(page.getByText('Sorted 2 entries')).toBeVisible()
    await log('Cleaned the kitchen')
    await expect(today().getByRole('button', { name: 'Category: Home' })).toBeVisible()
    await page.getByRole('button', { name: 'Undo' }).click()
    await expect(page.getByRole('button', { name: 'Category: Unsorted' })).toHaveCount(2)
  }))

test('reviews unsure entries one at a time', () =>
  withModel(async () => {
    for (const text of ['Zorbing blip', 'Zorbing blip 20m', 'Qwerty']) await log(text)
    await expect(today().getByRole('button', { name: /unsure/ })).toHaveCount(3)
    await page.getByRole('button', { name: 'Review unsure' }).click()
    const review = page.getByRole('dialog')
    const title = review.getByRole('heading', { level: 1 })
    const skip = review.getByRole('button', { name: 'Skip' })
    await expect(title).toHaveText(/Zorbing blip/)
    for (const [name, width, height] of [
      ['wide', 1100, 738],
      ['narrow', 400, 738]
    ] as const) {
      await resize(width, height)
      await expect(skip).toBeInViewport({ ratio: 1 })
      await page.waitForTimeout(300)
      await page.screenshot({ path: `test-results/review-${name}.png` })
    }

    // One pick settles both, and says so.
    await review.getByRole('button', { name: 'Exercise', exact: true }).click()
    await expect(review.getByRole('status')).toHaveText('That settled 1 more.')
    await expect(title).not.toHaveText(/Zorbing/)
    await review.getByRole('button', { name: 'Go back' }).click()
    await expect(review.getByRole('button', { name: 'Keep Exercise' })).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(title).not.toHaveText(/Zorbing/)

    while (await skip.isVisible()) {
      const words = await title.textContent()
      await skip.click()
      await expect(title).not.toHaveText(words!)
    }
    await expect(title).toHaveText('Only skipped ones are left')
    await review.getByRole('button', { name: 'Close' }).click()
    await expect(
      today().getByRole('button', { name: 'Category: Exercise', exact: true })
    ).toHaveCount(2)
  }))

test('opens in the desktop layout, then where it was left', async () => {
  const width = (): Promise<number> =>
    app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0]!.getBounds().width)
  expect(await width()).toBeGreaterThanOrEqual(800)
  await resize(900, 700)
  const left = await width()
  await page.waitForTimeout(500)
  await app.close()
  await launch()
  expect(await width()).toBe(left)
})

test('a removed entry can be brought back', async () => {
  await log('Meditation 20m')
  await daily('Meditate').click()
  await expect(today()).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(words()).toHaveText(['Meditation 20m'])
})

test('ending with a past date logs to that day', async () => {
  const input = page.getByRole('textbox', { name: 'What did you do?' })
  const ago = new Date(Date.now() - 3 * 86_400_000)
  const day = ago.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const heading = ago.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric'
  })
  await input.fill('Exercise')
  await expect(page.getByRole('button', { name: 'Log it' })).toBeVisible()
  await input.fill(`Exercise ${ago.toLocaleDateString('en-US')}`)
  await page.getByRole('button', { name: `Log to ${day}` }).hover()
  await page.screenshot({ path: 'test-results/past-day.png' })
  await input.press('Enter')
  await expect(page.getByText(`Logged to ${heading}`)).toBeVisible()
  await expect(page.getByRole('heading', { name: heading })).toBeVisible()
  await expect(page.getByText('Exercise', { exact: true }).first()).toBeVisible()
  await expect(today()).toHaveCount(0)
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/past-day-logged.png' })
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.getByRole('heading', { name: heading })).toHaveCount(0)
})

test('logs from a small field under the menu bar icon', async () => {
  const click = (): Promise<void> =>
    app.evaluate(() => {
      const { tray } = globalThis as unknown as { tray: import('electron').Tray }
      tray.emit('click', {}, { x: 600, y: 0, width: 38, height: 24 })
    })
  const [quick] = await Promise.all([app.waitForEvent('window'), click()])
  const input = quick.getByRole('textbox', { name: 'What did you do?' })
  await expect(input).toBeFocused()
  const lit = quick.locator('svg path:not([fill="var(--glass-off)"])')
  await expect(quick.locator('svg path')).toHaveCount(6)
  await expect(lit).toHaveCount(0)
  await quick.keyboard.type('Watered the ferns 20m')
  await quick.screenshot({ path: 'test-results/quick.png' })
  await quick.getByRole('button', { name: 'Log it' }).click()
  await expect(quick.getByRole('status')).toHaveText('Logged')
  await expect(lit).toHaveCount(1)
  await expect(input).toHaveValue('')
  await expect(words()).toHaveText(['Watered the ferns 20m'])

  await input.fill('Exercise yesterday')
  await expect(quick.getByRole('button', { name: /^Log to / })).toBeVisible()
  await input.press('Enter')
  await expect(quick.getByRole('status')).toHaveText(/^Logged to /)
  await expect(lit).toHaveCount(1)
  await quick.screenshot({ path: 'test-results/quick-logged.png' })

  const shown = (): Promise<boolean> =>
    app.evaluate(({ BrowserWindow }) =>
      BrowserWindow.getAllWindows()
        .find((w) => w.webContents.getURL().endsWith('#quick'))!
        .isVisible()
    )
  await input.fill('Half typed')
  await quick.keyboard.press('Escape')
  await expect.poll(shown).toBe(false)
  await quick.waitForTimeout(350)
  await click()
  await expect.poll(shown).toBe(true)
  await expect(input).toHaveValue('Half typed')
})

test('the menu bar icon lights up as things are logged', async () => {
  await app.evaluate(() => {
    const seen = globalThis as unknown as { tray: import('electron').Tray; icons: string[] }
    seen.icons = []
    seen.tray.setImage = (icon) => void seen.icons.push(String(icon).split(/[/\\]/).pop()!)
  })
  await log('Watered the ferns')
  await log('Swept the porch yesterday')
  await daily('Running').click()
  await daily('Running').click()
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(words()).toHaveCount(2)
  const icons = await app.evaluate(() => (globalThis as unknown as { icons: string[] }).icons)
  expect(icons.map((name) => name.replace('Template.png', ''))).toEqual([
    'tray1',
    'tray2',
    'tray1',
    'tray2'
  ])
})

test('a failed save keeps the words and says so', async () => {
  await app.evaluate(({ ipcMain }) => {
    ipcMain.removeHandler('log:add')
    ipcMain.handle('log:add', () => Promise.reject(new Error('disk full')))
  })
  await page.getByRole('textbox', { name: 'What did you do?' }).fill('Read a chapter')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('alert')).toContainText('That was not saved')
  await expect(page.getByRole('textbox', { name: 'What did you do?' })).toHaveValue(
    'Read a chapter'
  )
})

test('the slider moves through a year, and starts over at the next', async () => {
  const db = openDb(path)
  const row = { sourceList: 'list-1', notes: null, minutes: null, review: null, excluded: null }
  const months = ['2026-06', '2026-05', '2026-04', '2026-03', '2026-02', '2026-01', '2025-12']
  saveActivities(
    db,
    [...months, '2025-11'].flatMap((month) =>
      Array.from({ length: 48 }, (_, i) => ({
        ...row,
        sourceId: `${month}-${i}`,
        position: i % 2,
        date: `${month}-${String(1 + Math.floor(i / 2)).padStart(2, '0')}`,
        text: `Watered plant ${i}`
      }))
    )
  )
  db.close()
  await app.close()
  await launch()
  await resize(1100, 760)
  const slider = page.getByRole('slider', { name: 'Date' })
  const shows = (day: RegExp): Promise<void> =>
    expect(slider).toHaveAttribute('aria-valuetext', day)
  const box = (await slider.boundingBox())!

  // Pointing shows the date there. Dragging goes to it. June to December share seven slots.
  await page.mouse.move(box.x + 30, box.y + box.height / 2)
  await expect(page.locator('input[type=range] + span')).toHaveCSS('opacity', '1')
  await page.screenshot({ path: 'test-results/slider-point.png' })
  await page.mouse.down()
  await page.mouse.move(box.x + 30, box.y + box.height * 0.8, { steps: 6 })
  await shows(/March|February/)
  await page.mouse.move(box.x + 30, box.y + box.height + 40, { steps: 3 })
  await shows(/January 1$/)
  await page.mouse.up()
  const older = (await page.getByRole('button', { name: '2025' }).boundingBox())!
  const track = (await slider.boundingBox())!
  expect(older.y).toBeGreaterThanOrEqual(track.y + track.height)

  // The arrow sits clear of the slider and goes back up.
  const arrow = page.getByRole('button', { name: 'Back to top' })
  expect((await arrow.boundingBox())!.y).toBeGreaterThanOrEqual(older.y + older.height)
  await page.screenshot({ path: 'test-results/slider-end.png' })
  await arrow.click()
  await expect(slider).toHaveValue('0')
  await expect(arrow).toHaveCount(0)

  // The next year starts the slider over.
  await page.getByRole('button', { name: '2025' }).click()
  await shows(/December 24$/)
  await expect(page.getByRole('button', { name: '2025' })).toHaveCount(0)
  await slider.press('ArrowDown')
  await shows(/November 24$/)
  await resize(800, 700)
  await page.screenshot({ path: 'test-results/slider-800.png' })
  await slider.press('ArrowUp')
  await slider.press('ArrowUp')
  await shows(/January 24$/)
})

/** A few months of made-up days, two things a day, five on Fridays. */
function fill(): void {
  const db = openDb(path)
  const row = { sourceList: 'list-1', notes: null, minutes: null, review: null, excluded: null }
  const things = ['Fixed a bug', 'Stretching', 'Client call', 'Read a chapter', 'Situps']
  const days = Array.from({ length: 100 }, (_, ago) => {
    const date = new Date(Date.now() - (ago + 1) * 86_400_000)
    return { date: date.toLocaleDateString('en-CA'), count: date.getDay() === 5 ? 5 : 2 }
  })
  saveActivities(
    db,
    days.flatMap(({ date, count }) =>
      things.slice(0, count).map((text, position) => ({
        ...row,
        sourceId: `${date}-${position}`,
        date,
        position,
        text
      }))
    )
  )
  const sorted = db.prepare("update activities set category = ?, sorted_by = 'you' where text = ?")
  things.forEach((text, i) =>
    sorted.run(['Coding', 'Exercise', 'Consulting', 'Reading', 'Exercise'][i]!, text)
  )
  db.close()
}

test('looks back over any dates, picked without typing', async () => {
  await app.close()
  fill()
  await launch()
  await page.getByRole('textbox', { name: 'What did you do?' }).fill('Half typed')
  await page.getByRole('button', { name: 'Look back' }).click()
  const back = page.getByRole('main', { name: 'Look back' })
  const title = back.getByRole('heading', { level: 1 })
  await expect(title).toHaveText('Last 30 days')
  await expect(back.getByRole('heading', { name: 'Fridays are your fullest' })).toBeVisible()
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/look-back.png' })

  const lit = back.getByRole('group', { name: 'Shortcuts' }).locator('[aria-pressed=true]')
  for (const name of ['This month', 'Last 30 days']) {
    await back.getByRole('button', { name }).click()
    await expect(lit).toHaveText([name])
  }
  const help = back.getByRole('tooltip', { includeHidden: true })
  await expect(help).toBeHidden()
  await back.getByRole('button', { name: 'How to pick dates' }).hover()
  await expect(help).toBeVisible()
  await page.waitForTimeout(200)
  await page.screenshot({ path: 'test-results/look-back-help.png' })

  // Stretch it by its left side, a week with the keyboard and then by dragging.
  const first = back.getByRole('slider', { name: 'First day' })
  const last = back.getByRole('slider', { name: 'Last day' })
  const at = async (edge: Locator): Promise<number> =>
    Number(await edge.getAttribute('aria-valuenow'))
  const start = await at(first)
  await first.press('PageDown')
  expect(await at(first)).toBe(start - 7)
  const grip = (await first.boundingBox())!
  await page.mouse.move(grip.x + 7, grip.y + 30)
  await page.mouse.down()
  await page.mouse.move(grip.x - 60, grip.y + 30, { steps: 4 })
  await page.mouse.up()
  expect(await at(first)).toBeLessThan(start - 10)

  // Slide it along. Its length stays the same.
  const length = (await at(last)) - (await at(first))
  const [left, right] = [(await first.boundingBox())!, (await last.boundingBox())!]
  await page.mouse.move((left.x + right.x) / 2, left.y + 30)
  await page.mouse.down()
  await page.mouse.move((left.x + right.x) / 2 - 80, left.y + 30, { steps: 4 })
  await page.mouse.up()
  const moved = await at(last)
  expect(moved).toBeLessThan(await last.getAttribute('aria-valuemax').then(Number))
  expect(moved - (await at(first))).toBe(length)
  await page.screenshot({ path: 'test-results/look-back-range.png' })

  // A category narrows every chart.
  await back.getByRole('button', { name: 'All time' }).click()
  const thisMonth = new Date().toLocaleDateString('en-US', { month: 'long' })
  await expect(
    back.getByRole('region', { name: 'Days' }).getByRole('heading').first()
  ).toContainText(thisMonth)
  await page.screenshot({ path: 'test-results/look-back-all.png' })
  await back.getByRole('button', { name: /^Reading/ }).click()
  await expect(back.getByRole('heading', { name: 'Fridays have the most Reading' })).toBeVisible()
  await resize(400, 800)
  await page.screenshot({ path: 'test-results/look-back-narrow.png' })

  await back.getByRole('button', { name: 'Today' }).click()
  await expect(page.getByRole('textbox', { name: 'What did you do?' })).toHaveValue('Half typed')
})

test('finds, edits and copies entries', async () => {
  await app.close()
  fill()
  await launch()
  await page.getByRole('button', { name: 'Find', exact: true }).click()
  await page.keyboard.type('CALL client')
  const find = page.getByRole('main', { name: 'Find' })
  const status = find.getByRole('heading', { level: 2 }).first()
  await expect(status).toHaveText(/^1[45] things on 1[45] days$/)
  await page.waitForTimeout(300)
  await page.screenshot({ path: 'test-results/find.png' })

  await find.getByText('Client call').last().click()
  await page.keyboard.press('ControlOrMeta+A')
  await page.keyboard.type('Client lunch')
  await page.keyboard.press('Enter')
  await expect(status).toHaveText(/^1[34] things/)
  await find.getByRole('searchbox').fill('lunch')
  await expect(status).toHaveText('1 thing on 1 day')
  await find.getByRole('button', { name: 'Copy list' }).click()
  await expect(find.getByRole('button', { name: 'Copied' })).toBeVisible()
  const copied = await app.evaluate(({ clipboard }) => clipboard.readText())
  expect(copied).toMatch(/^Friday, \w+ \d+, \d{4}\nClient lunch\n$/)

  await find.getByRole('group', { name: 'Category' }).getByRole('button', { name: 'Kids' }).click()
  await expect(status).toHaveText('Nothing matches')
  await resize(400, 800)
})

test('a new install picks its categories and buttons, once', async () => {
  await app.close()
  path = join(mkdtempSync(join(tmpdir(), 'didwell-')), 'new.db')
  await launch()
  const press = (name: string): Promise<void> => page.getByRole('button', { name }).click()
  const title = page.getByRole('heading', { level: 1 })
  const own = page.getByRole('textbox', { name: 'Add your own' })
  const picks = page.getByRole('main').getByRole('group').getByRole('button', { pressed: true })

  await expect(title).toHaveText('What fills your days?')
  await resize(1100, 760)
  await page.screenshot({ path: 'test-results/setup-1.png' })
  // The menu bar icon waits too.
  await app.evaluate(() =>
    (globalThis as unknown as { tray: Electron.Tray }).tray.emit('click', {}, {})
  )
  expect(app.windows()).toHaveLength(1)

  // Typing a listed name picks it instead of adding a second one.
  await own.fill('coding')
  await own.press('Enter')
  await expect(page.getByRole('button', { name: 'Coding' })).toHaveAttribute('aria-pressed', 'true')
  await own.fill('Pottery')
  await own.press('Enter')
  await expect(own).toHaveValue('')
  await own.scrollIntoViewIfNeeded()
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'test-results/setup-1-own.png' })
  await resize(390, 700)
  await page.screenshot({ path: 'test-results/setup-1-narrow.png' })
  await resize(1100, 760)

  await press('Continue')
  await expect(title).toHaveText('What do you do often?')
  await expect(page.getByRole('button', { name: 'Client call' })).toHaveCount(0)
  await press('Cook')
  await press('Running')
  await own.fill('Feed the cat')
  await own.press('Enter')
  await page.waitForTimeout(600)
  await page.screenshot({ path: 'test-results/setup-2.png' })

  // Without its category, a button goes too. Without any, there is no way on.
  await press('Back')
  for (let left = await picks.count(); left > 0; left--) await picks.first().click()
  await press('Continue')
  await expect(page.getByRole('alert')).toHaveText('Pick at least one category.')
  await press('Home')
  await own.fill('Pottery')
  await press('Continue')
  await own.fill('Call Mom')
  await press('Start logging')

  const buttons = page.getByRole('group', { name: 'Dailies' }).getByRole('button')
  await expect(buttons).toHaveText(['Cook', 'Feed the cat', 'Call Mom'])
  await daily('Feed the cat').click()
  await expect(daily('Feed the cat')).toHaveAttribute('aria-pressed', 'true')
  await page.waitForTimeout(1000)
  await page.screenshot({ path: 'test-results/setup-done.png' })
  await press('Find')
  await expect(page.getByRole('group', { name: 'Category' }).getByRole('button')).toHaveText([
    'Home',
    'Pottery'
  ])

  await app.close()
  await launch()
  await expect(daily('Call Mom')).toBeVisible()
})
