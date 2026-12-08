import db from '../db.ts'
import { canonicalize } from './matching.ts'
import { ancestors } from './attraction.ts'
import type { MatcherData, SpoonacularRecipe } from '../types.ts'
import type { RowDataPacket } from 'mysql2'

const dietFlags: Record<string, 'vegetarian' | 'vegan' | 'glutenFree' | 'dairyFree'> = {
  vegetarian: 'vegetarian',
  vegan: 'vegan',
  gluten_free: 'glutenFree',
  dairy_free: 'dairyFree'
}

export const ALLOWED_DIETS = Object.keys(dietFlags)

interface DietRow extends RowDataPacket {
  diet: string
}

interface ExclusionRow extends RowDataPacket {
  ingredientId: number
  name: string
}

export async function loadPreferences(
  userId: number
): Promise<{ diets: string[]; exclusions: { ingredientId: number; name: string }[] }> {
  const [dietRows] = await db.query<DietRow[]>('SELECT diet FROM user_diets WHERE user_id = ?', [userId])
  const [exclusionRows] = await db.query<ExclusionRow[]>(
    `SELECT e.ingredient_id AS ingredientId, i.name
     FROM user_exclusions e
     JOIN ingredients i ON i.id = e.ingredient_id
     WHERE e.user_id = ?`,
    [userId]
  )
  return {
    diets: dietRows.map(row => row.diet),
    exclusions: exclusionRows.map(row => ({ ingredientId: row.ingredientId, name: row.name }))
  }
}

export function passesDietaryFilters(
  recipe: SpoonacularRecipe,
  preferences: { diets: string[]; exclusions: { ingredientId: number; name: string }[] },
  matcherData: MatcherData
): boolean {
  for (const diet of preferences.diets) {
    const flag = dietFlags[diet]
    if (flag === undefined || recipe[flag] !== true) {
      return false
    }
  }
  if (preferences.exclusions.length > 0) {
    const excludedIds = new Set(preferences.exclusions.map(row => row.ingredientId))
    for (const ingredient of recipe.extendedIngredients ?? []) {
      const row = canonicalize(ingredient.name, matcherData)
      if (!row) continue
      if (excludedIds.has(row.id)) return false
      for (const ancestorId of ancestors(row.id, matcherData)) {
        if (excludedIds.has(ancestorId)) return false
      }
    }
  }
  return true
}
