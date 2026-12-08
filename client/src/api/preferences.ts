import { apiFetch } from './client'
import type { Preferences } from '../types'

export function getPreferences() {
  return apiFetch<Preferences>('/preferences')
}

export function updatePreferences(diets: string[], exclusions: number[]) {
  return apiFetch<Preferences>('/preferences', {
    method: 'PUT',
    body: JSON.stringify({ diets, exclusions })
  })
}
