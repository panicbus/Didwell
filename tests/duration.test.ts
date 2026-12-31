import { test } from 'vitest'
import assert from 'node:assert/strict'
import { parseDuration } from '../src/core/duration.ts'

const cases: [string, number | null][] = [
  ['wrote tests 45m', 45],
  ['1h15m on the importer', 75],
  ['1h 15m on the importer', 75],
  ['2h', 120],
  ['3 hours of reading', 180],
  ['read 2 hrs', 120],
  ['1.5 hours of admin', 90],
  ['30 mins stretching', 30],
  ['1 hour 20 minutes of calls', 80],
  ['a 2 hour exam', 120],
  ['1H15M', 75],
  ['swam 1.5 laps', null],
  ['sent 5 messages', null],
  ['read chapter 3', null],
  ['0m', null],
  ['', null]
]
for (const [text, minutes] of cases) {
  test(`parseDuration(${JSON.stringify(text)}) is ${minutes}`, () => {
    assert.equal(parseDuration(text), minutes)
  })
}
