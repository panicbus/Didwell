import { mkdtempSync } from 'node:fs'
import type { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { CATEGORIES } from '../src/core/categories.ts'
import { matchesDaily, SHORTCUTS } from '../src/core/dailies.ts'
import {
  getSetup,
  listDays,
  logActivity,
  openDb,
  saveSetup,
  setCategory,
  sortFamiliar
} from '../src/core/db.ts'
import { sortNew } from '../src/core/sorter.ts'
import { wordVectors } from './word-vectors.ts'

const DAY = '2026-12-30'
const embed = async (texts: string[]): Promise<number[][]> => wordVectors(texts)
const file = (): string => join(mkdtempSync(join(tmpdir(), 'didwell-')), 'log.db')
const sorted = (db: DatabaseSync): (string | null)[] =>
  listDays(db).flatMap((day) => day.activities.map(({ category }) => category))

/** A log from before setup existed. */
function oldLog(version: number): string {
  const path = file()
  const db = openDb(path)
  db.exec(`drop table setup; pragma user_version = ${version};`)
  db.close()
  return path
}

test('a new log waits for setup until it is done', () => {
  const path = file()
  openDb(path).close()
  const db = openDb(path)
  expect(getSetup(db)).toBeNull()
  saveSetup(db, { categories: ['Home', 'Exercise'], shortcuts: ['Cook', 'Walk'] })
  db.close()
  expect(getSetup(openDb(path))).toEqual({
    categories: ['Exercise', 'Home'],
    shortcuts: ['Walk', 'Cook']
  })
})
test('a log from before setup keeps every category and its three buttons, even when empty', () => {
  const db = openDb(oldLog(3))
  expect(getSetup(db)).toEqual({
    categories: CATEGORIES,
    shortcuts: ['Morning routine', 'Meditate', 'Running']
  })
})
test('a log from before setup sorts as it always did', () => {
  const db = openDb(oldLog(3))
  // These are buttons on offer now, but were never familiar words here.
  for (const text of ['Read', 'Cook', 'Walk']) logActivity(db, DAY, text)
  logActivity(db, DAY, 'Pushups')
  sortFamiliar(db)
  expect(sorted(db)).toEqual([null, null, null, 'Exercise'])
})
test('refuses a setup without categories or with blank names', () => {
  const db = openDb(':memory:')
  expect(() => saveSetup(db, { categories: [], shortcuts: [] })).toThrow()
  expect(() => saveSetup(db, { categories: [' '], shortcuts: [] })).toThrow()
  expect(() => saveSetup(db, { categories: ['Home'], shortcuts: [''] })).toThrow()
  expect(getSetup(db)).toBeNull()
})
test('every category has a button to offer', () => {
  expect(new Set(Object.values(SHORTCUTS))).toEqual(new Set(CATEGORIES))
})
test('a picked button knows its category, and nothing lands in one that was not picked', async () => {
  const db = openDb(':memory:')
  saveSetup(db, { categories: ['Home', 'Errands'], shortcuts: ['Cook'] })
  expect(logActivity(db, DAY, 'Cook').category).toBe('Home')
  expect(logActivity(db, DAY, 'Pushups').category).toBeNull()
  logActivity(db, DAY, 'went for a run')
  await sortNew(db, embed)
  for (const category of sorted(db)) expect(['Home', 'Errands']).toContain(category)
})
test('own categories and buttons come after the listed ones, once each', () => {
  const db = openDb(':memory:')
  saveSetup(db, {
    categories: ['Pottery', 'Home', 'Band', 'Pottery', 'Exercise'],
    shortcuts: ['Feed the cat', 'Cook']
  })
  expect(getSetup(db)).toEqual({
    categories: ['Exercise', 'Home', 'Pottery', 'Band'],
    shortcuts: ['Cook', 'Feed the cat']
  })
})
test('an own category can be picked by hand, and its name is enough to sort by', async () => {
  const db = openDb(':memory:')
  saveSetup(db, { categories: ['Home', 'Pottery'], shortcuts: ['Feed the cat'] })
  const { id, category } = logActivity(db, DAY, 'Feed the cat')
  expect(category).toBeNull()
  setCategory(db, id, 'Home')
  expect(logActivity(db, DAY, 'Feed the cat').category).toBe('Home')
  logActivity(db, DAY, 'pottery')
  await sortNew(db, embed)
  expect(sorted(db)).toEqual(['Home', 'Home', 'Pottery'])
  expect(() => setCategory(db, id, 'Errands')).toThrow()
})
test('an own button is lit by what it logs, whatever its words', () => {
  for (const name of ['Walk 20m', 'Meditation class', 'Call Mom']) {
    expect(matchesDaily(name, name)).toBe(true)
  }
})
test('with a single category, a guess stays unsure', async () => {
  const db = openDb(':memory:')
  saveSetup(db, { categories: ['Home'], shortcuts: [] })
  logActivity(db, DAY, 'qwerty')
  await sortNew(db, embed)
  expect(listDays(db)[0]!.activities[0]).toMatchObject({ category: 'Home', unsure: true })
})
