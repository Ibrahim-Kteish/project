import { apiFetch } from './client'
import type {
  AdminGroupInfo,
  AdminRestriction,
  AdminStats,
  AdminUser,
  CreateRestrictionBody,
  RestrictionKind,
  SimpleIngredient
} from '../types'

export function fetchAdminUsers() {
  return apiFetch<{ users: AdminUser[] }>('/admin/users')
}

export function fetchAdminStats() {
  return apiFetch<{ stats: AdminStats }>('/admin/stats')
}

export function fetchAdminIngredients() {
  return apiFetch<{ ingredients: SimpleIngredient[] }>('/admin/ingredients')
}

export function createAdminIngredient(name: string) {
  return apiFetch<{ ingredient: SimpleIngredient }>('/admin/ingredients', {
    method: 'POST',
    body: JSON.stringify({ name })
  })
}

export function updateAdminIngredient(id: number, name: string) {
  return apiFetch<{ ingredient: SimpleIngredient }>(`/admin/ingredients/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name })
  })
}

export function removeAdminIngredient(id: number) {
  return apiFetch<{ ok: boolean }>(`/admin/ingredients/${id}`, { method: 'DELETE' })
}

export function updateAdminUser(id: number, username: string) {
  return apiFetch<{ user: { id: number; username: string; isAdmin: number } }>(`/admin/users/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ username })
  })
}

export function setAdminUserBan(id: number, ban: boolean) {
  return apiFetch<{
    user: { id: number; username: string; isAdmin: number }
    banned: boolean
  }>(`/admin/users/${id}/${ban ? 'ban' : 'unban'}`, { method: 'PATCH' })
}

export function resetAdminUserPassword(id: number, newPassword: string) {
  return apiFetch<{ ok: boolean; message: string }>(`/admin/users/${id}/reset-password`, {
    method: 'POST',
    body: JSON.stringify({ newPassword })
  })
}

export function setAdminUserRole(id: number, grant: boolean) {
  return apiFetch<{ user: { id: number; username: string; isAdmin: number } }>(
    `/admin/users/${id}/grant-admin`,
    { method: grant ? 'POST' : 'DELETE' }
  )
}

export function removeAdminUser(id: number) {
  return apiFetch<{ ok: boolean; deleted: { id: number; username: string } }>(`/admin/users/${id}`, {
    method: 'DELETE'
  })
}

export function fetchAdminRestrictions() {
  return apiFetch<{ restrictions: AdminRestriction[] }>('/admin/restrictions')
}

export function createAdminRestriction(body: CreateRestrictionBody) {
  return apiFetch<{ restriction: AdminRestriction }>('/admin/restrictions', {
    method: 'POST',
    body: JSON.stringify(body)
  })
}

export function removeAdminRestriction(kind: RestrictionKind, targetId: number) {
  return apiFetch<{ ok: boolean }>(
    `/admin/restrictions/${encodeURIComponent(kind)}/${encodeURIComponent(String(targetId))}`,
    { method: 'DELETE' }
  )
}

export function fetchAdminIngredientGroups() {
  return apiFetch<{ groups: AdminGroupInfo[] }>('/admin/ingredient-groups')
}
