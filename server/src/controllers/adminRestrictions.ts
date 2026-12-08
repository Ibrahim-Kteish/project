import db from '../db.ts'
import type { Request, Response } from 'express'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'

export type RestrictionTargetKind = 'ingredient' | 'family' | 'group'

export interface AdminRestriction {
  kind: RestrictionTargetKind
  targetId: number
  name: string
  coverage: number
  createdAt: Date | string
}

interface IngredientRow extends RowDataPacket {
  id: number
  name: string
  parentId: number | null
}

interface IngredientTargetRow extends RowDataPacket {
  id: number
  name: string
}

interface GroupTargetRow extends RowDataPacket {
  id: number
}

interface IngredientRestrictionRow extends RowDataPacket {
  targetId: number
  kind: 'ingredient' | 'family'
  name: string
  createdAt: Date | string
}

interface GroupRestrictionRow extends RowDataPacket {
  targetId: number
  name: string
  tier: number
  createdAt: Date | string
  memberCount: number
}

interface GroupListRow extends RowDataPacket {
  id: number
  name: string
  tier: number
  members: number
}

async function familySizes(): Promise<Map<number, number>> {
  const [rows] = await db.query<IngredientRow[]>('SELECT id, name, parent_id AS parentId FROM ingredients')
  const children = new Map<number, number[]>()
  for (const row of rows) {
    if (row.parentId === null) continue
    const list = children.get(row.parentId)
    if (list) {
      list.push(row.id)
    } else {
      children.set(row.parentId, [row.id])
    }
  }
  const sizes = new Map<number, number>()
  function count(headId: number): number {
    const cached = sizes.get(headId)
    if (cached !== undefined) return cached
    sizes.set(headId, 0)
    let total = 1
    for (const child of children.get(headId) ?? []) {
      total += count(child)
    }
    sizes.set(headId, total)
    return total
  }
  for (const row of rows) {
    count(row.id)
  }
  return sizes
}

export async function listRestrictions(_req: Request, res: Response) {
  const [ingredientRows] = await db.query<IngredientRestrictionRow[]>(
    `SELECT r.ingredient_id AS targetId, r.kind, i.name, r.created_at AS createdAt
     FROM restricted_ingredients r
     JOIN ingredients i ON i.id = r.ingredient_id
     ORDER BY r.created_at ASC, r.ingredient_id ASC`
  )
  const [groupRows] = await db.query<GroupRestrictionRow[]>(
    `SELECT r.group_id AS targetId, g.name, g.tier, r.created_at AS createdAt,
            COUNT(m.ingredient_id) AS memberCount
     FROM restricted_groups r
     JOIN ingredient_groups g ON g.id = r.group_id
     LEFT JOIN ingredient_group_members m ON m.group_id = r.group_id
     GROUP BY r.group_id, g.name, g.tier, r.created_at
     ORDER BY r.created_at ASC, g.name ASC`
  )
  const sizes = await familySizes()
  const restrictions: AdminRestriction[] = [
    ...ingredientRows.map(row => ({
      kind: row.kind as RestrictionTargetKind,
      targetId: row.targetId,
      name: row.name,
      coverage: row.kind === 'family' ? sizes.get(row.targetId) ?? 1 : 1,
      createdAt: row.createdAt
    })),
    ...groupRows.map(row => ({
      kind: 'group' as RestrictionTargetKind,
      targetId: row.targetId,
      name: row.name,
      coverage: row.memberCount,
      createdAt: row.createdAt
    }))
  ]
  res.json({ restrictions })
}

async function ingredientExists(id: number): Promise<IngredientTargetRow | null> {
  const [rows] = await db.query<IngredientTargetRow[]>(
    'SELECT id, name FROM ingredients WHERE id = ?',
    [id]
  )
  return rows[0] ?? null
}

export async function createRestriction(req: Request, res: Response) {
  const { kind, ingredientId, groupId } = req.body ?? {}
  if (kind === 'group') {
    const [groups] = await db.query<GroupTargetRow[]>(`SELECT id FROM ingredient_groups WHERE id = ?`, [
      groupId
    ])
    if (!groups[0]) {
      return res.status(404).json({ error: 'Ingredient group not found' })
    }
    try {
      await db.query<ResultSetHeader>('INSERT INTO restricted_groups (group_id) VALUES (?)', [groupId])
    } catch (err) {
      if (err && (err as { code?: string }).code === 'ER_DUP_ENTRY') {
        return res.status(409).json({ error: 'This ingredient group is already restricted' })
      }
      throw err
    }
    const created = await loadCreatedGroup(groupId)
    return res.status(201).json({ restriction: created })
  }
  const ingredient = await ingredientExists(ingredientId)
  if (!ingredient) {
    return res.status(404).json({ error: 'Ingredient not found' })
  }
  try {
    await db.query<ResultSetHeader>(
      'INSERT INTO restricted_ingredients (ingredient_id, kind) VALUES (?, ?)',
      [ingredient.id, kind]
    )
  } catch (err) {
    if (err && (err as { code?: string }).code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error:
          kind === 'family'
            ? 'This ingredient family is already restricted'
            : 'This ingredient is already restricted'
      })
    }
    throw err
  }
  const sizes = await familySizes()
  const restriction: AdminRestriction = {
    kind,
    targetId: ingredient.id,
    name: ingredient.name,
    coverage: kind === 'family' ? sizes.get(ingredient.id) ?? 1 : 1,
    createdAt: new Date()
  }
  res.status(201).json({ restriction })
}

export async function removeRestriction(req: Request, res: Response) {
  const kind = req.params.kind as RestrictionTargetKind
  const targetId = Number(req.params.targetId)
  if (kind === 'group') {
    const [result] = await db.query<ResultSetHeader>(
      'DELETE FROM restricted_groups WHERE group_id = ?',
      [targetId]
    )
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Restriction not found' })
    }
    return res.json({ ok: true })
  }
  const [result] = await db.query<ResultSetHeader>(
    'DELETE FROM restricted_ingredients WHERE ingredient_id = ? AND kind = ?',
    [targetId, kind]
  )
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Restriction not found' })
  }
  res.json({ ok: true })
}

export async function listIngredientGroups(_req: Request, res: Response) {
  const [rows] = await db.query<GroupListRow[]>(
    `SELECT g.id, g.name, g.tier, COUNT(m.ingredient_id) AS members
     FROM ingredient_groups g
     LEFT JOIN ingredient_group_members m ON m.group_id = g.id
     GROUP BY g.id, g.name, g.tier
     ORDER BY g.tier ASC, g.name ASC`
  )
  res.json({ groups: rows })
}

async function loadCreatedGroup(groupId: number) {
  const [rows] = await db.query<GroupRestrictionRow[]>(
    `SELECT r.group_id AS targetId, g.name, g.tier, r.created_at AS createdAt,
            COUNT(m.ingredient_id) AS memberCount
     FROM restricted_groups r
     JOIN ingredient_groups g ON g.id = r.group_id
     LEFT JOIN ingredient_group_members m ON m.group_id = r.group_id
     WHERE r.group_id = ?
     GROUP BY r.group_id, g.name, g.tier, r.created_at`,
    [groupId]
  )
  const row = rows[0]
  return {
    kind: 'group' as RestrictionTargetKind,
    targetId: row.targetId,
    name: row.name,
    coverage: row.memberCount,
    createdAt: row.createdAt
  }
}
