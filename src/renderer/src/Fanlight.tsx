import { use } from 'react'
import { FULL_PANES, HUB, INNER_PANES, OUTER_PANES, paleColor, paneColor, WEDGES } from './glass.ts'
import { wasGoodDay, type WeekDay } from './day.ts'
import type { Category } from '../../core/categories.ts'
import { Categories } from './categories.ts'
import { categoryColor } from './glass.ts'
import styles from './Fanlight.module.css'

/** The day's window. One wedge lights for each thing done. */
export function Fanlight({
  count,
  sillRef
}: {
  count: number
  sillRef: React.Ref<SVGPathElement>
}): React.JSX.Element {
  return (
    <svg
      className={wasGoodDay(count) ? `${styles.window} ${styles.lit}` : styles.window}
      viewBox="14 16 372 188"
      aria-hidden="true"
    >
      {WEDGES.map((k) => (
        <g key={k}>
          <path d={OUTER_PANES[k]} fill={k < count ? paneColor(k) : 'var(--glass-off)'} />
          <path d={INNER_PANES[k]} fill={k < count ? paleColor(k) : 'var(--glass-off-pale)'} />
        </g>
      ))}
      <path className={styles.hub} d={HUB} />
      <path ref={sillRef} className={styles.sill} d="M18 196H382" />
    </svg>
  )
}

/** The window at setup. Its panes take the colors of what is picked. */
export function PickedWindow({ picked }: { picked: Category[] }): React.JSX.Element {
  const categories = use(Categories)
  return (
    <svg className={styles.window} viewBox="14 16 372 188" aria-hidden="true">
      {[...OUTER_PANES, ...INNER_PANES].map((pane, k) => {
        const unlit = k < OUTER_PANES.length ? 'var(--glass-off)' : 'var(--glass-off-pale)'
        return (
          <path key={k} d={pane} fill={picked[k] ? categoryColor(picked[k], categories) : unlit} />
        )
      })}
      <path className={styles.hub} d={HUB} />
      <path className={styles.sill} d="M18 196H382" />
    </svg>
  )
}

/** A day at a glance. With a category, its panes all take that color. */
export function SmallWindow({
  count,
  category = null
}: {
  count: number
  category?: Category | null
}): React.JSX.Element {
  const categories = use(Categories)
  return (
    <svg className={styles.small} viewBox="20 16 360 188" aria-hidden="true">
      {WEDGES.map((k) => {
        const lit = category ? categoryColor(category, categories) : paneColor(k)
        return <path key={k} d={FULL_PANES[k]} fill={k < count ? lit : 'var(--glass-off)'} />
      })}
      <path d={HUB} fill={wasGoodDay(count) ? 'var(--accent)' : 'var(--glass-off)'} />
    </svg>
  )
}

/** One small window for each of the last seven days. */
export function Week({ days }: { days: WeekDay[] }): React.JSX.Element {
  return (
    <ul className={styles.week}>
      {days.map((day, i) => (
        <li key={day.date} className={i === days.length - 1 ? styles.today : undefined}>
          <SmallWindow count={day.count} />
          <span>{day.name}</span>
          <span className={styles.hidden}>{day.count} done</span>
        </li>
      ))}
    </ul>
  )
}
