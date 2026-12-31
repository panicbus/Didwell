import { DatabaseSync } from 'node:sqlite'
import type { Activity, DaySummary } from '../preload/api.ts'
import { CATEGORIES, type Category } from './categories.ts'
import { dailyCategories, FIRST_SHORTCUTS, sameThing, SHORTCUTS, type Setup } from './dailies.ts'
import { parseDuration } from './duration.ts'

/** A row from outside the app, such as an import from another one. */
export interface ImportedActivity {
  sourceId: string
  sourceList: string
  date: string
  position: number
  text: string
  notes: string | null
  minutes: number | null
  /** Why a person should check this row. */
  review: string | null
  /** Why this row is kept out of the log. */
  excluded: string | null
}

/** Marks a row the person took out, so it can be undone. */
const REMOVED = 'removed'

const SCHEMA = `
  create table activities (
    id integer primary key,
    date text not null,
    position integer not null,
    text text not null,
    notes text,
    minutes integer,
    source_id text unique,
    source_list text,
    review text,
    excluded text
  ) strict;
  create index activities_by_date on activities (date, position);
  pragma user_version = 1;
`

// sorted_by says who chose the category:
//   you     picked by hand, never overruled
//   match   the same words were sorted by hand, or a plain rule applies
//   model   the model was sure
//   guess   the model was unsure
//   undone  taken back by hand, so the model leaves it alone
const CATEGORIES_AND_EDITS = `
  alter table activities add column category text;
  alter table activities add column sorted_by text;
  alter table activities add column edited integer not null default 0;
  pragma user_version = 2;
`

const MIND_IS_SELF_CARE = `
  update activities set category = 'Self-care' where category = 'Mind';
  pragma user_version = 3;
`

// Holds one row once setup is done, as JSON lists.
const SETUP = `
  create table setup (
    id integer primary key check (id = 1),
    categories text not null,
    shortcuts text not null
  ) strict;
  pragma user_version = 4;
`

/** What every log had before there was a choice. */
const EVERYTHING: Setup = { categories: [...CATEGORIES], shortcuts: FIRST_SHORTCUTS }

export function openDb(path: string): DatabaseSync {
  const db = new DatabaseSync(path)
  const version = Number(db.prepare('pragma user_version').get()?.['user_version'])
  const missing = [SCHEMA, CATEGORIES_AND_EDITS, MIND_IS_SELF_CARE, SETUP].slice(version).join('')
  if (missing) {
    db.exec(`begin; ${missing}`)
    // Only a new log gets asked.
    if (version > 0) saveSetup(db, EVERYTHING)
    db.exec('commit')
  }
  return db
}

/** Null until setup is done. */
export function getSetup(db: DatabaseSync): Setup | null {
  const row = db.prepare('select categories, shortcuts from setup').get() as
    { categories: string; shortcuts: string } | undefined
  return row
    ? { categories: JSON.parse(row.categories), shortcuts: JSON.parse(row.shortcuts) }
    : null
}

/** Listed names in the app's order, then the typed ones in theirs. */
const inOrder = (listed: readonly string[], picked: string[]): string[] => [
  ...listed.filter((name) => picked.includes(name)),
  ...new Set(picked.filter((name) => !listed.includes(name)))
]

export function saveSetup(db: DatabaseSync, { categories, shortcuts }: Setup): void {
  if (categories.length === 0) throw new Error('No categories')
  if ([...categories, ...shortcuts].some((name) => !name.trim())) throw new Error('Blank name')
  db.prepare('insert or replace into setup (id, categories, shortcuts) values (1, ?, ?)').run(
    JSON.stringify(inOrder(CATEGORIES, categories)),
    JSON.stringify(inOrder(Object.keys(SHORTCUTS), shortcuts))
  )
}

/** Adds imported rows. Running it again updates the same rows, never adds copies
 * and never undoes what was changed in the app. */
export function saveActivities(db: DatabaseSync, rows: ImportedActivity[]): void {
  const save = db.prepare(`
    insert into activities
      (date, position, text, notes, minutes, source_id, source_list, review, excluded)
    values (?, ?, ?, ?, ?, ?, ?, ?, ?)
    on conflict (source_id) do update set
      date = excluded.date, position = excluded.position, text = excluded.text,
      notes = excluded.notes, minutes = excluded.minutes, source_list = excluded.source_list,
      review = excluded.review, excluded = excluded.excluded
    where activities.excluded is not '${REMOVED}' and not activities.edited
  `)
  db.exec('begin')
  try {
    for (const r of rows) {
      save.run(
        r.date,
        r.position,
        r.text,
        r.notes,
        r.minutes,
        r.sourceId,
        r.sourceList,
        r.review,
        r.excluded
      )
    }
    db.exec('commit')
  } catch (error) {
    db.exec('rollback')
    throw error
  }
}

/** Trims the ends. The words themselves are never changed. */
function readEntry(typed: string): { text: string; minutes: number | null } {
  const text = typed.trim()
  if (!text) throw new Error('Nothing to log')
  return { text, minutes: parseDuration(text) }
}

export function logActivity(db: DatabaseSync, date: string, typed: string): Activity {
  const { text, minutes } = readEntry(typed)
  const category = familiarCategories(db)(text)
  const { lastInsertRowid } = db
    .prepare(
      `insert into activities (date, position, text, minutes, category, sorted_by)
       values (?, (select coalesce(max(position), -1) + 1 from activities where date = ?),
         ?, ?, ?, ?)`
    )
    .run(date, date, text, minutes, category, category && 'match')
  return { id: Number(lastInsertRowid), text, minutes, category, unsure: false }
}

export function editActivity(db: DatabaseSync, id: number, typed: string): void {
  const { text, minutes } = readEntry(typed)
  db.prepare('update activities set text = ?, minutes = ?, edited = 1 where id = ?').run(
    text,
    minutes,
    id
  )
  // New words can mean a new category, unless this one was picked by hand.
  db.prepare(
    "update activities set category = null, sorted_by = null where id = ? and sorted_by is not 'you'"
  ).run(id)
  sortFamiliar(db)
}

export function setCategory(db: DatabaseSync, id: number, category: Category): void {
  const { categories } = getSetup(db) ?? EVERYTHING
  if (!categories.includes(category)) throw new Error('No such category')
  db.prepare("update activities set category = ?, sorted_by = 'you' where id = ?").run(category, id)
}

/** Finds what a thing was last sorted as by hand, with the dailies as a start. */
function familiarCategories(db: DatabaseSync): (text: string) => Category | null {
  const setup = getSetup(db) ?? EVERYTHING
  const familiar = dailyCategories(setup)
  const picked = db
    .prepare("select text, category from activities where sorted_by = 'you' order by date, id")
    .all() as { text: string; category: Category }[]
  for (const { text, category } of picked) familiar.set(sameThing(text), category)
  const kids = setup.categories.includes('Kids')
  return (text) =>
    familiar.get(sameThing(text)) ?? (kids && /\bkids?\b/i.test(text) ? 'Kids' : null)
}

/** Sorts entries whose words were sorted before, over anything the model said. */
export function sortFamiliar(db: DatabaseSync): void {
  const familiar = familiarCategories(db)
  const unsorted = db
    .prepare(
      "select id, text from activities where sorted_by is null or sorted_by in ('model', 'guess')"
    )
    .all() as {
    id: number
    text: string
  }[]
  const save = db.prepare("update activities set category = ?, sorted_by = 'match' where id = ?")
  for (const { id, text } of unsorted) {
    const category = familiar(text)
    if (category) save.run(category, id)
  }
}

export function removeActivity(db: DatabaseSync, id: number): void {
  db.prepare('update activities set excluded = ? where id = ? and excluded is null').run(
    REMOVED,
    id
  )
}

export function restoreActivity(db: DatabaseSync, id: number): void {
  db.prepare('update activities set excluded = null where id = ? and excluded = ?').run(id, REMOVED)
}

export interface WaitingEntry {
  id: number
  date: string
  text: string
  category: Category | null
  sorted_by: string | null
}

/** Entries the model may sort. Its own earlier answers are included, so they
 * keep up with new categories and with what was picked by hand since. */
export function waitingToSort(db: DatabaseSync): WaitingEntry[] {
  return db
    .prepare(
      `select id, date, text, category, sorted_by from activities
       where excluded is null and (sorted_by is null or sorted_by in ('model', 'guess'))
       order by date desc, position`
    )
    .all() as unknown as WaitingEntry[]
}

export function handSorted(db: DatabaseSync): { text: string; category: Category }[] {
  return db
    .prepare("select distinct text, category from activities where sorted_by = 'you'")
    .all() as unknown as { text: string; category: Category }[]
}

/** Says whether anything changed. Skips an entry that was changed meanwhile. */
export function saveGuess(
  db: DatabaseSync,
  entry: WaitingEntry,
  guess: { category: Category; sure: boolean }
): boolean {
  const sortedBy = guess.sure ? 'model' : 'guess'
  if (guess.category === entry.category && sortedBy === entry.sorted_by) return false
  const { changes } = db
    .prepare(
      `update activities set category = ?, sorted_by = ?
       where id = ? and text = ? and sorted_by is ?`
    )
    .run(guess.category, sortedBy, entry.id, entry.text, entry.sorted_by)
  return changes === 1
}

/** Takes back what the model did to these entries, for good. */
export function undoSorting(db: DatabaseSync, ids: number[]): void {
  const undo = db.prepare(
    `update activities set category = null, sorted_by = 'undone'
     where id = ? and sorted_by in ('model', 'guess')`
  )
  for (const id of ids) undo.run(id)
}

/** Every logged day, newest first. */
export function listDays(db: DatabaseSync): DaySummary[] {
  const rows = db
    .prepare(
      `select id, date, text, minutes, category, sorted_by is 'guess' as unsure from activities
       where excluded is null order by date desc, position`
    )
    .all() as unknown as (Omit<Activity, 'unsure'> & { date: string; unsure: number })[]
  const days: DaySummary[] = []
  for (const { date, unsure, ...rest } of rows) {
    const activity = { ...rest, unsure: unsure === 1 }
    const last = days.at(-1)
    if (last?.date === date) last.activities.push(activity)
    else days.push({ date, activities: [activity] })
  }
  return days
}
