import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { fetchRecipeDetail } from '../store/slices/recipesSlice'
import { addFavourite, fetchFavourites, removeFavourite } from '../store/slices/favouritesSlice'
import { asApiFailure } from '../api/client'

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
      <path d="M12 21C12 21 4 14.5 4 9.5C4 6.5 6.5 4 9.5 4C11.04 4 12 4.9 12 4.9C12 4.9 12.96 4 14.5 4C17.5 4 20 6.5 20 9.5C20 14.5 12 21 12 21Z" />
    </svg>
  )
}

const statusLabels: Record<string, string> = {
  have: 'have',
  substituted: 'use this instead',
  uncertain: 'verify',
  missing: 'missing',
  optional: 'optional'
}

function formatAmount(amount: number | null, unit: string | null) {
  if (amount === null && !unit) return ''
  return `${amount ?? ''} ${unit ?? ''}`.trim()
}

export default function RecipeDetailPage() {
  const { id } = useParams()
  const dispatch = useAppDispatch()
  const detail = useAppSelector(state => state.recipes.detail)
  const favourited = useAppSelector(state =>
    state.favourites.favourites.some(item => item.id === Number(id))
  )
  const [error, setError] = useState('')

  useEffect(() => {
    dispatch(fetchFavourites())
  }, [dispatch])

  async function toggleFavourite() {
    if (!detail.recipe) return
    try {
      if (favourited) {
        await dispatch(removeFavourite(detail.recipe.id)).unwrap()
      } else {
        await dispatch(
          addFavourite({
            id: detail.recipe.id,
            title: detail.recipe.title,
            imageUrl: detail.recipe.image
          })
        ).unwrap()
      }
    } catch (err) {
      setError(asApiFailure(err).message)
    }
  }

  useEffect(() => {
    setError('')
    dispatch(fetchRecipeDetail(id))
      .unwrap()
      .catch(err => setError(asApiFailure(err).message))
  }, [id, dispatch])

  if (detail.loading) {
    return <p className="muted">Plating up…</p>
  }

  if (error || !detail.recipe) {
    return (
      <section className="page narrow">
        <div className="card">
          <p className="muted">{error || 'Recipe not found.'}</p>
          <Link to="/" className="btn-outline">
            Back to discovery
          </Link>
        </div>
      </section>
    )
  }

  const recipe = detail.recipe
  const offline = detail.offline

  const categoryLabels: Record<string, string> = {
    ready: 'Ready to cook',
    'almost-ready': 'Almost ready',
    'missing-essentials': 'Missing essentials'
  }

  return (
    <section className="page">
      {recipe.image && <img className="detail-hero" src={recipe.image} alt={recipe.title} />}
      <div className="detail-header">
        <div className="detail-title-row">
          <h1>{recipe.title}</h1>
          <button
            type="button"
            className={`fav-btn ${favourited ? 'fav-active' : ''}`}
            title={favourited ? 'Remove from favourites' : 'Save to favourites'}
            onClick={toggleFavourite}
          >
            <HeartIcon filled={favourited} />
          </button>
        </div>
        <div className="detail-meta">
          <span className={`category-chip ${recipe.category}`}>
            {categoryLabels[recipe.category]}
          </span>
          {recipe.readyInMinutes !== null && (
            <span className="meta-chip">⏱ {recipe.readyInMinutes} min</span>
          )}
          {recipe.servings !== null && <span className="meta-chip">🍽 {recipe.servings} servings</span>}
          {recipe.diets.vegetarian && <span className="diet-chip">vegetarian</span>}
          {recipe.diets.vegan && <span className="diet-chip">vegan</span>}
          {recipe.diets.glutenFree && <span className="diet-chip">gluten-free</span>}
          {recipe.diets.dairyFree && <span className="diet-chip">dairy-free</span>}
          {offline && <span className="offline-chip">offline copy</span>}
          {detail.snapshot && <span className="snapshot-chip">from your saved snapshot</span>}
        </div>
      </div>

      <div className="detail-columns">
        <div className="card">
          <h2>Ingredients</h2>
          <ul className="ingredient-list">
            {recipe.ingredients.map((item, index) => (
              <li key={index} className={`ingredient-row status-${item.status}`}>
                <span className="status-dot" />
                <span className="ingredient-name">{item.name}</span>
                {item.status !== 'have' && (
                  <span className="status-label">{statusLabels[item.status]}</span>
                )}
                <span className="ingredient-amount">
                  {item.original ?? formatAmount(item.amount, item.unit)}
                </span>
              </li>
            ))}
          </ul>
          {recipe.substitutions.length > 0 && (
            <div className="chip-row have detail-note">
              {recipe.substitutions.map((item, index) => (
                <span key={index} className="chip-inline">
                  {item.recipeName} → use your {item.pantryName}
                  {item.note ? ` (${item.note})` : ''}
                </span>
              ))}
            </div>
          )}
          {recipe.verify.length > 0 && (
            <div className="chip-row verify detail-note">
              {recipe.verify.map((item, index) => (
                <span key={index} className="chip-inline">
                  verify: {item.recipeName} (you have {item.pantryName ?? 'something similar'})
                </span>
              ))}
            </div>
          )}
          {recipe.missing.length > 0 && (
            <p className="missing-note">
              You are missing {recipe.missing.length} ingredient
              {recipe.missing.length === 1 ? '' : 's'}:
              {recipe.missing
                .map(item => `${item.name}${item.note ? ` (${item.note})` : ''}`)
                .join(', ')}
            </p>
          )}
          {recipe.quantitiesUnverified && (
            <p className="verify-note">
              Some quantities could not be verified — check them against the recipe before you
              start. The app only claims sufficiency when units can be compared reliably.
            </p>
          )}
          {recipe.sourceUrl && (
            <p>
              <a href={recipe.sourceUrl} target="_blank" rel="noreferrer" className="source-link">
                View original recipe ↗
              </a>
            </p>
          )}
          <div className="nutrition-block">
            <h3>Nutrition (per serving)</h3>
            {recipe.nutrition ? (
              <div className="chip-row nutrition-row">
                {Object.entries(recipe.nutrition).map(([key, value]) => (
                  <span key={key} className="chip-inline nutrition-chip">
                    {key}: {value.amount} {value.unit}
                  </span>
                ))}
              </div>
            ) : (
              <p className="muted">No nutrition information available for this recipe.</p>
            )}
          </div>
        </div>

        <div className="card">
          <h2>Instructions</h2>
          {recipe.instructions.length > 0 ? (
            <ol className="instruction-list">
              {recipe.instructions.map(step => (
                <li key={step.number}>{step.text}</li>
              ))}
            </ol>
          ) : recipe.instructionsText ? (
            <p className="muted">{recipe.instructionsText}</p>
          ) : (
            <p className="muted">No step-by-step instructions available for this recipe.</p>
          )}
        </div>
      </div>
    </section>
  )
}
