import { apiFetch } from './client'
import type { User } from '../types'

interface AuthResponse {
  user: User
  token: string
}

export function register(username: string, password: string) {
  return apiFetch<AuthResponse>('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  })
}

export function login(username: string, password: string) {
  return apiFetch<AuthResponse>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ username, password })
  })
}

export function logout() {
  return apiFetch<{ ok: boolean }>('/auth/logout', { method: 'POST' })
}

export function fetchMe() {
  return apiFetch<{ user: User }>('/auth/me')
}

export function changePassword(currentPassword: string, newPassword: string, confirmPassword: string) {
  return apiFetch<{ ok: boolean; message: string; user: User; token: string }>('/auth/password', {
    method: 'POST',
    body: JSON.stringify({ currentPassword, newPassword, confirmPassword })
  })
}
