import db from '../db.ts'
import { ALLOWED_DIETS, loadPreferences } from '../services/dietary.ts'
import type { PoolConnection } from 'mysql2/promise'
import type { Request, Response } from 'express'
import type { RowDataPacket } from 'mysql2'

export async function getPreferences(req: Request, res: Response) {
  const preferences = await loadPreferences(req.authUser.id)
  res.json({ ...preferences, allowedDiets: ALLOWED_DIETS })
}

export async function updatePreferences(req: Request, res: Response) {
  const body = req.body ?? {}
  const diets: string[] = []
  for (const diet of body.diets) {
    if (!diets.includes(diet)) {
      diets.push(diet)
    }
  }
  const exclusionIds: number[] = []
  for (const id of body.exclusions) {
    exclusionIds.push(Number(id))
  }
  for (const id of exclusionIds) {
    const [rows] = await db.query<RowDataPacket[]>('SELECT id FROM ingredients WHERE id = ?', [id])
    if (rows.length === 0) {
      return res.status(400).json({ error: 'An excluded ingredient does not exist' })
    }
  }
  const userId = req.authUser.id
  const connection: PoolConnection = await db.getConnection()
  try {
    await connection.beginTransaction()
    await connection.query('DELETE FROM user_diets WHERE user_id = ?', [userId])
    if (diets.length > 0) {
      await connection.query(
        'INSERT INTO user_diets (user_id, diet) VALUES ?',
        [diets.map(diet => [userId, diet])]
      )
    }
    await connection.query('DELETE FROM user_exclusions WHERE user_id = ?', [userId])
    if (exclusionIds.length > 0) {
      await connection.query(
        'INSERT INTO user_exclusions (user_id, ingredient_id) VALUES ?',
        [exclusionIds.map(id => [userId, id])]
      )
    }
    const [dietRows] = await connection.query<RowDataPacket[]>('SELECT diet FROM user_diets WHERE user_id = ?', [
      userId
    ])
    const [exclusionRows] = await connection.query<RowDataPacket[]>(
      `SELECT e.ingredient_id AS ingredientId, i.name
       FROM user_exclusions e
       JOIN ingredients i ON i.id = e.ingredient_id
       WHERE e.user_id = ?`,
      [userId]
    )
    await connection.commit()
    res.json({
      diets: dietRows.map(row => row.diet),
      exclusions: exclusionRows.map(row => ({ ingredientId: row.ingredientId, name: row.name })),
      allowedDiets: ALLOWED_DIETS
    })
  } catch (err) {
    await connection.rollback()
    connection.release()
    throw err
  }
}
