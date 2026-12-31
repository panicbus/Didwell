import { useEffect, useRef, useState } from 'react'
import { CATEGORIES, type Category, type ListedCategory } from '../../core/categories.ts'
import { SHORTCUTS } from '../../core/dailies.ts'
import { Categories } from './categories.ts'
import { Glass } from './Category.tsx'
import { PickedWindow } from './Fanlight.tsx'
import styles from './SetupScreen.module.css'

const EXAMPLES: Record<ListedCategory, string> = {
  Exercise: 'Runs, gym, stretching',
  'Self-care': 'Meditation, journaling',
  Reading: 'Books, articles, comics',
  Coding: 'Apps, websites, bug fixes',
  'Misc computer': 'Email, files, updates',
  'Job search': 'Applications, interviews',
  Consulting: 'Advice, client meetings',
  Freelance: 'Paid projects, invoices',
  Posting: 'Social posts, blog',
  Home: 'Cooking, cleaning',
  Errands: 'Shopping, returns, car',
  Appointment: 'Doctor, dentist, haircut',
  People: 'Friends, family, calls',
  Volunteer: 'Helping out, donating',
  Kids: 'School, play, bedtime'
}

/** What is on offer, typed ones last, and what is picked, in the order it was. */
interface Choice {
  offered: string[]
  picked: string[]
}

const toggle = ({ offered, picked }: Choice, name: string): Choice => ({
  offered,
  picked: picked.includes(name) ? picked.filter((other) => other !== name) : [...picked, name]
})

/** Picks what was typed. Typing a name that is on offer picks that one. */
function withTyped({ offered, picked }: Choice, typed: string): Choice {
  const words = typed.trim()
  if (!words) return { offered, picked }
  const known = offered.find((name) => name.toLowerCase() === words.toLowerCase())
  const name = known ?? words
  return {
    offered: known ? offered : [...offered, name],
    picked: picked.includes(name) ? picked : [...picked, name]
  }
}

/** Runs once, on a new install: categories first, then the buttons that suit them. */
export function SetupScreen({ onDone }: { onDone: () => Promise<void> }): React.JSX.Element {
  const [step, setStep] = useState<'categories' | 'shortcuts'>('categories')
  const [categories, setCategories] = useState<Choice>({
    offered: [...CATEGORIES],
    picked: ['Exercise', 'Self-care', 'Reading', 'Home', 'Errands', 'People']
  })
  const [shortcuts, setShortcuts] = useState<Choice>({
    offered: Object.keys(SHORTCUTS),
    picked: []
  })
  const [typed, setTyped] = useState('')
  const [error, setError] = useState<string | null>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const list = useRef<HTMLDivElement>(null)

  useEffect(() => {
    title.current?.focus()
    list.current?.scrollTo(0, 0)
  }, [step])

  const first = step === 'categories'
  const choice = first ? categories : shortcuts
  const setChoice = first ? setCategories : setShortcuts
  // A button for a category that is not picked would log something it cannot sort.
  const suits = (name: string): boolean =>
    first || !SHORTCUTS[name] || categories.picked.includes(SHORTCUTS[name])
  const colorOf = (name: string): Category | null => (first ? name : (SHORTCUTS[name] ?? null))

  /** Words still in the field count, so leaving the step never loses them. */
  function takeTyped(): Choice {
    const next = withTyped(choice, typed)
    setChoice(next)
    setTyped('')
    setError(null)
    return next
  }

  async function next(): Promise<void> {
    const { picked } = takeTyped()
    if (first) {
      if (picked.length > 0) setStep('shortcuts')
      else setError('Pick at least one category.')
      return
    }
    try {
      await window.api.saveSetup({
        categories: categories.picked,
        shortcuts: picked.filter(suits)
      })
      await onDone()
    } catch {
      setError('Your picks were not saved. They are still here. Try again.')
    }
  }

  return (
    <Categories value={categories.offered}>
      <main className={styles.page}>
        <div className={styles.intro}>
          <PickedWindow picked={categories.picked} />
          <h1 ref={title} tabIndex={-1}>
            {first ? 'What fills your days?' : 'What do you do often?'}
          </h1>
          <p>
            {first
              ? 'Welcome to Didwell. Pick the categories to sort your days into.'
              : 'Each one you pick becomes a shortcut button, so logging it only takes one click.'}
          </p>
        </div>

        <div ref={list} className={styles.list}>
          <div
            className={styles.choices}
            role="group"
            aria-label={first ? 'Categories' : 'Shortcut buttons'}
          >
            {choice.offered.filter(suits).map((name) => {
              const on = choice.picked.includes(name)
              const example = first && EXAMPLES[name as ListedCategory]
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={on}
                  onClick={() => {
                    setChoice(toggle(choice, name))
                    setError(null)
                  }}
                >
                  <Glass category={colorOf(name)} />
                  <span className={styles.name}>
                    {name}
                    {example && <small>{example}</small>}
                  </span>
                  <svg viewBox="0 0 14 14" aria-hidden="true">
                    <path d={on ? 'M2.5 7.5 5.5 10.5 11.5 4' : 'M7 2.5V11.5M2.5 7H11.5'} />
                  </svg>
                </button>
              )
            })}
            <form
              onSubmit={(event) => {
                event.preventDefault()
                takeTyped()
              }}
            >
              <input
                aria-label={first ? 'Add your own category' : 'Add your own shortcut button'}
                placeholder="Add your own"
                maxLength={24}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
              />
              {typed.trim() && <button type="submit">Add</button>}
            </form>
          </div>
        </div>

        <div className={styles.foot}>
          {error && <p role="alert">{error}</p>}
          {!first && (
            <button
              type="button"
              className={styles.back}
              onClick={() => {
                takeTyped()
                setStep('categories')
              }}
            >
              Back
            </button>
          )}
          <button type="button" className={styles.next} onClick={() => void next()}>
            {first ? 'Continue' : 'Start logging'}
          </button>
        </div>
      </main>
    </Categories>
  )
}
