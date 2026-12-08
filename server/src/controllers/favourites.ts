import db from '../db.ts'
import { loadMatcherData } from '../services/matching.ts'
import { loadRestrictedIds, recipeViolatesRestrictions, RESTRICTED_RECIPE_MESSAGE } from '../services/restrictions.ts'
import { spoonacular, SpoonacularError } from '../services/spoonacular.ts'
import { offlineRecipeById } from '../services/offlineDataset.ts'
import { respondToServiceError } from '../middleware/respondToServiceError.ts'
import type { Request, Response } from 'express'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'
import type { SpoonacularRecipe } from '../types.ts'

interface FavouriteRow extends RowDataPacket {
  id: number
  title: string
  imageUrl: string | null
  savedAt: Date | string
  hasSnapshot: number
}

export async function listFavourites(req: Request, res: Response) {
  const userId = req.authUser.id
  const [rows] = await db.query<FavouriteRow[]>(
    `SELECT spoonacular_id AS id, title, image_url AS imageUrl, created_at AS savedAt,
            (snapshot IS NOT NULL) AS hasSnapshot
     FROM favourites WHERE user_id = ?
     ORDER BY created_at DESC, id DESC`,
    [userId]
  )
  res.json({
    favourites: rows.map(row => ({
      id: row.id,
      title: row.title,
      imageUrl: row.imageUrl,
      savedAt: row.savedAt,
      hasSnapshot: row.hasSnapshot === 1
    }))
  })
}

export async function addFavourite(req: Request, res: Response) {
  const recipeId = Number(req.body?.recipeId)
  const userId = req.authUser.id
  const [existing] = await db.query<RowDataPacket[]>(
    'SELECT id FROM favourites WHERE user_id = ? AND spoonacular_id = ?',
    [userId, recipeId]
  )
  if (existing[0]) {
    return res.json({ favourited: true })
  }
  let recipe: SpoonacularRecipe
  try {
    recipe = await spoonacular.getInformation(recipeId)
  } catch (err) {
    const offline = err instanceof SpoonacularError ? offlineRecipeById(recipeId) : null
    if (!offline) {
      respondToServiceError(res, err)
      return
    }
    recipe = offline
  }
  const matcherData = await loadMatcherData()
  const restrictedIds = await loadRestrictedIds(matcherData)
  if (recipeViolatesRestrictions(recipe, matcherData, restrictedIds)) {
    return res.status(403).json({ error: RESTRICTED_RECIPE_MESSAGE, restricted: true })
  }
  await db.query<ResultSetHeader>(
    `INSERT IGNORE INTO favourites (user_id, spoonacular_id, title, image_url, snapshot)
     VALUES (?, ?, ?, ?, ?)`,
    [
      userId,
      recipeId,
      recipe.title ?? 'Untitled recipe',
      recipe.image ?? null,
      JSON.stringify(recipe)
    ]
  )
  res.status(201).json({ favourited: true })
}

export async function removeFavourite(req: Request, res: Response) {
  const recipeId = Number(req.params.recipeId)
  const userId = req.authUser.id
  const [result] = await db.query<ResultSetHeader>(
    'DELETE FROM favourites WHERE user_id = ? AND spoonacular_id = ?',
    [userId, recipeId]
  )
  if (result.affectedRows === 0) {
    return res.status(404).json({ error: 'Favourite not found' })
  }
  res.json({ ok: true })
}
