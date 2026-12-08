import db from '../db.ts'
import { verifyAuthToken } from '../services/authToken.ts'
import type { NextFunction, Request, Response } from 'express'
import type { RowDataPacket } from 'mysql2'

export interface AuthUser {
  id: number
  username: string
}

declare module 'express-serve-static-core' {
  interface Request {
    authUser: AuthUser
  }
}

interface UserAuthRow extends RowDataPacket {
  id: number
  username: string
  banned_at: Date | null
  auth_version: number
}

type Credential = { id: number; credentialVersion: number }

export function readCredential(req: Request): Credential | null {
  const header = req.headers.authorization
  if (typeof header === 'string' && header.toLowerCase().startsWith('bearer')) {
    const token = header.slice(6).trim()
    const payload = token ? verifyAuthToken(token) : null
    if (!payload) {
      return null
    }
    return { id: payload.id, credentialVersion: payload.av }
  }
  if (req.session.userId) {
    return { id: req.session.userId, credentialVersion: req.session.authVersion ?? 0 }
  }
  return null
}

export type AuthResult =
  | { ok: true; user: AuthUser }
  | { ok: false; reason: 'anonymous' | 'invalid' | 'suspended' }

export async function authenticate(req: Request): Promise<AuthResult> {
  const credential = readCredential(req)
  if (!credential) {
    return { ok: false, reason: 'anonymous' }
  }
  const [rows] = await db.query<UserAuthRow[]>(
    'SELECT id, username, banned_at, auth_version FROM users WHERE id = ? LIMIT 1',
    [credential.id]
  )
  const row = rows[0]
  if (!row) {
    return { ok: false, reason: 'invalid' }
  }
  if (row.banned_at !== null) {
    return { ok: false, reason: 'suspended' }
  }
  if (row.auth_version !== credential.credentialVersion) {
    return { ok: false, reason: 'invalid' }
  }
  return { ok: true, user: { id: row.id, username: row.username } }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await authenticate(req)
    if (!result.ok) {
      const message = result.reason === 'suspended' ? 'Account suspended' : 'Please log in'
      return res.status(401).json({ error: message })
    }
    req.authUser = result.user
    next()
  } catch (err) {
    next(err)
  }
}
