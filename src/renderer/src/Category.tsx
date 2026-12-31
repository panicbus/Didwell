import { CATEGORIES, type Category } from '../../core/categories.ts'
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
  const color = category ? categoryColor(category) : 'var(--lead)'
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
      {CATEGORIES.map((name) => (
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
