import type { DatabaseSync } from 'node:sqlite'
import { CATEGORIES, isListed, type Category } from './categories.ts'
import { getSetup, handSorted, saveGuess, waitingToSort } from './db.ts'
import { sameThing } from './dailies.ts'
import type { Review } from '../preload/api.ts'
import { STARTER_EXAMPLES } from './starter-examples.ts'

/** Turns lines into vectors that sit close together when they mean the same. */
export type Embed = (texts: string[]) => Promise<number[][]>

export interface Example {
  text: string
  category: Category
}
export interface Guess {
  category: Category
  sure: boolean
}

// Measured with scripts/check-sorter.ts: two neighbors beat one or three, and
// every answer that won by this much was right.
const NEIGHBORS = 2
const SURE_MARGIN = 0.04

/** A category typed at setup starts with only its name to go on. */
const starters = (categories: readonly Category[]): Example[] =>
  categories.flatMap((category) =>
    (isListed(category) ? STARTER_EXAMPLES[category] : [category]).map((text) => ({
      text,
      category
    }))
  )

// Ollama sometimes refuses the whole log at once.
const BATCH = 100

/** Uses a small model that Ollama runs on this computer. Nothing leaves it. */
export function ollamaEmbedder(url: string): Embed {
  const seen = new Map<string, number[]>()
  const ask = async (lines: string[]): Promise<number[][]> => {
    const response = await fetch(`${url}/api/embed`, {
      method: 'POST',
      body: JSON.stringify({
        model: 'nomic-embed-text',
        input: lines.map((text) => `classification: ${text}`)
      })
    })
    if (!response.ok) throw new Error(`Ollama answered ${response.status}`)
    return ((await response.json()) as { embeddings: number[][] }).embeddings
  }
  return async (texts) => {
    const fresh = [...new Set(texts)].filter((text) => !seen.has(text))
    for (let at = 0; at < fresh.length; at += BATCH) {
      const lines = fresh.slice(at, at + BATCH)
      const vectors = await ask(lines).catch(() => ask(lines))
      lines.forEach((text, i) => seen.set(text, vectors[i]!))
    }
    return texts.map((text) => seen.get(text)!)
  }
}

const closeness = (a: number[], b: number[]): number => a.reduce((sum, x, i) => sum + x * b[i]!, 0)

/** Gives each line the category whose nearest examples are closest to it. */
export async function guessCategories(
  texts: string[],
  learned: Example[],
  embed: Embed,
  categories: readonly Category[] = CATEGORIES
): Promise<Guess[]> {
  const examples = [...starters(categories), ...learned]
  const vectors = await embed(
    [...examples, ...texts.map((text) => ({ text }))].map(({ text }) => sameThing(text))
  )
  const known = examples.map(({ category }, i) => ({ category, vector: vectors[i]! }))

  return vectors.slice(examples.length).map((vector) => {
    const near = new Map<Category, number[]>()
    for (const example of known) {
      const scores = near.get(example.category) ?? []
      near.set(example.category, [...scores, closeness(vector, example.vector)])
    }
    const [best, second] = [...near]
      .map(([category, scores]) => {
        const nearest = scores.sort((a, b) => b - a).slice(0, NEIGHBORS)
        return { category, score: nearest.reduce((a, b) => a + b, 0) / nearest.length }
      })
      .sort((a, b) => b.score - a.score)
    // With one category there is nothing to compare it with.
    const sure = second !== undefined && best!.score - second.score >= SURE_MARGIN
    return { category: best!.category, sure }
  })
}

/**
 * Sorts every entry that was not sorted by hand, with all that is known so far.
 * `sorted` holds the ones that had no category.
 */
export async function sortNew(
  db: DatabaseSync,
  embed: Embed
): Promise<{ changed: boolean; sorted: number[] }> {
  const waiting = waitingToSort(db)
  if (waiting.length === 0) return { changed: false, sorted: [] }
  const guesses = await guessCategories(
    waiting.map(({ text }) => text),
    handSorted(db),
    embed,
    getSetup(db)?.categories
  )
  const changed = waiting.filter((entry, i) => saveGuess(db, entry, guesses[i]!))
  return {
    changed: changed.length > 0,
    sorted: changed.filter(({ category }) => category === null).map(({ id }) => id)
  }
}

// Enough to tell a common kind of entry from a pair that happens to be alike.
const CROWD = 10

/**
 * The unsure entry with the most others like it, since picking that one
 * teaches the most. `left` counts every unsure entry, skipped ones too.
 */
export async function nextToReview(
  db: DatabaseSync,
  embed: Embed,
  skipped: number[]
): Promise<Review> {
  const unsure = waitingToSort(db).filter(({ sorted_by }) => sorted_by === 'guess')
  const open = unsure.filter(({ id }) => !skipped.includes(id))
  // With the model off, the newest entry comes first.
  const vectors = await embed(open.map(({ text }) => sameThing(text))).catch(() => [])
  const crowds = vectors.map((vector) =>
    vectors
      .map((other) => closeness(vector, other))
      .sort((a, b) => b - a)
      .slice(0, CROWD)
      .reduce((a, b) => a + b, 0)
  )
  const next = open[Math.max(0, crowds.indexOf(Math.max(...crowds)))]
  return {
    entry: next
      ? { id: next.id, date: next.date, text: next.text, category: next.category, unsure: true }
      : null,
    left: unsure.length
  }
}
