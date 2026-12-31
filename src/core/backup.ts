import { existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import type { DatabaseSync } from 'node:sqlite'

const KEEP = 14

/** Copies the log once per day and keeps the newest two weeks of copies. */
export function backUpDaily(db: DatabaseSync, folder: string, date: string): void {
  const target = join(folder, `${date}.db`)
  if (existsSync(target)) return
  mkdirSync(folder, { recursive: true })
  // A copy cut short must not pass for a good one, so it gets its name last.
  const unfinished = `${target}.tmp`
  rmSync(unfinished, { force: true })
  db.prepare('vacuum into ?').run(unfinished)
  renameSync(unfinished, target)
  const copies = readdirSync(folder)
    .filter((file) => /^\d{4}-\d{2}-\d{2}\.db$/.test(file))
    .sort()
  for (const old of copies.slice(0, -KEEP)) rmSync(join(folder, old))
}
