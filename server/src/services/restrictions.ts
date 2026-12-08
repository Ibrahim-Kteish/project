import db from '../db.ts'
import { canonicalize } from './matching.ts'
import type { MatcherData, SpoonacularRecipe } from '../types.ts'
import type { RowDataPacket } from 'mysql2'

export type RestrictionKind = 'ingredient' | 'family' | 'group'

interface RestrictedIngredientRow extends RowDataPacket {
  ingredientId: number
  kind: 'ingredient' | 'family'
}

interface RestrictedGroupRow extends RowDataPacket {
  groupId: number
}

interface GroupMemberRow extends RowDataPacket {
  ingredientId: number
}

function isDescendantOf(candidateId: number, headId: number, matcherData: MatcherData): boolean {
  let current = candidateId
  for (let depth = 0; depth < 8; depth += 1) {
    const row = matcherData.byId.get(current)
    if (!row || row.parentId === null) return false
    if (row.parentId === headId) return true
    current = row.parentId
  }
  return false
}

export async function loadRestrictedIds(matcherData: MatcherData): Promise<Set<number>> {
  const [rows] = await db.query<RestrictedIngredientRow[]>(
    'SELECT ingredient_id AS ingredientId, kind FROM restricted_ingredients'
  )
  const [groups] = await db.query<RestrictedGroupRow[]>(
    'SELECT group_id AS groupId FROM restricted_groups'
  )
  if (rows.length === 0 && groups.length === 0) {
    return new Set()
  }
  const restricted = new Set<number>()
  for (const row of rows) {
    restricted.add(row.ingredientId)
    if (row.kind === 'family') {
      for (const candidate of matcherData.byId.values()) {
        if (candidate.id !== row.ingredientId && isDescendantOf(candidate.id, row.ingredientId, matcherData)) {
          restricted.add(candidate.id)
        }
      }
    }
  }
  if (groups.length > 0) {
    const ids = groups.map(group => group.groupId)
    const markers = ids.map(() => '?').join(', ')
    const [members] = await db.query<GroupMemberRow[]>(
      `SELECT ingredient_id AS ingredientId FROM ingredient_group_members WHERE group_id IN (${markers})`,
      ids
    )
    for (const member of members) {
      restricted.add(member.ingredientId)
    }
  }
  return restricted
}

export function recipeViolatesRestrictions(
  recipe: SpoonacularRecipe,
  matcherData: MatcherData,
  restrictedIds: Set<number>
): boolean {
  if (restrictedIds.size === 0) {
    return false
  }
  for (const line of recipe.extendedIngredients ?? []) {
    const row = canonicalize(String(line.name ?? ''), matcherData)
    if (row && restrictedIds.has(row.id)) {
      return true
    }
  }
  return false
}

export function restrictionNoticeFor(
  totalCandidates: number,
  keptCandidates: number
): string | null {
  if (totalCandidates <= keptCandidates) {
    return null
  }
  const removed = totalCandidates - keptCandidates
  if (keptCandidates === 0) {
    return `No eligible recipes remain. ${removed} candidate${removed === 1 ? '' : 's'} were hidden by globally restricted ingredients.`
  }
  return `${removed} candidate${removed === 1 ? '' : 's'} were hidden by globally restricted ingredients.`
}

export const RESTRICTED_RECIPE_MESSAGE =
  'This recipe is unavailable because it contains globally restricted ingredients.'
