export interface User {
  id: number
  username: string
  role: 'user' | 'admin'
}

export interface AdminUser {
  id: number
  username: string
  isAdmin: number
  bannedAt: string | null
  createdAt: string
}

export interface AdminStats {
  users: number
  ingredients: number
  pantryItems: number
  favourites: number
  admins: number
}

export type RestrictionKind = 'ingredient' | 'family' | 'group'

export interface AdminRestriction {
  kind: RestrictionKind
  targetId: number
  name: string
  coverage: number
  createdAt: string
}

export interface AdminGroupInfo {
  id: number
  name: string
  tier: number
  members: number
}

export type CreateRestrictionBody =
  | { kind: 'ingredient' | 'family'; ingredientId: number }
  | { kind: 'group'; groupId: number }

export interface SimpleIngredient {
  id: number
  name: string
  isStaple: number
}

export interface PantryItem {
  id: number
  ingredientId: number
  name: string
  isStaple: number
  quantity: number | null
  unit: string | null
}

export interface IngredientSuggestion {
  id: number
  name: string
}

export interface FuzzySuggestion {
  id: number
  name: string
  distance: number
}

export interface CatalogSearch {
  match: IngredientSuggestion | null
  suggestions: IngredientSuggestion[]
  fuzzy: FuzzySuggestion[]
}

export interface UpdatePantryBody {
  quantity?: number | null
  unit?: string | null
  mode?: 'add'
}

export interface RecipeIssueGroup {
  name: string
  note?: string | null
}

export interface VerifyGroup {
  recipeName: string
  pantryName: string | null
}

export interface SubstitutionGroup {
  recipeName: string
  pantryName: string | null
  note?: string | null
}

export type RecipeCategory = 'ready' | 'almost-ready' | 'missing-essentials'

export interface RecipeCard {
  id: number
  title: string
  image: string | null
  readyInMinutes: number | null
  category: RecipeCategory
  usedCount: number
  matchPercent: number
  missingCount: number
  quantitiesUnverified: boolean
  missing: RecipeIssueGroup[]
  verify: VerifyGroup[]
  substitutions: SubstitutionGroup[]
  mealTypes: string[]
}

export type IngredientStatus = 'have' | 'substituted' | 'uncertain' | 'missing' | 'optional'

export type QuantityState = 'sufficient' | 'insufficient' | 'unverified' | 'missing'

export interface DiscoverResponse {
  recipes: RecipeCard[]
  alsoUses: RecipeCard[]
  pantryEmpty: boolean
  fixtureMode: boolean
  offline: boolean
  notice: string | null
  attraction: string | null
  strict: boolean
  restrictionNotice: string | null
}

export interface FavouriteRecipe {
  id: number
  title: string
  imageUrl: string | null
  savedAt: string
  hasSnapshot: boolean
}

export interface Preferences {
  diets: string[]
  exclusions: { ingredientId: number; name: string }[]
  allowedDiets: string[]
}

export interface DetailIngredient {
  name: string
  original: string | null
  amount: number | null
  unit: string | null
  metric: { amount: number | null; unit: string | null }
  status: IngredientStatus
  quantityState: QuantityState
  note: string | null
}

export interface NutritionValue {
  amount: number
  unit: string
}

export interface RecipeDetail {
  id: number
  title: string
  image: string | null
  readyInMinutes: number | null
  servings: number | null
  sourceUrl: string | null
  diets: {
    vegetarian: boolean
    vegan: boolean
    glutenFree: boolean
    dairyFree: boolean
  }
  category: RecipeCategory
  quantitiesUnverified: boolean
  missing: RecipeIssueGroup[]
  verify: VerifyGroup[]
  substitutions: SubstitutionGroup[]
  ingredients: DetailIngredient[]
  nutrition: Record<string, NutritionValue> | null
  instructions: { number: number; text: string }[]
  instructionsText: string | null
}
