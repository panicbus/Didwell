import { mkdtempSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { backUpDaily } from '../src/core/backup.ts'
import { matchesDaily } from '../src/core/dailies.ts'
import {
  listDays,
  logActivity,
  openDb,
  removeActivity,
  restoreActivity,
  saveActivities
} from '../src/core/db.ts'

const texts = (db: ReturnType<typeof openDb>, date: string): string[] =>
  listDays(db)
    .find((day) => day.date === date)
    ?.activities.map((a) => a.text) ?? []

test('logs what was typed, unchanged, after earlier entries', () => {
  const db = openDb(':memory:')
  logActivity(db, '2026-12-30', 'Stretching')
  const added = logActivity(db, '2026-12-30', 'Wrote tests 1h15m')
  expect(added).toEqual({
    id: added.id,
    text: 'Wrote tests 1h15m',
    minutes: 75,
    category: null,
    unsure: false
  })
  expect(texts(db, '2026-12-30')).toEqual(['Stretching', 'Wrote tests 1h15m'])
})
test('trims spaces around an entry and refuses an empty one', () => {
  const db = openDb(':memory:')
  expect(logActivity(db, '2026-12-30', '  Read ').text).toBe('Read')
  expect(() => logActivity(db, '2026-12-30', '   ')).toThrow()
})
test('a removed entry comes back in the same place', () => {
  const db = openDb(':memory:')
  const first = logActivity(db, '2026-12-30', 'One')
  logActivity(db, '2026-12-30', 'Two')
  removeActivity(db, first.id)
  expect(texts(db, '2026-12-30')).toEqual(['Two'])
  restoreActivity(db, first.id)
  expect(texts(db, '2026-12-30')).toEqual(['One', 'Two'])
})
test('importing again does not bring back a removed entry', () => {
  const db = openDb(':memory:')
  const row = {
    sourceId: 'a',
    sourceList: 'list-1',
    date: '2026-12-29',
    position: 0,
    text: 'Imported',
    notes: null,
    minutes: null,
    review: null,
    excluded: null
  }
  saveActivities(db, [row])
  removeActivity(db, listDays(db)[0]!.activities[0]!.id)
  saveActivities(db, [row])
  expect(listDays(db)).toEqual([])
})
test('a daily counts with or without a time', () => {
  expect(matchesDaily('meditate', 'Meditate')).toBe(true)
  expect(matchesDaily('Meditation 20m', 'Meditate')).toBe(true)
  expect(matchesDaily('Read about meditation', 'Meditate')).toBe(false)
  expect(matchesDaily('Morning routine 30m', 'Morning routine')).toBe(true)
})
test('backs up once a day and keeps the newest 14', () => {
  const folder = mkdtempSync(join(tmpdir(), 'didwell-'))
  const db = openDb(join(folder, 'log.db'))
  logActivity(db, '2026-12-30', 'Kept')
  for (let day = 10; day < 26; day++) backUpDaily(db, join(folder, 'backups'), `2026-12-${day}`)
  backUpDaily(db, join(folder, 'backups'), '2026-12-25')
  const files = readdirSync(join(folder, 'backups')).sort()
  expect(files).toHaveLength(14)
  expect(files[0]).toBe('2026-12-12.db')
  expect(texts(openDb(join(folder, 'backups', '2026-12-25.db')), '2026-12-30')).toEqual(['Kept'])
})
