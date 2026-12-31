import type { Activity, DaySummary } from '../../preload/api.ts'
import styles from './Day.module.css'
import { Entry } from './Entry.tsx'
import { formatDay } from './format.ts'

export type Changes = (
  activity: Pick<Activity, 'id'>
) => Pick<React.ComponentProps<typeof Entry>, 'onEdit' | 'onSort'>

/** An earlier day in its own box. */
export function Day({
  day,
  changes,
  id
}: {
  day: DaySummary
  changes: Changes
  id?: string
}): React.JSX.Element {
  const name = formatDay(day.date)
  return (
    <section className={styles.day} aria-label={name}>
      <h3 id={id} className={styles.name}>
        {name}
      </h3>
      <ul className={styles.list}>
        {day.activities.map((activity) => (
          <Entry key={activity.id} activity={activity} {...changes(activity)} />
        ))}
      </ul>
    </section>
  )
}
