import { apiFetch } from './client'
import type { CatalogSearch, PantryItem, UpdatePantryBody } from '../types'

export function fetchPantry() {
  return apiFetch<{ items: PantryItem[] }>('/pantry')
}

export function searchCatalog(query: string) {
  return apiFetch<CatalogSearch>(`/ingredients/search?q=${encodeURIComponent(query)}`)
}

export function addPantryItem(ingredientName: string, quantity: number | null, unit: string | null) {
  return apiFetch<{ item: PantryItem }>('/pantry', {
    method: 'POST',
    body: JSON.stringify({ ingredientName, quantity, unit })
  })
}

export function updatePantryItem(id: number, body: UpdatePantryBody) {
  return apiFetch<{ item: PantryItem }>(`/pantry/${id}`, {
    method: 'PUT',
    body: JSON.stringify(body)
  })
}

export function removePantryItem(id: number) {
  return apiFetch<{ ok: boolean }>(`/pantry/${id}`, { method: 'DELETE' })
}
