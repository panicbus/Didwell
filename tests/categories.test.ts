import { mkdtempSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import {
  editActivity,
  listDays,
  logActivity,
  openDb,
  saveActivities,
  setCategory,
  sortFamiliar
} from '../src/core/db.ts'

const DAY = '2026-12-30'
const all = (db: DatabaseSync): { text: string; category: string | null }[] =>
  listDays(db).flatMap((day) => day.activities.map(({ text, category }) => ({ text, category })))
const imported = {
  sourceId: 'a',
  sourceList: 'list-1',
  date: DAY,
  position: 0,
  text: 'Red a book 20m',
  notes: null,
  minutes: 20,
  review: null,
  excluded: null
}

test('editing changes the words and the time', () => {
  const db = openDb(':memory:')
  const { id } = logActivity(db, DAY, 'Red a book 20m')
  editActivity(db, id, ' Read a book 45m ')
  expect(listDays(db)[0]!.activities[0]).toMatchObject({ text: 'Read a book 45m', minutes: 45 })
  expect(() => editActivity(db, id, '  ')).toThrow()
})
test('importing again keeps edits and categories', () => {
  const db = openDb(':memory:')
  saveActivities(db, [imported])
  const { id } = listDays(db)[0]!.activities[0]!
  editActivity(db, id, 'Read a book')
  setCategory(db, id, 'Reading')
  saveActivities(db, [imported])
  expect(all(db)).toEqual([{ text: 'Read a book', category: 'Reading' }])
})
test('dailies know their category', () => {
  const db = openDb(':memory:')
  expect(logActivity(db, DAY, 'Morning routine').category).toBe('Exercise')
  expect(logActivity(db, DAY, 'Pushups').category).toBe('Exercise')
  expect(logActivity(db, DAY, 'meditation 20m').category).toBe('Self-care')
  expect(logActivity(db, DAY, 'Baked bread').category).toBeNull()
})
test('the same words get the category you last gave them', () => {
  const db = openDb(':memory:')
  const old = logActivity(db, DAY, 'Baked bread')
  const { id } = logActivity(db, DAY, 'baked bread 2h')
  setCategory(db, id, 'Home')
  expect(logActivity(db, DAY, 'Baked bread').category).toBe('Home')
  sortFamiliar(db)
  expect(all(db)[0]).toEqual({ text: old.text, category: 'Home' })
})
test('sorting never changes a category you picked', () => {
  const db = openDb(':memory:')
  const { id } = logActivity(db, DAY, 'Running')
  setCategory(db, id, 'Errands')
  sortFamiliar(db)
  expect(all(db)[0]!.category).toBe('Errands')
})
test('refuses a category that does not exist', () => {
  const db = openDb(':memory:')
  const { id } = logActivity(db, DAY, 'Running')
  expect(() => setCategory(db, id, 'Nope')).toThrow()
})
test('a version 1 log opens with everything in it', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'didwell-')), 'old.db')
  const old = new DatabaseSync(path)
  old.exec(`
    create table activities (
      id integer primary key, date text not null, position integer not null, text text not null,
      notes text, minutes integer, source_id text unique, source_list text, review text,
      excluded text
    ) strict;
    create index activities_by_date on activities (date, position);
    insert into activities (date, position, text, minutes) values ('${DAY}', 0, 'Kept', 5);
    pragma user_version = 1;`)
  old.close()
  openDb(path).close()
  expect(all(openDb(path))).toEqual([{ text: 'Kept', category: null }])
})

test('entries sorted under Mind move to its new name, Self-care', () => {
  const path = join(mkdtempSync(join(tmpdir(), 'didwell-')), 'log.db')
  const old = openDb(path)
  const { id } = logActivity(old, DAY, 'journaling')
  old.exec(`update activities set category = 'Mind', sorted_by = 'you' where id = ${id};
    drop table setup;
    pragma user_version = 2;`)
  old.close()
  expect(all(openDb(path))).toEqual([{ text: 'journaling', category: 'Self-care' }])
})
