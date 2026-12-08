import bcrypt from 'bcryptjs'
import db from '../db.ts'
import type { Request, Response } from 'express'
import type { ResultSetHeader, RowDataPacket } from 'mysql2'

interface TargetRow extends RowDataPacket {
  id: number
  username: string
  banned_at: Date | null
  auth_version: number
  isAdmin: number
}

interface AdminCountRow extends RowDataPacket {
  activeAdmins: number
}

async function loadTarget(id: number) {
  const [rows] = await db.query<TargetRow[]>(
    `SELECT u.id, u.username, u.banned_at, u.auth_version, a.user_id IS NOT NULL AS isAdmin
     FROM users u
     LEFT JOIN admins a ON a.user_id = u.id
     WHERE u.id = ?`,
    [id]
  )
  return rows[0] ?? null
}

async function activeAdminCount() {
  const [rows] = await db.query<AdminCountRow[]>(
    `SELECT COUNT(*) AS activeAdmins
     FROM admins a
     JOIN users u ON u.id = a.user_id
     WHERE u.banned_at IS NULL`
  )
  return rows[0] ? Number(rows[0].activeAdmins) : 0
}

function lastAdminMessage() {
  return 'The last active administrator cannot be removed from that role'
}

export async function updateUser(req: Request, res: Response) {
  const target = await loadTarget(Number(req.params.id))
  if (!target) {
    return res.status(404).json({ error: 'User not found' })
  }
  const username = String(req.body?.username ?? '').trim()
  try {
    await db.query('UPDATE users SET username = ? WHERE id = ?', [username, target.id])
  } catch (err) {
    if (err && (err as { code?: string }).code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'That username is already taken' })
    }
    throw err
  }
  res.json({ user: { id: target.id, username, isAdmin: target.isAdmin ? 1 : 0 } })
}

export async function banUser(req: Request, res: Response) {
  const target = await loadTarget(Number(req.params.id))
  if (!target) {
    return res.status(404).json({ error: 'User not found' })
  }
  if (target.banned_at !== null) {
    return res.status(409).json({ error: 'User is already banned' })
  }
  if (target.isAdmin) {
    const activeAdmins = await activeAdminCount()
    if (activeAdmins <= 1) {
      return res.status(409).json({ error: lastAdminMessage() })
    }
  }
  await db.query('UPDATE users SET banned_at = CURRENT_TIMESTAMP, auth_version = auth_version + 1 WHERE id = ?', [
    target.id
  ])
  res.json({ user: { id: target.id, username: target.username, isAdmin: target.isAdmin ? 1 : 0 }, banned: true })
}

export async function unbanUser(req: Request, res: Response) {
  const target = await loadTarget(Number(req.params.id))
  if (!target) {
    return res.status(404).json({ error: 'User not found' })
  }
  if (target.banned_at === null) {
    return res.status(409).json({ error: 'User is not banned' })
  }
  await db.query('UPDATE users SET banned_at = NULL WHERE id = ?', [target.id])
  res.json({ user: { id: target.id, username: target.username, isAdmin: target.isAdmin ? 1 : 0 }, banned: false })
}

export async function resetUserPassword(req: Request, res: Response) {
  const target = await loadTarget(Number(req.params.id))
  if (!target) {
    return res.status(404).json({ error: 'User not found' })
  }
  const passwordHash = await bcrypt.hash(String(req.body?.newPassword ?? ''), 10)
  await db.query('UPDATE users SET password_hash = ?, auth_version = auth_version + 1 WHERE id = ?', [
    passwordHash,
    target.id
  ])
  res.json({ ok: true, message: 'Password reset. Deliver it to the account owner through a private channel.' })
}

export async function grantAdmin(req: Request, res: Response) {
  const target = await loadTarget(Number(req.params.id))
  if (!target) {
    return res.status(404).json({ error: 'User not found' })
  }
  if (target.isAdmin) {
    return res.status(409).json({ error: 'User is already an administrator' })
  }
  try {
    await db.query<ResultSetHeader>('INSERT INTO admins (user_id) VALUES (?)', [target.id])
  } catch (err) {
    if (err && (err as { code?: string }).code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'User is already an administrator' })
    }
    throw err
  }
  res.json({ user: { id: target.id, username: target.username, isAdmin: 1 } })
}

export async function revokeAdmin(req: Request, res: Response) {
  const target = await loadTarget(Number(req.params.id))
  if (!target) {
    return res.status(404).json({ error: 'User not found' })
  }
  if (!target.isAdmin) {
    return res.status(409).json({ error: 'User is not an administrator' })
  }
  if (target.banned_at === null) {
    const activeAdmins = await activeAdminCount()
    if (activeAdmins <= 1) {
      return res.status(409).json({ error: lastAdminMessage() })
    }
  }
  await db.query('DELETE FROM admins WHERE user_id = ?', [target.id])
  res.json({ user: { id: target.id, username: target.username, isAdmin: 0 } })
}

export async function deleteUser(req: Request, res: Response) {
  const target = await loadTarget(Number(req.params.id))
  if (!target) {
    return res.status(404).json({ error: 'User not found' })
  }
  if (target.id === req.authUser.id) {
    return res.status(409).json({ error: 'You cannot delete your own account' })
  }
  if (target.isAdmin && target.banned_at === null) {
    const activeAdmins = await activeAdminCount()
    if (activeAdmins <= 1) {
      return res.status(409).json({ error: lastAdminMessage() })
    }
  }
  await db.query('DELETE FROM users WHERE id = ?', [target.id])
  res.json({ ok: true, deleted: { id: target.id, username: target.username } })
}
