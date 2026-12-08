import { useEffect, useMemo, useState } from 'react'
import type { MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { fetchDiscover, setAttraction, setStrict } from '../store/slices/recipesSlice'
import { fetchPantryItems } from '../store/slices/pantrySlice'
import { addFavourite, fetchFavourites, removeFavourite } from '../store/slices/favouritesSlice'
import { asApiFailure } from '../api/client'
import type { RecipeCard, RecipeCategory, SubstitutionGroup, VerifyGroup, RecipeIssueGroup } from '../types'

const categoryLabels: Record<RecipeCategory, string> = {
  ready: 'Ready to cook',
  'almost-ready': 'Almost ready',
  'missing-essentials': 'Missing essentials'
}

const mealFilterOptions = ['all', 'breakfast', 'lunch', 'dinner', 'dessert'] as const

type MealFilter = (typeof mealFilterOptions)[number]

const mealLabels: Record<MealFilter, string> = {
  all: 'All',
  breakfast: 'Breakfast',
  lunch: 'Lunch',
  dinner: 'Dinner',
  dessert: 'Dessert'
}

function HeartIcon({ filled }: { filled: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2">
      <path d="M12 21C12 21 4 14.5 4 9.5C4 6.5 6.5 4 9.5 4C11.04 4 12 4.9 12 4.9C12 4.9 12.96 4 14.5 4C17.5 4 20 6.5 20 9.5C20 14.5 12 21 12 21Z" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

function Substitutions({ items }: { items: SubstitutionGroup[] }) {
  return (
    <div className="chip-row have">
      {items.map((item, index) => (
        <span key={index} className="chip-inline">
          {item.recipeName} → use your {item.pantryName}
        </span>
      ))}
    </div>
  )
}

function VerifyList({ items }: { items: VerifyGroup[] }) {
  return (
    <div className="chip-row verify">
      {items.map((item, index) => (
        <span key={index} className="chip-inline">
          verify: {item.recipeName} (you have {item.pantryName ?? 'something similar'})
        </span>
      ))}
    </div>
  )
}

function MissingList({ items }: { items: RecipeIssueGroup[] }) {
  return (
    <div className="chip-row missing">
      {items.map((item, index) => (
        <span key={index} className="chip-inline" title={item.note ?? undefined}>
          missing: {item.name}
          {item.note ? ` (${item.note})` : ''}
        </span>
      ))}
    </div>
  )
}

function RecipeTile({
  recipe,
  favourite,
  onToggleFavourite
}: {
  recipe: RecipeCard
  favourite: boolean
  onToggleFavourite: (id: number, event: MouseEvent) => void
}) {
  return (
    <div className="recipe-card">
      <Link to={`/recipes/${recipe.id}`} className="recipe-card-link">
        {recipe.image ? (
          <img src={recipe.image} alt={recipe.title} />
        ) : (
          <div className="recipe-card-placeholder">No image</div>
        )}
        <div className="recipe-card-body">
          <div className="card-top-row">
            <span className={`category-chip ${recipe.category}`}>
              {categoryLabels[recipe.category]}
            </span>
            {recipe.readyInMinutes !== null && (
              <span className="card-time">
                <ClockIcon /> {recipe.readyInMinutes} min
              </span>
            )}
          </div>
          <h3>{recipe.title}</h3>
          <p className="muted">
            Uses {recipe.usedCount} of your ingredients · {recipe.matchPercent}% required
            ingredients confirmed
            {recipe.quantitiesUnverified ? ' · some quantities unverified' : ''}
          </p>
          {recipe.substitutions.length > 0 && <Substitutions items={recipe.substitutions} />}
          {recipe.verify.length > 0 && <VerifyList items={recipe.verify} />}
          <MissingList items={recipe.missing} />
        </div>
      </Link>
      <button
        type="button"
        className={`fav-btn ${favourite ? 'fav-active' : ''}`}
        title={favourite ? 'Remove from favourites' : 'Save to favourites'}
        onClick={event => onToggleFavourite(recipe.id, event)}
      >
        <HeartIcon filled={favourite} />
      </button>
    </div>
  )
}

export default function HomePage() {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const recipes = useAppSelector(state => state.recipes.recipes)
  const alsoUses = useAppSelector(state => state.recipes.alsoUses)
  const attraction = useAppSelector(state => state.recipes.attraction)
  const strict = useAppSelector(state => state.recipes.strict)
  const pantryEmpty = useAppSelector(state => state.recipes.pantryEmpty)
  const fixtureMode = useAppSelector(state => state.recipes.fixtureMode)
  const offline = useAppSelector(state => state.recipes.offline)
  const notice = useAppSelector(state => state.recipes.notice)
  const restrictionNotice = useAppSelector(state => state.recipes.restrictionNotice)
  const loading = useAppSelector(state => state.recipes.loading)
  const pantryItems = useAppSelector(state => state.pantry.items)
  const favouriteRecipes = useAppSelector(state => state.favourites.favourites)
  const [message, setMessage] = useState('')
  const [mealFilter, setMealFilter] = useState<MealFilter>('all')

  const pantryNames = useMemo(
    () => pantryItems.filter(item => item.isStaple === 0).map(item => item.name),
    [pantryItems]
  )
  const favourites = useMemo(() => new Set(favouriteRecipes.map(item => item.id)), [favouriteRecipes])
  const offlineNotice = offline ? notice ?? 'Offline demo mode' : ''

  useEffect(() => {
    if (!user) return
    dispatch(fetchPantryItems())
    dispatch(fetchFavourites())
  }, [user, dispatch])

  useEffect(() => {
    if (!user) return
    setMessage('')
    dispatch(fetchDiscover())
      .unwrap()
      .catch(err => setMessage(asApiFailure(err).message))
  }, [user, attraction, strict, dispatch])

  async function toggleFavourite(id: number, event: MouseEvent) {
    event.preventDefault()
    event.stopPropagation()
    const currentlySaved = favourites.has(id)
    try {
      if (currentlySaved) {
        await dispatch(removeFavourite(id)).unwrap()
      } else {
        const snippet = [...recipes, ...alsoUses].find(item => item.id === id)
        await dispatch(
          addFavourite({ id, title: snippet?.title ?? '', imageUrl: snippet?.image ?? null })
        ).unwrap()
      }
    } catch (err) {
      setMessage(asApiFailure(err).message)
    }
  }

  function refresh() {
    setMessage('')
    dispatch(fetchDiscover())
      .unwrap()
      .catch(err => setMessage(asApiFailure(err).message))
  }

  if (!user) {
    return (
      <section className="page">
        <div className="hero">
          <h1>What We Eating Today?</h1>
          <p className="tagline">
            Tell us what's in your kitchen — we'll tell you what you can cook tonight, without an
            extra trip to the store.
          </p>
          <div className="hero-actions">
            <Link className="btn-primary" to="/register">
              Create an account
            </Link>
            <Link className="btn-outline" to="/login">
              Log in
            </Link>
          </div>
        </div>
      </section>
    )
  }

  const visibleRecipes = mealFilter === 'all' ? recipes : recipes.filter(recipe => recipe.mealTypes.includes(mealFilter))
  const visibleAlsoUses = mealFilter === 'all' ? alsoUses : alsoUses.filter(recipe => recipe.mealTypes.includes(mealFilter))

  return (
    <section className="page">
      <div className="discover-header">
        <div>
          <h1>Ready for tonight?</h1>
          <p className="muted">
            Sorted: Ready to cook first, then Almost ready, then Missing essentials.
          </p>
        </div>
        <button type="button" className="btn-outline" onClick={refresh} disabled={loading}>
          Refresh
        </button>
      </div>

      {offlineNotice && <div className="offline-badge">{offlineNotice}</div>}
      {fixtureMode && (
        <div className="fixture-badge">
          Archived fixture data — cached sample responses from the recipe service
        </div>
      )}
      {!loading && restrictionNotice && (
        <div className="card warn-panel">
          <p>{restrictionNotice}</p>
        </div>
      )}

      <div className="meal-bar">
        <span className="meal-label">Meal:</span>
        {mealFilterOptions.map(option => (
          <button
            key={option}
            type="button"
            className={`meal-chip ${mealFilter === option ? 'active' : ''}`}
            onClick={() => setMealFilter(option)}
          >
            {mealLabels[option]}
          </button>
        ))}
      </div>

      {pantryNames.length > 0 && (
        <div className="card attraction-bar">
          <p className="attraction-title">
            <strong>Main attraction</strong>{' '}
            <span className="muted">
              — approximate prominence: a featuring recipe matches the title or lists it among its
              first three ingredients
            </span>
          </p>
          <div className="chip-row attraction-chips">
            {pantryNames.map(name => (
              <button
                key={name}
                type="button"
                className={`attraction-chip ${attraction === name ? 'active' : ''}`}
                onClick={() => dispatch(setAttraction(attraction === name ? null : name))}
              >
                {name}
              </button>
            ))}
            {attraction && (
              <button type="button" className="btn-ghost" onClick={() => dispatch(setAttraction(null))}>
                Clear
              </button>
            )}
          </div>
          <label className="strict-toggle">
            <input
              type="checkbox"
              checked={strict}
              disabled={!attraction}
              onChange={e => dispatch(setStrict(e.target.checked))}
            />
            Only show featuring recipes
          </label>
        </div>
      )}

      {loading && <p className="muted">Matching your pantry against recipes…</p>}

      {!loading && message && (
        <div className="card warn-panel">
          <p>{message}</p>
        </div>
      )}

      {!loading && pantryEmpty && (
        <div className="card">
          <p>Your pantry has no non-staple ingredients yet — add a few things you actually have.</p>
          <Link className="btn-primary" to="/pantry">
            Open my pantry
          </Link>
        </div>
      )}

      {!loading && !pantryEmpty && visibleRecipes.length === 0 && visibleAlsoUses.length === 0 && !message && (
        <div className="card">
          {mealFilter !== 'all' ? (
            <p>
              Nothing matches {mealLabels[mealFilter]} with your current filters — try "All",
              clear the Main Attraction, or loosen your dietary preferences.
            </p>
          ) : attraction ? (
            <p>
              Nothing in your current results uses {attraction}. Try clearing the attraction or
              adding more ingredients.
            </p>
          ) : (
            <p>No recipes found for your pantry yet — try adding more common ingredients.</p>
          )}
        </div>
      )}

      {!loading && visibleRecipes.length > 0 && (
        <div className="discover-grid">
          {visibleRecipes.map(recipe => (
            <RecipeTile
              key={recipe.id}
              recipe={recipe}
              favourite={favourites.has(recipe.id)}
              onToggleFavourite={toggleFavourite}
            />
          ))}
        </div>
      )}

      {!loading && visibleAlsoUses.length > 0 && (
        <>
          <h2 className="also-uses-heading">Also uses {attraction}</h2>
          <div className="discover-grid">
            {visibleAlsoUses.map(recipe => (
              <RecipeTile
                key={recipe.id}
                recipe={recipe}
                favourite={favourites.has(recipe.id)}
                onToggleFavourite={toggleFavourite}
              />
            ))}
          </div>
        </>
      )}
    </section>
  )
}
