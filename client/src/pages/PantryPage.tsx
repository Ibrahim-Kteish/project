import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { searchCatalog } from '../api/pantry'
import { asApiFailure } from '../api/client'
import { UNIT_OPTIONS } from '../constants'
import { useAuth } from '../auth/AuthContext'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import {
  addPantryItem,
  fetchPantryItems,
  removePantryItem,
  updatePantryItem
} from '../store/slices/pantrySlice'
import type { PantryItem } from '../types'

interface EditingState {
  id: number
  name: string
  quantityText: string
  unit: string
}

interface DuplicateState {
  existingId: number
  existingLabel: string
  incomingName: string
  incomingQuantity: number | null
  incomingUnit: string | null
  canAddTogether: boolean
  combined: number | null
}

function parseQuantityText(value: string): number | null | 'invalid' {
  const text = value.trim()
  if (text === '') return null
  const parsed = Number(text)
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 99999999) return 'invalid'
  return Math.round(parsed * 100) / 100
}

function formatAmount(quantity: number | null, unit: string | null): string {
  if (quantity === null && unit === null) return 'quantity not set'
  if (quantity === null) return `unspecified (${unit})`
  return unit ? `${quantity} ${unit}` : `${quantity}`
}

export default function PantryPage() {
  const { user } = useAuth()
  const dispatch = useAppDispatch()
  const items = useAppSelector(state => state.pantry.items)
  const loading = useAppSelector(state => state.pantry.loading)
  const [notice, setNotice] = useState('')
  const [ingredientQuery, setIngredientQuery] = useState('')
  const [quantityText, setQuantityText] = useState('')
  const [unit, setUnit] = useState('')
  const [suggestions, setSuggestions] = useState<{ id: number; name: string }[]>([])
  const [fuzzyMatches, setFuzzyMatches] = useState<{ id: number; name: string }[]>([])
  const [suggestionsOpen, setSuggestionsOpen] = useState(false)
  const [editing, setEditing] = useState<EditingState | null>(null)
  const [pending, setPending] = useState<DuplicateState | null>(null)
  const [zeroRemoval, setZeroRemoval] = useState<{ id: number; name: string } | null>(null)

  useEffect(() => {
    if (!user) return
    dispatch(fetchPantryItems())
      .unwrap()
      .catch(err => setNotice(asApiFailure(err).message))
  }, [user, dispatch])

  useEffect(() => {
    const query = ingredientQuery.trim()
    if (!query) {
      setSuggestions([])
      setFuzzyMatches([])
      setSuggestionsOpen(false)
      return
    }
    let cancelled = false
    const timer = setTimeout(async () => {
      try {
        const data = await searchCatalog(query)
        if (cancelled || ingredientQuery.trim() !== query) return
        setSuggestions(data.suggestions)
        setFuzzyMatches(data.fuzzy.map(item => ({ id: item.id, name: item.name })))
        setSuggestionsOpen(true)
      } catch {
        if (cancelled) return
        setSuggestions([])
        setFuzzyMatches([])
        setSuggestionsOpen(false)
      }
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [ingredientQuery])

  if (!user) {
    return (
      <section className="page narrow">
        <h1>My Pantry</h1>
        <div className="card">
          <p className="muted">Please log in to manage your pantry.</p>
        </div>
      </section>
    )
  }

  function pickSuggestion(name: string) {
    setIngredientQuery(name)
    setSuggestionsOpen(false)
  }

  function resetForm() {
    setIngredientQuery('')
    setQuantityText('')
    setUnit('')
    setSuggestionsOpen(false)
    setFuzzyMatches([])
  }

  async function handleAdd(event: FormEvent) {
    event.preventDefault()
    setNotice('')
    const name = ingredientQuery.trim()
    if (!name) {
      setNotice('Type an ingredient name first.')
      return
    }
    const parsed = parseQuantityText(quantityText)
    if (parsed === 'invalid') {
      setNotice('Quantity must be a non-negative number.')
      return
    }
    if (parsed === 0) {
      setNotice('A quantity of 0 means out of stock — add it with a positive amount, or leave the quantity empty.')
      return
    }
    try {
      await dispatch(addPantryItem({ ingredientName: name, quantity: parsed, unit: unit || null })).unwrap()
      resetForm()
    } catch (err) {
      const failure = asApiFailure(err)
      if (failure.status === 409 && failure.body) {
        const existing = failure.body.existing as
          | { id: number; quantity: number | null; unit: string | null }
          | undefined
        if (existing) {
          const canAddTogether = failure.body.canAddTogether === true
          const combined =
            canAddTogether && parsed !== null && existing.quantity !== null
              ? Math.round((existing.quantity + parsed) * 100) / 100
              : null
          setPending({
            existingId: existing.id,
            existingLabel: formatAmount(existing.quantity, existing.unit),
            incomingName: name,
            incomingQuantity: parsed,
            incomingUnit: unit || null,
            canAddTogether,
            combined
          })
          resetForm()
          return
        }
      }
      setNotice(failure.message)
    }
  }

  async function handlePendingReplace() {
    if (!pending) return
    try {
      await dispatch(
        updatePantryItem({
          id: pending.existingId,
          body: { quantity: pending.incomingQuantity, unit: pending.incomingUnit }
        })
      ).unwrap()
      setPending(null)
    } catch (err) {
      setNotice(asApiFailure(err).message)
    }
  }

  async function handlePendingMerge() {
    if (!pending) return
    try {
      await dispatch(
        updatePantryItem({
          id: pending.existingId,
          body: { mode: 'add', quantity: pending.incomingQuantity, unit: pending.incomingUnit }
        })
      ).unwrap()
      setPending(null)
    } catch (err) {
      setNotice(asApiFailure(err).message)
    }
  }

  function startEditing(item: PantryItem) {
    setEditing({
      id: item.id,
      name: item.name,
      quantityText: item.quantity === null ? '' : String(item.quantity),
      unit: item.unit ?? ''
    })
    setPending(null)
    setNotice('')
  }

  async function handleEditSave() {
    if (!editing) return
    const parsed = parseQuantityText(editing.quantityText)
    if (parsed === 'invalid') {
      setNotice('Quantity must be a non-negative number.')
      return
    }
    if (parsed === 0) {
      setZeroRemoval({ id: editing.id, name: editing.name })
      return
    }
    try {
      await dispatch(
        updatePantryItem({ id: editing.id, body: { quantity: parsed, unit: editing.unit || null } })
      ).unwrap()
      setEditing(null)
      setNotice('')
    } catch (err) {
      setNotice(asApiFailure(err).message)
    }
  }

  async function handleZeroRemove() {
    if (!zeroRemoval) return
    try {
      await dispatch(removePantryItem(zeroRemoval.id)).unwrap()
      if (editing?.id === zeroRemoval.id) setEditing(null)
      setZeroRemoval(null)
      setNotice('')
    } catch (err) {
      setNotice(asApiFailure(err).message)
    }
  }

  function handleZeroKeep() {
    setZeroRemoval(null)
    setEditing(null)
  }

  async function handleRemove(id: number) {
    setNotice('')
    try {
      await dispatch(removePantryItem(id)).unwrap()
      if (editing?.id === id) setEditing(null)
    } catch (err) {
      setNotice(asApiFailure(err).message)
    }
  }

  return (
    <section className="page">
      <h1>My Pantry</h1>
      <p className="muted">
        Stock your virtual kitchen. Quantities are optional — add them whenever you know them.
      </p>

      <form className="card pantry-form" onSubmit={handleAdd}>
        <div className="ingredient-field">
          <label htmlFor="ingredient-input">Ingredient</label>
          <input
            id="ingredient-input"
            value={ingredientQuery}
            placeholder="e.g. chicken breast, tomatoes, fennel…"
            autoComplete="off"
            onChange={e => setIngredientQuery(e.target.value)}
            onFocus={() =>
              setSuggestionsOpen(ingredientQuery.trim().length > 0)
            }
            onBlur={() => setSuggestionsOpen(false)}
          />
          {suggestionsOpen && (suggestions.length > 0 || fuzzyMatches.length > 0) && (
            <ul className="autocomplete">
              {suggestions.map(suggestion => (
                <li key={suggestion.id} onMouseDown={() => pickSuggestion(suggestion.name)}>
                  {suggestion.name}
                </li>
              ))}
              {fuzzyMatches.length > 0 && (
                <li className="fuzzy-label" aria-hidden="true">
                  Similar spellings
                </li>
              )}
              {fuzzyMatches.map(match => (
                <li key={`fuzzy-${match.id}`} onMouseDown={() => pickSuggestion(match.name)}>
                  {match.name}
                  <span className="fuzzy-tag">similar spelling</span>
                </li>
              ))}
            </ul>
          )}
          {suggestionsOpen && suggestions.length === 0 && fuzzyMatches.length === 0 && (
            <ul className="autocomplete">
              <li className="autocomplete-hint" aria-hidden="true">
                Not in the catalog yet — press "Add to pantry" to create it
              </li>
            </ul>
          )}
        </div>
        <label className="small-field">
          Quantity <span className="muted">(optional)</span>
          <input
            type="number"
            min="0"
            step="any"
            value={quantityText}
            placeholder="—"
            onChange={e => setQuantityText(e.target.value)}
          />
        </label>
        <label className="small-field">
          Unit <span className="muted">(optional)</span>
          <select value={unit} onChange={e => setUnit(e.target.value)}>
            <option value="">—</option>
            {UNIT_OPTIONS.map(option => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </label>
        <button type="submit" className="btn-primary">
          Add to pantry
        </button>
      </form>

      {pending && (
        <div className="card merge-panel">
          <p>
            <strong>{pending.incomingName}</strong> is already in your pantry — currently{' '}
            {pending.existingLabel}.
          </p>
          <div className="row-actions">
            {pending.incomingQuantity !== null && (
              <button type="button" className="btn-primary" onClick={handlePendingReplace}>
                Set {formatAmount(pending.incomingQuantity, pending.incomingUnit)}
              </button>
            )}
            {pending.canAddTogether && pending.combined !== null && (
              <button type="button" className="btn-outline" onClick={handlePendingMerge}>
                Add together → {formatAmount(pending.combined, pending.incomingUnit)}
              </button>
            )}
            <button type="button" className="btn-ghost" onClick={() => setPending(null)}>
              Keep as is
            </button>
          </div>
        </div>
      )}

      {zeroRemoval && (
        <div className="card merge-panel">
          <p>
            <strong>{zeroRemoval.name}</strong> is set to 0 — in this pantry, that means out of
            stock.
          </p>
          <div className="row-actions">
            <button type="button" className="btn-danger" onClick={handleZeroRemove}>
              Remove from pantry
            </button>
            <button type="button" className="btn-ghost" onClick={handleZeroKeep}>
              Keep it
            </button>
          </div>
        </div>
      )}

      {notice && <p className="error">{notice}</p>}

      {loading ? (
        <p className="muted">Loading your pantry…</p>
      ) : (
        <div className="card pantry-list">
          {items.length === 0 ? (
            <p className="muted">Your pantry is empty — add your first ingredient above.</p>
          ) : (
            <ul>
              {items.map(item => (
                <li key={item.id} className="pantry-row">
                  {editing?.id === item.id ? (
                    <>
                      <span className="item-name">{item.name}</span>
                      {item.isStaple === 1 && <span className="chip-staple">staple</span>}
                      <input
                        className="edit-qty"
                        type="number"
                        min="0"
                        step="any"
                        value={editing.quantityText}
                        placeholder="—"
                        onChange={e =>
                          setEditing({ ...editing, quantityText: e.target.value })
                        }
                      />
                      <select
                        className="edit-unit"
                        value={editing.unit}
                        onChange={e => setEditing({ ...editing, unit: e.target.value })}
                      >
                        <option value="">—</option>
                        {UNIT_OPTIONS.map(option => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                      <div className="row-actions">
                        <button type="button" className="btn-primary" onClick={handleEditSave}>
                          Save
                        </button>
                        <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>
                          Cancel
                        </button>
                      </div>
                    </>
                  ) : (
                    <>
                      <span className="item-name">{item.name}</span>
                      {item.isStaple === 1 && <span className="chip-staple">staple</span>}
                      <span className="item-amount">
                        {formatAmount(item.quantity, item.unit)}
                      </span>
                      <div className="row-actions">
                        <button type="button" className="btn-ghost" onClick={() => startEditing(item)}>
                          Edit
                        </button>
                        <button
                          type="button"
                          className="btn-danger"
                          onClick={() => handleRemove(item.id)}
                        >
                          Remove
                        </button>
                      </div>
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}
