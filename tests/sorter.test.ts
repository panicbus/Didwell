import { expect, test, vi } from 'vitest'
import {
  editActivity,
  listDays,
  logActivity,
  openDb,
  removeActivity,
  setCategory,
  sortFamiliar,
  undoSorting
} from '../src/core/db.ts'
import { nextToReview, sortNew, ollamaEmbedder } from '../src/core/sorter.ts'
import { wordVectors } from './word-vectors.ts'

const DAY = '2026-12-30'
const embed = async (texts: string[]): Promise<number[][]> => wordVectors(texts)
const only = (db: ReturnType<typeof openDb>): { category: string | null; unsure: boolean } => {
  const { category, unsure } = listDays(db)[0]!.activities[0]!
  return { category, unsure }
}

test('sorts a new entry by what it is closest to', async () => {
  const db = openDb(':memory:')
  const { id } = logActivity(db, DAY, 'cleaned the kitchen floor')
  expect(await sortNew(db, embed)).toEqual({ changed: true, sorted: [id] })
  expect(only(db)).toEqual({ category: 'Home', unsure: false })
  expect(await sortNew(db, embed)).toEqual({ changed: false, sorted: [] })
})
test('marks a close call as unsure, and picking it settles it', async () => {
  const db = openDb(':memory:')
  const { id } = logActivity(db, DAY, 'qwerty')
  await sortNew(db, embed)
  expect(only(db).unsure).toBe(true)
  setCategory(db, id, 'Errands')
  await sortNew(db, embed)
  expect(only(db)).toEqual({ category: 'Errands', unsure: false })
})
test('learns from what was sorted by hand', async () => {
  const db = openDb(':memory:')
  setCategory(db, logActivity(db, '2026-12-01', 'zorbing practice').id, 'Exercise')
  setCategory(db, logActivity(db, '2026-12-02', 'zorbing with new shoes').id, 'Exercise')
  logActivity(db, DAY, 'zorbing')
  await sortNew(db, embed)
  expect(only(db)).toEqual({ category: 'Exercise', unsure: false })
})
test('anything that names the kids is Kids', () => {
  const db = openDb(':memory:')
  expect(logActivity(db, DAY, 'read with the kids').category).toBe('Kids')
  expect(logActivity(db, DAY, 'a kidney bean stew').category).toBeNull()
})
test('never guesses Kids from words that do not name them', async () => {
  const db = openDb(':memory:')
  logActivity(db, DAY, 'helped with homework')
  await sortNew(db, embed)
  expect(only(db).category).not.toBe('Kids')
})
test('knows the categories for paid and unpaid work apart', async () => {
  const db = openDb(':memory:')
  const entries = {
    'freelance site for a bakery': 'Freelance',
    'consulting call': 'Consulting',
    'volunteer shift at the library': 'Volunteer'
  }
  for (const text of Object.keys(entries)) logActivity(db, DAY, text)
  await sortNew(db, embed)
  for (const { text, category } of listDays(db)[0]!.activities) {
    expect(category).toBe(entries[text as keyof typeof entries])
  }
})
test('a pick can correct what the model was sure about', async () => {
  const db = openDb(':memory:')
  const { id } = logActivity(db, DAY, 'cleaned the kitchen')
  await sortNew(db, embed)
  expect(only(db)).toEqual({ category: 'Home', unsure: false })
  for (const day of ['2026-12-01', '2026-12-02']) {
    setCategory(db, logActivity(db, day, `cleaned the kitchen ${day}`).id, 'Volunteer')
  }
  await sortNew(db, embed)
  expect(listDays(db)[0]!.activities.find((a) => a.id === id)!.category).toBe('Volunteer')
})
test('undone sorting stays undone', async () => {
  const db = openDb(':memory:')
  logActivity(db, DAY, 'cleaned the kitchen')
  undoSorting(db, (await sortNew(db, embed)).sorted)
  await sortNew(db, embed)
  expect(only(db)).toEqual({ category: null, unsure: false })
})
test('new words are sorted again, unless you picked the category', async () => {
  const db = openDb(':memory:')
  const { id } = logActivity(db, DAY, 'cleaned the kitchen')
  await sortNew(db, embed)
  editActivity(db, id, 'updated my resume')
  await sortNew(db, embed)
  expect(only(db).category).toBe('Job search')
  setCategory(db, id, 'People')
  editActivity(db, id, 'cleaned the kitchen')
  await sortNew(db, embed)
  expect(only(db).category).toBe('People')
})
test('leaves removed entries alone and a pick made meanwhile', async () => {
  const db = openDb(':memory:')
  removeActivity(db, logActivity(db, DAY, 'cleaned the kitchen').id)
  const { id } = logActivity(db, DAY, 'cleaned the kitchen')
  const result = await sortNew(db, async (texts) => {
    setCategory(db, id, 'Kids')
    return embed(texts)
  })
  expect(result.sorted).toEqual([])
  expect(only(db).category).toBe('Kids')
})

test('reviews the most common kind of unsure entry first', async () => {
  const db = openDb(':memory:')
  logActivity(db, DAY, 'qwerty')
  const common = [1, 2, 3].map((n) => logActivity(db, DAY, `zorbing blip ${n}`).id)
  await sortNew(db, embed)
  const first = await nextToReview(db, embed, [])
  expect(common).toContain(first.entry!.id)
  expect(first).toMatchObject({ entry: { date: DAY, unsure: true }, left: 4 })
  const later = await nextToReview(db, embed, common)
  expect(later.entry!.text).toBe('qwerty')
  expect((await nextToReview(db, embed, [...common, later.entry!.id])).entry).toBeNull()
})
test('still reviews when the model is off', async () => {
  const db = openDb(':memory:')
  logActivity(db, DAY, 'qwerty')
  await sortNew(db, embed)
  const off = (): Promise<number[][]> => Promise.reject(new Error('off'))
  expect((await nextToReview(db, off, [])).entry!.text).toBe('qwerty')
})
test('one pick settles every unsure entry with the same words', async () => {
  const db = openDb(':memory:')
  const { id } = logActivity(db, DAY, 'qwerty')
  logActivity(db, DAY, 'Qwerty 20m')
  await sortNew(db, embed)
  setCategory(db, id, 'Home')
  sortFamiliar(db)
  expect(listDays(db)[0]!.activities.map(({ category, unsure }) => [category, unsure])).toEqual([
    ['Home', false],
    ['Home', false]
  ])
})

test('asks Ollama for a long log in parts, and tries a refused part again', async () => {
  const sizes: number[] = []
  vi.stubGlobal('fetch', async (_: string, { body }: { body: string }) => {
    const { input } = JSON.parse(body) as { input: string[] }
    sizes.push(input.length)
    if (sizes.length === 2) return new Response('', { status: 400 })
    return Response.json({ embeddings: input.map((line) => [Number(line.split(' ')[1])]) })
  })
  try {
    const texts = Array.from({ length: 250 }, (_, i) => String(i))
    expect(await ollamaEmbedder('http://ollama')(texts)).toEqual(texts.map((n) => [Number(n)]))
    expect(sizes).toEqual([100, 100, 100, 50])
  } finally {
    vi.unstubAllGlobals()
  }
})
