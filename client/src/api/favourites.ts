import { apiFetch } from './client'
import type { FavouriteRecipe } from '../types'

export function listFavourites() {
  return apiFetch<{ favourites: FavouriteRecipe[] }>('/favourites')
}

export function saveFavourite(recipeId: number) {
  return apiFetch<{ favourited: boolean }>('/favourites', {
    method: 'POST',
    body: JSON.stringify({ recipeId })
  })
}

export function removeFavourite(recipeId: number) {
  return apiFetch<{ ok: boolean }>(`/favourites/${recipeId}`, { method: 'DELETE' })
}
