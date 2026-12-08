export interface RecipeMeasureInfo {
  amount: number
  unitShort: string
}

export interface RecipeIngredient {
  name: string
  original?: string
  amount?: number
  unit?: string
  meta?: (string | number)[]
  measures?: { metric?: RecipeMeasureInfo }
}

export interface SpoonacularRecipe {
  id: number
  title: string
  image?: string | null
  readyInMinutes?: number
  servings?: number
  sourceUrl?: string | null
  vegetarian?: boolean
  vegan?: boolean
  glutenFree?: boolean
  dairyFree?: boolean
  dishTypes?: string[]
  extendedIngredients?: RecipeIngredient[]
  analyzedInstructions?: { name?: string; steps?: { number?: number; step?: string }[] }[]
  instructions?: string | null
  nutrition?: { nutrients?: { name: string; amount: number; unit: string }[] }
}

export interface SearchCandidate {
  id: number
}

export interface Ingredient {
  id: number
  name: string
  parentId: number | null
}

export interface GroupRelation {
  tier: number
  groupName: string | null
}

export interface SubstitutionRule {
  level: number
  note: string | null
}

export interface MatcherData {
  byName: Map<string, Ingredient>
  byId: Map<number, Ingredient>
  aliasToId: Map<string, number>
  groupRelations: Map<string, GroupRelation>
  substitutionMap: Map<string, SubstitutionRule>
  ancestry: Map<number, Set<number>>
}

export interface PantryStock {
  ingredientId: number
  name: string
  canonical: Ingredient | null
  quantity: number | null
  unit: string | null
}

export type IdentityTier = 1 | 2 | 3 | 4 | 5

export interface IdentityOutcome {
  tier: number
  note: string | null
  source?: string | null
}

export interface IngredientIdentity extends IdentityOutcome {
  pantryItem: PantryStock | null
}

export type QuantityState = 'missing' | 'insufficient' | 'sufficient' | 'unverified'

export interface QuantityOutcome {
  state: QuantityState
  note?: string | null
}

export interface GroupComparison {
  state: 'known' | 'unverifiable-amounts'
  total: number | null
  dimension?: string
  representativeText: string | null
}

export interface PantryRow {
  ingredientId: number
  name: string
  quantity: number | null
  unit: string | null
}

export interface RecipeGroup {
  name: string
  identity: IngredientIdentity
  entries: { ingredient: RecipeIngredient }[]
  optional: RecipeIngredient[]
  comparison: GroupComparison
  quantity: QuantityOutcome
}

export type RecipeCategory = 'ready' | 'almost-ready' | 'missing-essentials'

export interface RecipeEvaluation {
  recipe: SpoonacularRecipe
  groups: RecipeGroup[]
  requiredGroups: RecipeGroup[]
  optionalGroups: RecipeGroup[]
  category: RecipeCategory
  missing: RecipeGroup[]
  uncertain: RecipeGroup[]
  substitutions: RecipeGroup[]
  unverifiedRequiredCount: number
  distinctPantryCount: number
  confirmedCount: number
  matchPercent: number
  missingCount: number
}
