import { useEffect, useMemo, useRef, useState } from 'react'
import type { Category } from '../../core/categories.ts'
import type { DaySummary } from '../../preload/api.ts'
import { CategoryButtons } from './Category.tsx'
import { Day, type Changes } from './Day.tsx'
import styles from './Find.module.css'
import { Nav, type Screen } from './Nav.tsx'
import nav from './Nav.module.css'
import screen from './Screen.module.css'
import { countAll, listText, search, wordsOf } from './stats.ts'
import { ToTop } from './ToTop.tsx'

/** Searches everything in the log. Days run from newest to oldest. */
export function Find({
  days,
  changes,
  error,
  today,
  onGo
}: {
  days: DaySummary[]
  changes: Changes
  error: string | null
  today: string
  onGo: (screen: Screen) => void
}): React.JSX.Element {
  const [typed, setTyped] = useState('')
  const [category, setCategory] = useState<Category | null>(null)
  const [copied, setCopied] = useState<string | null>(null)
  const page = useRef<HTMLDivElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const lists = useMemo(() => [page], [])

  const found = useMemo(() => search(days, typed, category), [days, typed, category])
  const count = countAll(found)
  const text = listText(found)

  useEffect(() => {
    if (results.current) markWords(results.current, wordsOf(typed))
    return () => void CSS.highlights.delete('found')
  }, [found, typed])

  return (
    <div ref={page} className={screen.screen}>
      <main className={screen.page} aria-label="Find">
        <Nav
          on="Find"
          count={days.find(({ date }) => date === today)?.activities.length ?? 0}
          onGo={onGo}
        />
        <h1>Find</h1>
        <div className={styles.columns}>
          <div className={styles.search}>
            <input
              autoFocus
              type="search"
              aria-label="Search everything you did"
              placeholder="Search everything you did"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
            />
            <div role="group" aria-label="Category">
              <CategoryButtons
                chosen={category}
                onPick={(name) => setCategory(name === category ? null : name)}
              />
            </div>
          </div>
          <div>
            <div className={styles.bar}>
              <h2 aria-live="polite">
                {count === 0
                  ? 'Nothing matches'
                  : `${count} ${count === 1 ? 'thing' : 'things'} on ${found.length} ${found.length === 1 ? 'day' : 'days'}`}
              </h2>
              {count > 0 && (
                <button
                  type="button"
                  className={nav.square}
                  onClick={() =>
                    void navigator.clipboard.writeText(text).then(() => setCopied(text))
                  }
                >
                  {copied === text ? 'Copied' : 'Copy list'}
                </button>
              )}
            </div>
            {error && (
              <p className={styles.error} role="alert">
                {error}
              </p>
            )}
            <div ref={results}>
              {found.map((day) => (
                <Day key={day.date} day={day} changes={changes} />
              ))}
            </div>
          </div>
        </div>
      </main>
      <ToTop lists={lists} />
    </div>
  )
}

/** Lights up the words that were searched for. base.css has the color. */
function markWords(list: HTMLElement, words: string[]): void {
  const ranges: globalThis.Range[] = []
  for (const entry of list.querySelectorAll('li [role=button]')) {
    const walker = document.createTreeWalker(entry, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent!.toLowerCase()
      for (const word of words) {
        for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + word.length)) {
          const range = document.createRange()
          range.setStart(walker.currentNode, at)
          range.setEnd(walker.currentNode, at + word.length)
          ranges.push(range)
        }
      }
    }
  }
  CSS.highlights.set('found', new Highlight(...ranges))
}
