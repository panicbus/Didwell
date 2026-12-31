import { use } from 'react'
import type { Category } from '../../core/categories.ts'
import { Categories } from './categories.ts'
import { categoryColor } from './glass.ts'
import styles from './Category.module.css'

/** A small square of the category's glass. Dashed when it is a guess. */
export function Glass({
  category,
  unsure = false
}: {
  category: Category | null
  unsure?: boolean
}): React.JSX.Element {
  const categories = use(Categories)
  const color = category ? categoryColor(category, categories) : 'var(--lead)'
  const filled = category && !unsure
  return (
    <span
      className={unsure ? `${styles.glass} ${styles.unsure}` : styles.glass}
      style={filled ? { background: color, borderColor: color } : { borderColor: color }}
    />
  )
}

export function CategoryButtons({
  chosen,
  onPick
}: {
  chosen: Category | null
  onPick: (category: Category) => void
}): React.JSX.Element {
  return (
    <div className={styles.buttons}>
      {use(Categories).map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={name === chosen}
          onClick={() => onPick(name)}
        >
          <Glass category={name} />
          {name}
        </button>
      ))}
    </div>
  )
}
