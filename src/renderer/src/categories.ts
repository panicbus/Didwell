import { createContext } from 'react'
import { CATEGORIES, type Category } from '../../core/categories.ts'

/** The categories in use, picked at setup. */
export const Categories = createContext<readonly Category[]>(CATEGORIES)
