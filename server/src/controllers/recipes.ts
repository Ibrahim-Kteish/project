import db from '../db.ts'
import { normalizeName } from '../normalize.ts'
import { spoonacular, isFixtureMode, SpoonacularError } from '../services/spoonacular.ts'
import { loadMatcherData, evaluateRecipe, rankRecipes, preparePantryItems, ingredientLineStatus, canonicalize } from '../services/matching.ts'
import { loadPreferences, passesDietaryFilters } from '../services/dietary.ts'
import { mealTypesOf } from '../services/mealTypes.ts'
import { offlineRecipeById, offlineRecipes, OFFLINE_NOTICE } from '../services/offlineDataset.ts'
import { detectAttraction, familyRelated } from '../services/attraction.ts'
import { loadRestrictedIds, recipeViolatesRestrictions, restrictionNoticeFor, RESTRICTED_RECIPE_MESSAGE } from '../services/restrictions.ts'
import { respondToServiceError } from '../middleware/respondToServiceError.ts'
import type { Request, Response } from 'express'
import type { RowDataPacket } from 'mysql2'
import type {
  RecipeEvaluation,
  RecipeIngredient,
  RecipeGroup,
  IngredientIdentity,
  QuantityOutcome,
  MatcherData,
  SpoonacularRecipe
} from '../types.ts'

interface PantryQueryRow extends RowDataPacket {
  ingredientId: number
  name: string
  isStaple: number
  quantity: number | null
  unit: string | null
}

async function loadPantryItems(userId: number): Promise<PantryQueryRow[]> {
  const [rows] = await db.query<PantryQueryRow[]>(
    `SELECT p.ingredient_id AS ingredientId, i.name, i.is_staple AS isStaple, p.quantity, p.unit
     FROM pantry_items p
     JOIN ingredients i ON i.id = p.ingredient_id
     WHERE p.user_id = ? AND (p.quantity IS NULL OR p.quantity > 0)`,
    [userId]
  )
  return rows
}

async function loadMatcherForUser(userId: number) {
  const matcherData = await loadMatcherData()
  const pantryRows = await loadPantryItems(userId)
  const pantryItems = preparePantryItems(pantryRows, matcherData)
  const searchIngredientNames = pantryRows
    .filter(row => !row.isStaple)
    .map(row => normalizeName(row.name))
  return { matcherData, pantryItems, searchIngredientNames }
}

function cardFromEvaluation(evaluation: RecipeEvaluation) {
  const recipe = evaluation.recipe
  return {
    id: recipe.id,
    title: recipe.title,
    image: recipe.image ?? null,
    readyInMinutes: typeof recipe.readyInMinutes === 'number' && recipe.readyInMinutes > 0 ? recipe.readyInMinutes : null,
    category: evaluation.category,
    usedCount: evaluation.distinctPantryCount,
    matchPercent: evaluation.matchPercent,
    missingCount: evaluation.missingCount,
    quantitiesUnverified: evaluation.unverifiedRequiredCount > 0,
    missing: evaluation.missing.map(group => ({
      name: group.name,
      note: group.quantity.note ?? null
    })),
    verify: evaluation.uncertain.map(group => ({
      recipeName: group.name,
      pantryName: group.identity.pantryItem?.name ?? null
    })),
    substitutions: evaluation.substitutions.map(group => ({
      recipeName: group.name,
      pantryName: group.identity.pantryItem?.name ?? null,
      note: group.identity.note
    })),
    mealTypes: mealTypesOf(recipe)
  }
}

function buildDiscoverPayload(
  evaluations: RecipeEvaluation[],
  matcherData: MatcherData,
  { attraction, strict, offline, restrictionNotice }: { attraction: string | null; strict: boolean; offline: boolean; restrictionNotice: string | null }
) {
  let featured = evaluations
  let alsoUses: RecipeEvaluation[] = []
  if (attraction) {
    featured = []
    alsoUses = []
    for (const evaluation of evaluations) {
      const detection = detectAttraction(evaluation, attraction, matcherData)
      if (!detection.presence) continue
      ;(detection.featuring ? featured : alsoUses).push(evaluation)
    }
  }
  return {
    recipes: rankRecipes(featured).map(cardFromEvaluation),
    alsoUses: strict ? [] : rankRecipes(alsoUses).map(cardFromEvaluation),
    pantryEmpty: false,
    fixtureMode: isFixtureMode(),
    offline,
    notice: offline ? OFFLINE_NOTICE : null,
    restrictionNotice,
    attraction,
    strict
  }
}

const nutrientFields: Record<string, string> = {
  calories: 'Calories',
  protein: 'Protein',
  carbohydrates: 'Carbohydrates',
  fat: 'Fat',
  fiber: 'Fiber'
}

function nutritionSummary(recipe: SpoonacularRecipe) {
  const nutrients = recipe.nutrition?.nutrients
  if (!Array.isArray(nutrients)) {
    return null
  }
  const summary: Record<string, { amount: number; unit: string }> = {}
  for (const [field, displayName] of Object.entries(nutrientFields)) {
    const found = nutrients.find(nutrient => nutrient.name === displayName)
    if (found) {
      summary[field] = { amount: found.amount, unit: found.unit }
    }
  }
  return Object.keys(summary).length > 0 ? summary : null
}

function extractInstructions(recipe: SpoonacularRecipe) {
  const blocks = Array.isArray(recipe.analyzedInstructions) ? recipe.analyzedInstructions : []
  const steps = blocks
    .flatMap(block => (Array.isArray(block?.steps) ? block.steps : []))
    .map((entry, index) => ({ number: index + 1, text: entry.step ?? '' }))
    .filter(step => step.text)
  if (steps.length > 0) {
    return { instructions: steps, instructionsText: null }
  }
  const raw =
    typeof recipe.instructions === 'string'
      ? recipe.instructions
          .replace(/<[^>]+>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
      : ''
  return { instructions: [], instructionsText: raw || null }
}

function canonicalizeGroup(item: RecipeIngredient, evaluation: RecipeEvaluation): { group: Pick<RecipeGroup, 'identity' | 'quantity'> } {
  let matched: Pick<RecipeGroup, 'identity' | 'quantity'> | null = null
  for (const group of evaluation.groups) {
    if (group.entries.some(entry => entry.ingredient === item) || group.optional.includes(item)) {
      matched = group
      break
    }
    if (group.name === item.name) {
      matched = matched ?? group
    }
  }
  const fallback = {
    identity: {
      tier: 5,
      note: null,
      pantryItem: null
    } as IngredientIdentity,
    quantity: {
      state: 'missing',
      note: null
    } as QuantityOutcome
  }
  return { group: matched ?? fallback }
}

function detailFromEvaluation(evaluation: RecipeEvaluation) {
  const recipe = evaluation.recipe
  const ingredients = (recipe.extendedIngredients ?? []).map(item => {
    const optional = Array.isArray(item.meta) && item.meta.includes('optional')
    const row = canonicalizeGroup(item, evaluation)
    return {
      name: item.name,
      original: item.original ?? null,
      amount: item.amount ?? null,
      unit: item.unit || null,
      metric: {
        amount: item.measures?.metric?.amount ?? null,
        unit: item.measures?.metric?.unitShort || null
      },
      status: ingredientLineStatus(row.group, optional),
      quantityState: row.group.quantity.state,
      note: row.group.identity.note ?? row.group.quantity.note ?? null
    }
  })
  return {
    id: recipe.id,
    title: recipe.title,
    image: recipe.image ?? null,
    readyInMinutes: recipe.readyInMinutes ?? null,
    servings: recipe.servings ?? null,
    sourceUrl: recipe.sourceUrl ?? null,
    diets: {
      vegetarian: Boolean(recipe.vegetarian),
      vegan: Boolean(recipe.vegan),
      glutenFree: Boolean(recipe.glutenFree),
      dairyFree: Boolean(recipe.dairyFree)
    },
    category: evaluation.category,
    quantitiesUnverified: evaluation.unverifiedRequiredCount > 0,
    missing: evaluation.missing.map(group => ({
      name: group.name,
      note: group.quantity.note ?? null
    })),
    verify: evaluation.uncertain.map(group => ({
      recipeName: group.name,
      pantryName: group.identity.pantryItem?.name ?? null
    })),
    substitutions: evaluation.substitutions.map(group => ({
      recipeName: group.name,
      pantryName: group.identity.pantryItem?.name ?? null,
      note: group.identity.note
    })),
    ingredients,
    nutrition: nutritionSummary(recipe),
    ...extractInstructions(recipe)
  }
}

export async function discover(req: Request, res: Response) {
  const { matcherData, pantryItems, searchIngredientNames } = await loadMatcherForUser(
    req.authUser.id
  )
  if (searchIngredientNames.length === 0) {
    return res.json({
      recipes: [],
      alsoUses: [],
      pantryEmpty: true,
      fixtureMode: isFixtureMode(),
      attraction: null,
      strict: false,
      restrictionNotice: null
    })
  }
  const attractionRaw = normalizeName(String(req.query.mainAttraction ?? '').trim())
  const strict = req.query.strict === '1' || req.query.strict === 'true'
  let attraction: string | null = null
  if (attractionRaw) {
    const attractionRow = canonicalize(attractionRaw, matcherData)
    const owned = pantryItems.some(item => {
      if (attractionRow && item.canonical) {
        return familyRelated(item.canonical, attractionRow, matcherData)
      }
      return item.name === attractionRaw
    })
    if (!owned) {
      return res.status(400).json({ error: 'Pick an ingredient that is in your pantry' })
    }
    attraction = attractionRaw
  }
  try {
    const searchResults = await spoonacular.searchByIngredients(searchIngredientNames)
    const ids = searchResults.map(result => result.id)
    if (ids.length === 0) {
      return res.json({
        recipes: [],
        alsoUses: [],
        pantryEmpty: false,
        fixtureMode: isFixtureMode(),
        offline: false,
        notice: null,
        attraction,
        strict
      })
    }
    const recipes = await spoonacular.getInformationBulk(ids)
    const preferences = await loadPreferences(req.authUser.id)
    const restrictedIds = await loadRestrictedIds(matcherData)
    const allEvaluations = recipes.map(recipe => evaluateRecipe(recipe, pantryItems, matcherData))
    const evaluations = allEvaluations.filter(
      evaluation =>
        !recipeViolatesRestrictions(evaluation.recipe, matcherData, restrictedIds) &&
        passesDietaryFilters(evaluation.recipe, preferences, matcherData)
    )
    res.json(
      buildDiscoverPayload(evaluations, matcherData, {
        attraction,
        strict,
        offline: false,
        restrictionNotice: restrictionNoticeFor(allEvaluations.length, evaluations.length)
      })
    )
  } catch (err) {
    if (err instanceof SpoonacularError) {
      const preferences = await loadPreferences(req.authUser.id)
      const restrictedIds = await loadRestrictedIds(matcherData)
      const allEvaluations = offlineRecipes.map(recipe => evaluateRecipe(recipe, pantryItems, matcherData))
      const evaluations = allEvaluations.filter(
        evaluation =>
          !recipeViolatesRestrictions(evaluation.recipe, matcherData, restrictedIds) &&
          passesDietaryFilters(evaluation.recipe, preferences, matcherData)
      )
      res.json(
        buildDiscoverPayload(evaluations, matcherData, {
          attraction,
          strict,
          offline: true,
          restrictionNotice: restrictionNoticeFor(allEvaluations.length, evaluations.length)
        })
      )
      return
    }
    respondToServiceError(res, err)
  }
}

export async function detail(req: Request, res: Response) {
  const recipeId = Number(req.params.id)
  const { matcherData, pantryItems } = await loadMatcherForUser(req.authUser.id)
  // F3: a favourited recipe opens from the user's own stored snapshot first —
  // zero recipe-service calls, even when the service is reachable. The F2
  // restriction policy is still evaluated against the snapshot data, so a
  // globally restricted recipe can never bypass it through a snapshot.
  const [favouriteRows] = await db.query<RowDataPacket[]>(
    'SELECT snapshot FROM favourites WHERE user_id = ? AND spoonacular_id = ?',
    [req.authUser.id, recipeId]
  )
  const snapshot = parseSnapshot(favouriteRows[0]?.snapshot)
  if (snapshot) {
    if (await recipeIsRestricted(snapshot, matcherData)) {
      return res.status(403).json({ error: RESTRICTED_RECIPE_MESSAGE, restricted: true })
    }
    const evaluation = evaluateRecipe(snapshot, pantryItems, matcherData)
    return res.json({ recipe: detailFromEvaluation(evaluation), offline: false, snapshot: true })
  }
  try {
    const recipe = await spoonacular.getInformation(recipeId)
    if (await recipeIsRestricted(recipe, matcherData)) {
      return res.status(403).json({ error: RESTRICTED_RECIPE_MESSAGE, restricted: true })
    }
    const evaluation = evaluateRecipe(recipe, pantryItems, matcherData)
    res.json({ recipe: detailFromEvaluation(evaluation), offline: false })
  } catch (err) {
    const offlineRecipe = err instanceof SpoonacularError ? offlineRecipeById(recipeId) : null
    if (offlineRecipe) {
      if (await recipeIsRestricted(offlineRecipe, matcherData)) {
        return res.status(403).json({ error: RESTRICTED_RECIPE_MESSAGE, restricted: true })
      }
      const evaluation = evaluateRecipe(offlineRecipe, pantryItems, matcherData)
      res.json({ recipe: detailFromEvaluation(evaluation), offline: true, notice: OFFLINE_NOTICE })
      return
    }
    respondToServiceError(res, err)
  }
}

async function recipeIsRestricted(recipe: SpoonacularRecipe, matcherData: MatcherData): Promise<boolean> {
  const restrictedIds = await loadRestrictedIds(matcherData)
  return recipeViolatesRestrictions(recipe, matcherData, restrictedIds)
}

// mysql2 returns the MariaDB JSON column (LONGTEXT underneath) as a string;
// accept that shape, an already-parsed object, or nothing at all. Invalid or
// unusable payloads fall back to the regular detail path instead of failing.
function parseSnapshot(value: unknown): SpoonacularRecipe | null {
  if (typeof value !== 'string' && typeof value !== 'object') {
    return null
  }
  let parsed: unknown = value
  if (typeof value === 'string') {
    try {
      parsed = JSON.parse(value)
    } catch {
      return null
    }
  }
  if (
    typeof parsed !== 'object' ||
    parsed === null ||
    typeof (parsed as SpoonacularRecipe).id !== 'number' ||
    typeof (parsed as SpoonacularRecipe).title !== 'string'
  ) {
    return null
  }
  return parsed as SpoonacularRecipe
}
