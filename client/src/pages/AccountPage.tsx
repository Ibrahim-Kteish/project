import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { searchCatalog } from '../api/pantry'
import { asApiFailure } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { fetchPreferences, savePreferences } from '../store/slices/preferencesSlice'
import { changeOwnPassword } from '../store/slices/authSlice'

const dietLabels: Record<string, string> = {
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
  gluten_free: 'Gluten-free',
  dairy_free: 'Dairy-free'
}

export default function AccountPage() {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const preferences = useAppSelector(state => state.preferences.preferences)
  const [exclusionQuery, setExclusionQuery] = useState('')
  const [suggestions, setSuggestions] = useState<{ id: number; name: string }[]>([])
  const [suggestionsOpen, setSuggestionsOpen] = useState(false)
  const [noCatalogHint, setNoCatalogHint] = useState(false)
  const [notice, setNotice] = useState('')
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')

  const diets = preferences?.diets ?? []
  const exclusions = preferences?.exclusions ?? []
  const allowedDiets = preferences?.allowedDiets ?? []

  useEffect(() => {
    if (!user) return
    dispatch(fetchPreferences())
      .unwrap()
      .catch(err => setNotice(asApiFailure(err).message))
  }, [user, dispatch])

  useEffect(() => {
    const query = exclusionQuery.trim()
    if (!query) {
      setSuggestions([])
      setSuggestionsOpen(false)
      return
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const data = await searchCatalog(query)
        if (cancelled || exclusionQuery.trim() !== query) return
        setSuggestions(data.suggestions)
        setSuggestionsOpen(data.suggestions.length > 0 || data.fuzzy.length > 0 || data.match === null)
        setNoCatalogHint(data.suggestions.length === 0 && data.fuzzy.length === 0)
      } catch {
        if (cancelled) return
        setSuggestions([])
        setSuggestionsOpen(false)
        setNoCatalogHint(false)
      }
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [exclusionQuery])

  if (!user) {
    return (
      <section className="page narrow">
        <h1>Account</h1>
        <div className="card">
          <p className="muted">Please log in to manage your account.</p>
        </div>
      </section>
    )
  }

  async function persist(nextDiets: string[], nextExclusions: { ingredientId: number; name: string }[]) {
    setNotice('')
    try {
      await dispatch(savePreferences({ diets: nextDiets, exclusions: nextExclusions })).unwrap()
    } catch (err) {
      setNotice(asApiFailure(err).message)
    }
  }

  async function toggleDiet(diet: string) {
    if (!preferences) return
    const next = preferences.diets.includes(diet)
      ? preferences.diets.filter(item => item !== diet)
      : [...preferences.diets, diet]
    await persist(next, preferences.exclusions)
  }

  async function pickExclusion(name: string) {
    if (!preferences) return
    setSuggestionsOpen(false)
    setExclusionQuery('')
    if (preferences.exclusions.some(item => item.name === name)) {
      setNotice('')
      return
    }
    const search = await searchCatalog(name)
    if (!search.match) {
      setNotice('Choose an ingredient from the list so the exclusion matches the catalog exactly.')
      return
    }
    await persist(preferences.diets, [
      ...preferences.exclusions,
      { ingredientId: search.match.id, name: search.match.name }
    ])
  }

  async function removeExclusion(ingredientId: number) {
    if (!preferences) return
    await persist(
      preferences.diets,
      preferences.exclusions.filter(item => item.ingredientId !== ingredientId)
    )
  }

  async function handleChangePassword(event: FormEvent) {
    event.preventDefault()
    setNotice('')
    setPasswordSuccess('')
    try {
      const result = await dispatch(
        changeOwnPassword({ currentPassword, newPassword, confirmPassword })
      ).unwrap()
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
      setPasswordSuccess(`${result.message} You stay logged in on this device.`)
    } catch (err) {
      setPasswordSuccess('')
      setNotice(asApiFailure(err).message)
    }
  }

  return (
    <section className="page narrow wide">
      <h1>Account</h1>
      <div className="card">
        <p>
          Logged in as <strong>{user.username}</strong>
        </p>
      </div>

      <div className="card">
        <h2>Change password</h2>
        <form className="form" onSubmit={handleChangePassword}>
          <label>
            Current password
            <input
              type="password"
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <label>
            New password
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              autoComplete="new-password"
              required
              minLength={6}
            />
          </label>
          <label>
            Confirm new password
            <input
              type="password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              autoComplete="new-password"
              required
              minLength={6}
            />
          </label>
          <button type="submit" className="btn-outline">
            Change password
          </button>
        </form>
        <p className="muted small-note">
          Changing the password signs out your other sessions and devices. You stay logged in here.
        </p>
        {passwordSuccess && <p className="muted">{passwordSuccess}</p>}
      </div>

      <div className="card">
        <h2>Dietary preferences</h2>
        <div className="preference-grid">
          {allowedDiets.map(diet => (
            <label key={diet} className="preference-option">
              <input
                type="checkbox"
                checked={diets.includes(diet)}
                onChange={() => toggleDiet(diet)}
              />
              {dietLabels[diet] ?? diet}
            </label>
          ))}
        </div>
        <p className="muted small-note">
          Preferences are filtered strictly: recipes without confirming dietary metadata are left
          out rather than labelled compliant.
        </p>
      </div>

      <div className="card">
        <h2>Ingredient exclusions</h2>
        <div className="exclusion-input">
          <input
            value={exclusionQuery}
            placeholder="e.g. mushrooms, peanuts…"
            autoComplete="off"
            onChange={e => setExclusionQuery(e.target.value)}
            onFocus={() => suggestions.length > 0 && setSuggestionsOpen(true)}
            onBlur={() => setSuggestionsOpen(false)}
          />
          {suggestionsOpen && (
            <ul className="autocomplete">
              {suggestions.map(suggestion => (
                <li key={suggestion.id} onMouseDown={() => pickExclusion(suggestion.name)}>
                  {suggestion.name}
                </li>
              ))}
              {noCatalogHint && (
                <li className="autocomplete-hint" aria-hidden="true">
                  No catalog match — pick an item from the list for a reliable exclusion
                </li>
              )}
            </ul>
          )}
        </div>
        {exclusions.length > 0 && (
          <div className="chip-row missing exclusions-list">
            {exclusions.map(item => (
              <span key={item.ingredientId} className="chip-inline">
                {item.name}
                <button
                  type="button"
                  className="chip-remove"
                  onClick={() => removeExclusion(item.ingredientId)}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}
        <p className="muted small-note">
          Exclusions are matched against recipe ingredients, including varieties (excluding
          "mushroom" also removes button mushrooms). Important: this is an indication only — the
          app cannot guarantee a recipe is medically safe for allergies. Always check the
          ingredient list yourself.
        </p>
      </div>

      {notice && <p className="error">{notice}</p>}
    </section>
  )
}
