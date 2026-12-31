import styles from './Nav.module.css'

const SCREENS = ['Today', 'Look back', 'Find'] as const
export type Screen = (typeof SCREENS)[number]

export function Nav({
  on,
  onGo
}: {
  on: Screen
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
          {name}
        </button>
      ))}
    </nav>
  )
}
