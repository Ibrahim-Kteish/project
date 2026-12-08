import db from '../db.ts'
import { normalizeName } from '../normalize.ts'
import type {
  RecipeEvaluation,
  RecipeCategory,
  RecipeGroup,
  Ingredient,
  MatcherData,
  PantryStock,
  PantryRow,
  QuantityOutcome,
  GroupComparison,
  IngredientIdentity,
} from '../types.ts'
import type { RecipeIngredient, SpoonacularRecipe } from '../types.ts'
import type { RowDataPacket } from 'mysql2'

export const OUTCOME_LABELS: Record<number, string> = {
  1: 'exact',
  2: 'approved-equivalent',
  3: 'practical-substitution',
  4: 'uncertain',
  5: 'missing'
}

export const CATEGORY_ORDER: Record<RecipeCategory, number> = {
  ready: 0,
  'almost-ready': 1,
  'missing-essentials': 2
}

interface IngredientRow extends RowDataPacket {
  id: number
  name: string
  parentId: number | null
}

interface AliasRow extends RowDataPacket {
  alias: string
  ingredientId: number
}

interface MemberPairRow extends RowDataPacket {
  firstId: number
  secondId: number
  tier: number
  groupName: string | null
}

interface SubstitutionRow extends RowDataPacket {
  requiredId: number
  substituteId: number
  level: number
  note: string | null
}

export async function loadMatcherData(): Promise<MatcherData> {
  const [ingredientRows] = await db.query<IngredientRow[]>(
    'SELECT id, name, parent_id AS parentId FROM ingredients'
  )
  const [aliasRows] = await db.query<AliasRow[]>(
    'SELECT a.alias, i.id AS ingredientId FROM ingredient_aliases a JOIN ingredients i ON i.id = a.ingredient_id'
  )
  const [groupRows] = await db.query<MemberPairRow[]>(
    `SELECT gm1.ingredient_id AS firstId, gm2.ingredient_id AS secondId, g.tier, g.name AS groupName
     FROM ingredient_group_members gm1
     JOIN ingredient_group_members gm2 ON gm1.group_id = gm2.group_id AND gm1.ingredient_id <> gm2.ingredient_id
     JOIN ingredient_groups g ON g.id = gm1.group_id`
  )
  const [substitutionRows] = await db.query<SubstitutionRow[]>(
    'SELECT required_ingredient_id AS requiredId, substitute_ingredient_id AS substituteId, level, note FROM substitutions'
  )

  const byName = new Map<string, Ingredient>()
  const byId = new Map<number, Ingredient>()
  const aliasToId = new Map<string, number>()
  for (const row of ingredientRows) {
    const normalized = normalizeName(row.name)
    byName.set(normalized, row)
    byId.set(row.id, row)
  }
  for (const row of aliasRows) {
    const alias = normalizeName(row.alias)
    if (!byName.has(alias) && !aliasToId.has(alias)) {
      aliasToId.set(alias, row.ingredientId)
    }
  }

  const groupRelations = new Map<string, GroupRelationLocal>()
  for (const row of groupRows) {
    const key = pairKey(row.firstId, row.secondId)
    const current = groupRelations.get(key)
    const shouldSet =
      !current ||
      row.tier < current.tier ||
      (row.tier === current.tier &&
        (current.groupName === null ||
          (row.groupName !== null && row.groupName < current.groupName)))
    if (shouldSet) {
      groupRelations.set(key, { tier: row.tier, groupName: row.groupName })
    }
  }
  const substitutionMap = new Map<string, { level: number; note: string | null }>()
  for (const row of substitutionRows) {
    substitutionMap.set(
      `${row.requiredId}/${row.substituteId}`,
      { level: row.level, note: row.note }
    )
  }

  const matcherData: MatcherData = {
    byName,
    byId,
    aliasToId,
    groupRelations,
    substitutionMap,
    ancestry: new Map()
  }
  return matcherData
}

type GroupRelationLocal = { tier: number; groupName: string | null }

function pairKey(firstId: number, secondId: number): string {
  return firstId < secondId ? `${firstId}|${secondId}` : `${secondId}|${firstId}`
}

export function canonicalize(name: string, matcherData: MatcherData): Ingredient | null {
  const normalized = normalizeName(name)
  if (!normalized) return null
  return matcherData.byName.get(normalized) ?? resolveAlias(normalized, matcherData)
}

function resolveAlias(normalized: string, matcherData: MatcherData): Ingredient | null {
  const ingredientId = matcherData.aliasToId.get(normalized)
  return ingredientId === undefined ? null : matcherData.byId.get(ingredientId) ?? null
}

function ancestorChain(id: number, matcherData: MatcherData): Set<number> {
  const cached = matcherData.ancestry.get(id)
  if (cached) return cached
  const chain = new Set<number>()
  let current = id
  for (let depth = 0; depth < 8; depth += 1) {
    const row = matcherData.byId.get(current)
    if (!row || row.parentId === null) break
    chain.add(row.parentId)
    current = row.parentId
  }
  matcherData.ancestry.set(id, chain)
  return chain
}

function tokenSubsetCandidate(recipeName: string, pantryName: string): boolean {
  const recipeTokens = new Set(normalizeName(recipeName).split(' '))
  const pantryTokens = new Set(normalizeName(pantryName).split(' '))
  const subset = (smaller: Set<string>, larger: Set<string>) =>
    [...smaller].every(token => larger.has(token))
  if (recipeTokens.size === 0 || pantryTokens.size === 0) return false
  return (
    (recipeTokens.size < pantryTokens.size && subset(recipeTokens, pantryTokens)) ||
    (pantryTokens.size < recipeTokens.size && subset(pantryTokens, recipeTokens))
  )
}

export function identityOutcome(
  recipeName: string,
  pantryItem: PantryStock,
  matcherData: MatcherData
): { tier: number; note: string | null; source: string | null } {
  const recipeRow = canonicalize(recipeName, matcherData)
  const pantryRow = pantryItem.canonical

  if (recipeRow && pantryRow) {
    if (recipeRow.id === pantryRow.id) {
      return { tier: 1, note: null, source: 'exact' }
    }
    const substitution = matcherData.substitutionMap.get(`${recipeRow.id}/${pantryRow.id}`)
    if (substitution) {
      return {
        tier: substitution.level + 1,
        note: substitution.note,
        source: substitution.level === 1 ? 'curated-equivalent' : 'curated-substitution'
      }
    }
    const relation = matcherData.groupRelations.get(pairKey(recipeRow.id, pantryRow.id))
    if (relation) {
      return {
        tier: relation.tier + 1,
        note: relation.groupName,
        source: 'compatibility-group'
      }
    }
    const recipeAncestors = ancestorChain(recipeRow.id, matcherData)
    const pantryAncestors = ancestorChain(pantryRow.id, matcherData)
    const familyRelated =
      recipeAncestors.has(pantryRow.id) ||
      pantryAncestors.has(recipeRow.id) ||
      [...recipeAncestors].some(id => pantryAncestors.has(id))
    if (familyRelated) {
      return { tier: 4, note: 'same ingredient family', source: 'family-candidate' }
    }
    return { tier: 5, note: null, source: 'no-catalog-relation' }
  }

  if (tokenSubsetCandidate(recipeName, pantryItem.name)) {
    return { tier: 4, note: 'partial name match', source: 'token-candidate' }
  }
  return { tier: 5, note: null, source: 'no-catalog-relation' }
}

interface UnitInfo {
  dimension: string | null
  factor: number
  name: string
}

function unitInfo(unit: string | null): UnitInfo {
  const cleaned = normalizeName(unit)
  if (!cleaned) return { dimension: null, factor: 1, name: '' }
  if (cleaned === 'g') return { dimension: 'mass', factor: 1, name: 'g' }
  if (cleaned === 'kg') return { dimension: 'mass', factor: 1000, name: 'kg' }
  if (cleaned === 'ml') return { dimension: 'volume', factor: 1, name: 'ml' }
  if (cleaned === 'l') return { dimension: 'volume', factor: 1000, name: 'l' }
  return { dimension: null, factor: 1, name: cleaned }
}

function recipeAmountInfo(entry: RecipeIngredient): { amount: number; unit: string } | null {
  const metric = entry.measures?.metric
  if (metric && typeof metric.amount === 'number' && metric.unitShort) {
    return { amount: metric.amount, unit: metric.unitShort }
  }
  if (typeof entry.amount === 'number') {
    return { amount: entry.amount, unit: entry.unit ?? '' }
  }
  return null
}

function chooseBestIdentity(
  recipeName: string,
  pantryItems: PantryStock[],
  matcherData: MatcherData
): IngredientIdentity {
  let best: IngredientIdentity = { tier: 5, note: null, source: null, pantryItem: null }
  for (const pantryItem of pantryItems) {
    const outcome = identityOutcome(recipeName, pantryItem, matcherData)
    if (outcome.tier < best.tier) {
      best = { ...outcome, pantryItem }
      if (best.tier === 1) break
    }
  }
  return best
}

function compareGroupQuantity(group: RecipeGroup): GroupComparison {
  const knownAmounts = group.entries
    .map(entry => recipeAmountInfo(entry.ingredient))
    .filter(info => info !== null)
  const hasUnknownEntry = knownAmounts.length < group.entries.length
  const dimensions = new Set(
    knownAmounts.map(info => {
      const info2 = unitInfo(info.unit)
      return info2.dimension ?? `raw:${info2.name}`
    })
  )
  const totals = new Map<string, number>()
  for (const info of knownAmounts) {
    const info2 = unitInfo(info.unit)
    const key = info2.dimension ?? `raw:${info2.name}`
    totals.set(key, (totals.get(key) ?? 0) + info.amount * info2.factor)
  }
  if (knownAmounts.length === 0 || hasUnknownEntry || dimensions.size > 1) {
    return { state: 'unverifiable-amounts', total: null, representativeText: null }
  }
  const firstEntry = [...totals.entries()][0]
  const representative = knownAmounts[0]
  return {
    state: 'known',
    dimension: firstEntry![0],
    total: firstEntry![1],
    representativeText: `${trimNumber(representative!.amount)} ${representative!.unit}`.trim()
  }
}

function quantityOutcome(group: RecipeGroup): QuantityOutcome {
  const identity = group.identity
  if (identity.tier === 5) {
    return { state: 'missing' }
  }
  if (identity.tier === 4) {
    return { state: 'unverified', note: 'identity uncertain — verify against the recipe' }
  }
  const comparison = group.comparison
  if (comparison.state === 'unverifiable-amounts') {
    return { state: 'unverified', note: 'recipe amounts could not be compared with confidence' }
  }
  const pantryItem = identity.pantryItem
  const pantryQuantity = pantryItem?.quantity
  if (pantryItem === null || pantryQuantity === null || pantryQuantity === undefined) {
    return { state: 'unverified', note: 'no quantity recorded in your pantry' }
  }
  const pantryUnit = unitInfo(pantryItem.unit)
  const requirementDimension = comparison.dimension
  const comparable = pantryUnit.dimension
    ? requirementDimension === pantryUnit.dimension
    : pantryUnit.name !== '' && requirementDimension === `raw:${pantryUnit.name}`
  if (!comparable) {
    return {
      state: 'unverified',
      note: `recipe asks for ${comparison.representativeText} — not comparable with your ${pantryItem.unit ? `${pantryItem.unit} entry` : 'unspecified amount'}`
    }
  }
  const pantryTotal = Number(pantryQuantity) * pantryUnit.factor
  if (pantryTotal + 1e-9 >= (comparison.total ?? 0)) {
    return { state: 'sufficient' }
  }
  const needInPantryUnit = (comparison.total ?? 0) / (pantryUnit.factor || 1)
  return {
    state: 'insufficient',
    note: `need ${trimNumber(needInPantryUnit)} ${pantryUnit.name}, have ${trimNumber(Number(pantryQuantity))} ${pantryUnit.name}`
  }
}

function trimNumber(value: number): number {
  return Math.round(value * 100) / 100
}

function aggregateSharedStocks(requiredGroups: RecipeGroup[]): void {
  const byPantryItem = new Map<number, RecipeGroup[]>()
  for (const group of requiredGroups) {
    const pantryItem = group.identity.pantryItem
    if (!pantryItem || group.identity.tier > 3) continue
    if (!byPantryItem.has(pantryItem.ingredientId)) {
      byPantryItem.set(pantryItem.ingredientId, [])
    }
    byPantryItem.get(pantryItem.ingredientId)!.push(group)
  }
  for (const shared of byPantryItem.values()) {
    if (shared.length >= 2) {
      aggregateSharedGroup(shared)
    }
  }
}

function aggregateSharedGroup(shared: RecipeGroup[]): void {
  const comparisons = shared.map(group => group.comparison)
  if (comparisons.some(item => item.state !== 'known')) {
    for (const group of shared) {
      group.quantity = {
        state: 'unverified',
        note: 'combined with another requirement on the same pantry item, but some recipe amounts cannot be compared'
      }
    }
    return
  }
  const dimensions = new Set(comparisons.map(item => item.dimension))
  if (dimensions.size > 1) {
    for (const group of shared) {
      group.quantity = {
        state: 'unverified',
        note: 'requirements sharing one pantry item use units that cannot be combined'
      }
    }
    return
  }
  const dimension = comparisons[0]?.dimension
  const pantryItem = shared[0]!.identity.pantryItem!
  const pantryUnit = unitInfo(pantryItem.unit)
  const pantryQuantity = pantryItem.quantity
  if (pantryQuantity === null || pantryQuantity === undefined) {
    for (const group of shared) {
      group.quantity = {
        state: 'unverified',
        note: 'combined recipes share one pantry item whose quantity is unknown — check the total yourself'
      }
    }
    return
  }
  const comparable =
    pantryUnit.dimension
      ? dimension === pantryUnit.dimension
      : pantryUnit.name !== '' && dimension === `raw:${pantryUnit.name}`
  if (!comparable) {
    for (const group of shared) {
      group.quantity = {
        state: 'unverified',
        note: 'the pantry entry for this ingredient cannot be compared with the combined recipe demand'
      }
    }
    return
  }
  const pantryTotal = Number(pantryQuantity) * pantryUnit.factor
  const totalDemand = comparisons.reduce((sum, item) => sum + (item.total ?? 0), 0)
  if (pantryTotal + 1e-9 >= totalDemand) {
    for (const group of shared) {
      group.quantity = { state: 'sufficient' }
    }
    return
  }
  const needInPantryUnit = totalDemand / (pantryUnit.factor || 1)
  for (const group of shared) {
    group.quantity = {
      state: 'insufficient',
      note: `combined need ${trimNumber(needInPantryUnit)} ${pantryUnit.name}, have ${trimNumber(Number(pantryItem.quantity))} ${pantryUnit.name}`
    }
  }
}

function groupKey(recipeIngredient: RecipeIngredient, matcherData: MatcherData): string {
  const row = canonicalize(recipeIngredient.name, matcherData)
  return row ? `id:${row.id}` : `name:${normalizeName(recipeIngredient.name)}`
}

function emptyGroup(name: string, identity: IngredientIdentity): RecipeGroup {
  return {
    name,
    identity,
    entries: [],
    optional: [],
    comparison: {
      state: 'unverifiable-amounts',
      total: null,
      representativeText: null
    },
    quantity: { state: 'missing' }
  }
}

export function evaluateRecipe(
  recipe: SpoonacularRecipe,
  pantryItems: PantryStock[],
  matcherData: MatcherData
): RecipeEvaluation {
  const groups = new Map<string, RecipeGroup>()
  for (const ingredient of recipe.extendedIngredients ?? []) {
    const key = groupKey(ingredient, matcherData)
    if (!groups.has(key)) {
      const identity = chooseBestIdentity(ingredient.name, pantryItems, matcherData)
      groups.set(key, emptyGroup(ingredient.name, identity))
    }
    const optional = Array.isArray(ingredient.meta) && ingredient.meta.includes('optional')
    const group = groups.get(key)!
    if (optional) {
      group.optional.push(ingredient)
    } else {
      group.entries.push({ ingredient })
    }
  }

  const evaluated: RecipeGroup[] = []
  for (const group of groups.values()) {
    group.comparison = compareGroupQuantity(group)
    group.quantity = quantityOutcome(group)
    evaluated.push(group)
  }
  aggregateSharedStocks(evaluated.filter(group => group.entries.length > 0))

  const requiredGroups = evaluated.filter(group => group.entries.length > 0)
  const optionalGroups = evaluated.filter(group => group.entries.length === 0)

  const missing = requiredGroups.filter(group => group.quantity.state === 'missing')
  const insufficient = requiredGroups.filter(group => group.quantity.state === 'insufficient')
  const uncertain = requiredGroups.filter(group => group.identity.tier === 4)
  const substitutions = requiredGroups.filter(
    group => group.identity.tier === 2 || group.identity.tier === 3
  )
  const unverified = requiredGroups.filter(group => group.quantity.state === 'unverified')

  let category: RecipeCategory
  if (missing.length > 0 || insufficient.length > 0) {
    category = 'missing-essentials'
  } else if (uncertain.length > 0) {
    category = 'almost-ready'
  } else {
    category = 'ready'
  }

  const confirmedGroups = requiredGroups.filter(group => group.identity.tier <= 3)
  const distinctPantryIds = new Set(
    confirmedGroups
      .filter(group => group.identity.pantryItem)
      .map(group => group.identity.pantryItem!.ingredientId)
  )
  const requiredCount = requiredGroups.length || 1

  return {
    recipe,
    groups: evaluated,
    requiredGroups,
    optionalGroups,
    category,
    missing: [...missing, ...insufficient],
    uncertain,
    substitutions,
    unverifiedRequiredCount: unverified.length,
    distinctPantryCount: distinctPantryIds.size,
    confirmedCount: confirmedGroups.length,
    matchPercent: Math.round((confirmedGroups.length / requiredCount) * 100),
    missingCount: missing.length + insufficient.length
  }
}

export function rankRecipes(evaluations: RecipeEvaluation[]): RecipeEvaluation[] {
  return [...evaluations].sort((first, second) => {
    const categoryDifference = CATEGORY_ORDER[first.category] - CATEGORY_ORDER[second.category]
    if (categoryDifference !== 0) return categoryDifference
    if (second.distinctPantryCount !== first.distinctPantryCount) {
      return second.distinctPantryCount - first.distinctPantryCount
    }
    if (second.matchPercent !== first.matchPercent) {
      return second.matchPercent - first.matchPercent
    }
    if (second.missingCount !== first.missingCount) {
      return first.missingCount - second.missingCount
    }
    return first.recipe.id - second.recipe.id
  })
}

export function ingredientLineStatus(group: Pick<RecipeGroup, 'identity' | 'quantity'>, isOptional: boolean): string {
  const tier = group.identity.tier
  if (isOptional && tier >= 4) return 'optional'
  if (tier === 5) return 'missing'
  if (tier === 4) return 'uncertain'
  if (tier === 2 || tier === 3) return 'substituted'
  return 'have'
}

export function preparePantryItems(rows: PantryRow[], matcherData: MatcherData): PantryStock[] {
  return rows.map(row => {
    const canonical =
      matcherData.byId.get(row.ingredientId) ?? canonicalize(row.name, matcherData) ?? null
    return {
      ingredientId: row.ingredientId,
      name: row.name,
      canonical,
      quantity: row.quantity,
      unit: row.unit
    }
  })
}
