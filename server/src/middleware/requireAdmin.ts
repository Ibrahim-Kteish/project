import db from '../db.ts'
import { authenticate } from './requireAuth.ts'
import type { NextFunction, Request, Response } from 'express'
import type { RowDataPacket } from 'mysql2'

interface AdminRow extends RowDataPacket {
  user_id: number
}

export async function requireAdmin(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authenticate(req)
    if (!result.ok) {
      const message = result.reason === 'suspended' ? 'Account suspended' : 'Please log in'
      return res.status(401).json({ error: message })
    }
    const [rows] = await db.query<AdminRow[]>(
      'SELECT user_id FROM admins WHERE user_id = ? LIMIT 1',
      [result.user.id]
    )
    if (rows.length === 0) {
      return res.status(403).json({ error: 'Administrator access required' })
    }
    req.authUser = result.user
    next()
  } catch (err) {
    next(err)
    return
  }
}
