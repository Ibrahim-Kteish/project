import bcrypt from 'bcryptjs'
import db from '../db.ts'
import { signAuthToken } from '../services/authToken.ts'
import { authenticate } from '../middleware/requireAuth.ts'
import type { Request, Response } from 'express'
import type { RowDataPacket, ResultSetHeader } from 'mysql2'

interface StapleRow extends RowDataPacket {
  id: number
}

interface UserVersionRow extends RowDataPacket {
  id: number
  username: string
  auth_version: number
}

interface UserWithRoleRow extends RowDataPacket {
  id: number
  username: string
  password_hash: string
  banned_at: Date | null
  auth_version: number
  isAdmin: number
}

interface MeRow extends RowDataPacket {
  id: number
  username: string
  isAdmin: number
}

async function seedStaples(userId: number) {
  const [staples] = await db.query<StapleRow[]>('SELECT id FROM ingredients WHERE is_staple = 1')
  if (staples.length === 0) return
  const values = staples.map(staple => [userId, staple.id])
  await db.query('INSERT IGNORE INTO pantry_items (user_id, ingredient_id) VALUES ?', [values])
}

function roleFor(isAdmin: number | boolean): 'user' | 'admin' {
  return isAdmin ? 'admin' : 'user'
}

async function loadUserVersion(id: number) {
  const [rows] = await db.query<UserVersionRow[]>(
    'SELECT id, username, auth_version FROM users WHERE id = ? LIMIT 1',
    [id]
  )
  return rows[0] ?? null
}

export async function register(req: Request, res: Response) {
  const { username, password } = req.body ?? {}
  try {
    const passwordHash = await bcrypt.hash(password, 10)
    const [result] = await db.query<ResultSetHeader>(
      'INSERT INTO users (username, password_hash) VALUES (?, ?)',
      [username.trim(), passwordHash]
    )
    await seedStaples(result.insertId)
    const created = await loadUserVersion(result.insertId)
    req.session.userId = result.insertId
    req.session.authVersion = created ? created.auth_version : 1
    res.status(201).json({
      user: { id: result.insertId, username: username.trim(), role: 'user' },
      token: signAuthToken({
        id: result.insertId,
        username: username.trim(),
        authVersion: created ? created.auth_version : 1
      })
    })
  } catch (err) {
    if (err && (err as { code?: string }).code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'That username is already taken' })
    }
    throw err
  }
}

export async function login(req: Request, res: Response) {
  const { username, password } = req.body ?? {}
  const [rows] = await db.query<UserWithRoleRow[]>(
    `SELECT u.id, u.username, u.password_hash, u.banned_at, u.auth_version, a.user_id IS NOT NULL AS isAdmin
     FROM users u
     LEFT JOIN admins a ON a.user_id = u.id
     WHERE u.username = ?`,
    [username.trim()]
  )
  const user = rows[0]
  if (!user) {
    return res.status(401).json({ error: 'Invalid username or password' })
  }
  const match = await bcrypt.compare(password, user.password_hash)
  if (!match) {
    return res.status(401).json({ error: 'Invalid username or password' })
  }
  if (user.banned_at !== null) {
    return res.status(401).json({ error: 'This account has been suspended. Contact an administrator.' })
  }
  req.session.userId = user.id
  req.session.authVersion = user.auth_version
  res.json({
    user: { id: user.id, username: user.username, role: roleFor(user.isAdmin) },
    token: signAuthToken({ id: user.id, username: user.username, authVersion: user.auth_version })
  })
}

export function logout(req: Request, res: Response) {
  req.session.destroy(() => {
    res.json({ ok: true })
  })
}

export async function me(req: Request, res: Response) {
  const result = await authenticate(req)
  if (!result.ok) {
    const message = result.reason === 'suspended' ? 'Account suspended' : 'Not logged in'
    return res.status(401).json({ error: message })
  }
  const [rows] = await db.query<MeRow[]>(
    `SELECT u.id, u.username, a.user_id IS NOT NULL AS isAdmin
     FROM users u
     LEFT JOIN admins a ON a.user_id = u.id
     WHERE u.id = ?`,
    [result.user.id]
  )
  const user = rows[0]
  if (!user) {
    return res.status(401).json({ error: 'Not logged in' })
  }
  res.json({ user: { id: user.id, username: user.username, role: roleFor(user.isAdmin) } })
}

export async function changeOwnPassword(req: Request, res: Response) {
  const { currentPassword, newPassword } = req.body ?? {}
  const [rows] = await db.query<UserWithRoleRow[]>(
    `SELECT u.id, u.username, u.password_hash, u.banned_at, u.auth_version, a.user_id IS NOT NULL AS isAdmin
     FROM users u
     LEFT JOIN admins a ON a.user_id = u.id
     WHERE u.id = ?`,
    [req.authUser.id]
  )
  const user = rows[0]
  if (!user) {
    return res.status(401).json({ error: 'Please log in' })
  }
  const currentMatches = await bcrypt.compare(currentPassword, user.password_hash)
  if (!currentMatches) {
    return res.status(403).json({ error: 'Current password is incorrect' })
  }
  const passwordHash = await bcrypt.hash(newPassword, 10)
  await db.query('UPDATE users SET password_hash = ?, auth_version = auth_version + 1 WHERE id = ?', [
    passwordHash,
    user.id
  ])
  const updated = await loadUserVersion(user.id)
  const nextVersion = updated ? updated.auth_version : user.auth_version + 1
  req.session.authVersion = nextVersion
  res.json({
    ok: true,
    message: 'Password changed. Other sessions and tokens were signed out.',
    user: { id: user.id, username: user.username, role: roleFor(user.isAdmin) },
    token: signAuthToken({ id: user.id, username: user.username, authVersion: nextVersion })
  })
}
