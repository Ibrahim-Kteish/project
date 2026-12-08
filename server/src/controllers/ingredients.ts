import db from '../db.ts'
import { normalizeName } from '../normalize.ts'
import type { Request, Response } from 'express'
import type { RowDataPacket } from 'mysql2'

interface NameRow extends RowDataPacket {
  id: number
  name: string
}

interface AliasRow extends RowDataPacket {
  id: number
  name: string
  alias: string | null
}

function editDistance(first: string, second: string): number {
  if (first === second) return 0
  let previous = Array.from({ length: second.length + 1 }, (_, index) => index)
  for (let i = 1; i <= first.length; i += 1) {
    const current = [i]
    for (let j = 1; j <= second.length; j += 1) {
      current[j] = Math.min(
        previous[j]! + 1,
        current[j - 1]! + 1,
        previous[j - 1]! + (first[i - 1] === second[j - 1] ? 0 : 1)
      )
    }
    previous = current
  }
  return previous[second.length]!
}

export async function search(req: Request, res: Response) {
  const term = normalizeName(String(req.query.q ?? ''))
  if (!term) {
    return res.json({ match: null, suggestions: [], fuzzy: [] })
  }
  const prefixPattern = `${term}%`
  const containsPattern = `%${term}%`
  const [nameRows] = await db.query<NameRow[]>(
    'SELECT id, name FROM ingredients WHERE name LIKE ? ORDER BY name LIMIT 10',
    [prefixPattern]
  )
  const [aliasRows] = await db.query<AliasRow[]>(
    'SELECT DISTINCT i.id, i.name, a.alias FROM ingredient_aliases a JOIN ingredients i ON i.id = a.ingredient_id WHERE a.alias LIKE ? ORDER BY i.name LIMIT 10',
    [prefixPattern]
  )
  const mergedByName = new Map<number, { id: number; name: string }>()
  for (const row of [...nameRows, ...aliasRows]) {
    if (!mergedByName.has(row.id)) {
      mergedByName.set(row.id, { id: row.id, name: row.name })
    }
  }
  const ordered = [...mergedByName.values()].sort((a, b) => {
    const aExact = a.name === term ? 0 : 1
    const bExact = b.name === term ? 0 : 1
    return aExact - bExact || a.name.localeCompare(b.name)
  })
  if (ordered.length < 10) {
    const [containsRows] = await db.query<NameRow[]>(
      'SELECT id, name FROM ingredients WHERE name LIKE ? ORDER BY name LIMIT 20',
      [containsPattern]
    )
    for (const row of containsRows) {
      if (ordered.length >= 10) break
      if (!mergedByName.has(row.id)) {
        mergedByName.set(row.id, { id: row.id, name: row.name })
        ordered.push({ id: row.id, name: row.name })
      }
    }
  }
  const suggestions = ordered.slice(0, 10)
  const aliasMatch = aliasRows.find(row => normalizeName(row.alias) === term)
  const match =
    suggestions.find(suggestion => suggestion.name === term) ??
    (aliasMatch ? mergedByName.get(aliasMatch.id) : null)
  const fuzzy: { id: number; name: string; distance: number }[] = []
  if (suggestions.length < 5) {
    const allowedDistance = term.length >= 6 ? 2 : 1
    const [catalogRows] = await db.query<AliasRow[]>(
      `SELECT i.id, i.name, a.alias FROM ingredients i
       LEFT JOIN ingredient_aliases a ON a.ingredient_id = i.id`
    )
    const bestByIngredient = new Map<number, { id: number; name: string; distance: number }>()
    for (const row of catalogRows) {
      if (mergedByName.has(row.id)) continue
      const candidateNames = [normalizeName(row.name)]
      if (row.alias !== undefined && row.alias !== null) {
        candidateNames.push(normalizeName(row.alias))
      }
      for (const candidate of candidateNames) {
        if (candidate === term) continue
        const distance = editDistance(candidate, term)
        if (distance === 0 || distance > allowedDistance) continue
        const best = bestByIngredient.get(row.id)
        if (best === undefined || distance < best.distance) {
          bestByIngredient.set(row.id, { id: row.id, name: row.name, distance })
        }
      }
    }
    const closest = [...bestByIngredient.values()].sort(
      (first, second) => first.distance - second.distance || first.name.localeCompare(second.name)
    )
    fuzzy.push(...closest.slice(0, 5))
  }
  res.json({ match, suggestions, fuzzy })
}
