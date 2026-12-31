import { SmallWindow } from './Fanlight.tsx'
import styles from './Nav.module.css'

const SCREENS = ['Today', 'Look back', 'Find'] as const
export type Screen = (typeof SCREENS)[number]

/** Buttons at desktop width. Tabs along the bottom, with icons, at phone width. */
export function Nav({
  on,
  count,
  onGo
}: {
  on: Screen
  /** Things done today, which light the icon for Today. */
  count: number
  onGo: (screen: Screen) => void
}): React.JSX.Element {
  return (
    <nav className={styles.nav} aria-label="Screens">
      {SCREENS.map((name) => (
        <button
          key={name}
          type="button"
          className={styles.square}
          aria-current={name === on ? 'page' : undefined}
          onClick={() => onGo(name)}
        >
          <span className={styles.icon}>
            {name === 'Today' && <SmallWindow count={count} />}
            {name === 'Look back' && (
              <svg viewBox="0 0 26 22" aria-hidden="true">
                <path d="M3 19v-5M8 19V8M13 19v-8M18 19V4M23 19v-9" />
              </svg>
            )}
            {name === 'Find' && (
              <svg viewBox="0 0 26 22" aria-hidden="true">
                <path d="M17.5 9.5a6 6 0 1 1-12 0 6 6 0 0 1 12 0M16 14l5 5" />
              </svg>
            )}
          </span>
          {name}
        </button>
      ))}
    </nav>
  )
}
