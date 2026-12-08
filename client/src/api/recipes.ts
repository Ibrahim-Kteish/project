import { apiFetch } from './client'
import type { DiscoverResponse, RecipeDetail } from '../types'

export function discoverRecipes(attraction: string | null, strict: boolean) {
  const params = new URLSearchParams()
  if (attraction) params.set('mainAttraction', attraction)
  if (strict) params.set('strict', '1')
  const query = params.toString()
  return apiFetch<DiscoverResponse>(`/recipes/discover${query ? `?${query}` : ''}`)
}

export function fetchRecipe(id: string | undefined) {
  return apiFetch<{ recipe: RecipeDetail; offline?: boolean; snapshot?: boolean; notice?: string | null }>(
    `/recipes/${id}`
  )
}
