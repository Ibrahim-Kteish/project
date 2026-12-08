const MEAL_TYPE_RULES: Record<string, string[]> = {
  breakfast: ['breakfast', 'brunch', 'morning meal'],
  lunch: ['lunch'],
  dinner: ['dinner', 'main course', 'main dish'],
  dessert: ['dessert']
}

export const MEAL_TYPES = ['breakfast', 'lunch', 'dinner', 'dessert']

export function mealTypesOf(recipe: { dishTypes?: string[] }): string[] {
  const dishTypes = Array.isArray(recipe.dishTypes)
    ? recipe.dishTypes.map(tag => String(tag).toLowerCase())
    : []
  if (dishTypes.length === 0) {
    return []
  }
  const matched: string[] = []
  for (const [mealType, names] of Object.entries(MEAL_TYPE_RULES)) {
    if (dishTypes.some(tag => names.includes(tag))) {
      matched.push(mealType)
    }
  }
  return matched
}
