import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { asApiFailure } from '../api/client'
import { searchCatalog } from '../api/pantry'
import { useAuth } from '../auth/AuthContext'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import {
  banAdminUserThunk,
  createAdminIngredientThunk,
  createAdminRestrictionThunk,
  deleteAdminUserThunk,
  editAdminUserThunk,
  fetchAdminIngredientGroupsThunk,
  fetchAdminIngredientsThunk,
  fetchAdminRestrictionsThunk,
  fetchAdminStatsThunk,
  fetchAdminUsersThunk,
  grantAdminRoleThunk,
  removeAdminIngredientThunk,
  removeAdminRestrictionThunk,
  resetAdminUserPasswordThunk,
  revokeAdminRoleThunk,
  unbanAdminUserThunk,
  updateAdminIngredientThunk
} from '../store/slices/adminSlice'
import type {
  AdminRestriction,
  AdminUser,
  IngredientSuggestion,
  RestrictionKind,
  SimpleIngredient
} from '../types'

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString()
}

type UserActionKind = 'ban' | 'unban' | 'grant' | 'revoke' | 'delete'

interface UserAction {
  kind: UserActionKind
  user: AdminUser
}

const actionLabels: Record<UserActionKind, string> = {
  ban: 'Ban user',
  unban: 'Unban user',
  grant: 'Grant admin',
  revoke: 'Revoke admin',
  delete: 'Delete user'
}

const restrictionKindLabels: Record<RestrictionKind, string> = {
  ingredient: 'ingredient',
  family: 'ingredient family',
  group: 'ingredient group'
}

export default function AdminPage() {
  const { user, loading: authLoading } = useAuth()
  const dispatch = useAppDispatch()
  const users = useAppSelector(state => state.admin.users)
  const stats = useAppSelector(state => state.admin.stats)
  const ingredients = useAppSelector(state => state.admin.ingredients)
  const restrictions = useAppSelector(state => state.admin.restrictions)
  const groups = useAppSelector(state => state.admin.groups)
  const adminLoading = useAppSelector(state => state.admin.loading)
  const accessDenied = useAppSelector(state => state.admin.accessDenied)
  const [notice, setNotice] = useState('')
  const [success, setSuccess] = useState('')
  const [newName, setNewName] = useState('')
  const [editing, setEditing] = useState<{ id: number; name: string } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<SimpleIngredient | null>(null)
  const [userSearch, setUserSearch] = useState('')
  const [roleFilter, setRoleFilter] = useState<'all' | 'user' | 'admin'>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'banned'>('all')
  const [editingUser, setEditingUser] = useState<{ id: number; username: string } | null>(null)
  const [resetUser, setResetUser] = useState<{ id: number; username: string; newPassword: string } | null>(null)
  const [userAction, setUserAction] = useState<UserAction | null>(null)
  const [restrictionKind, setRestrictionKind] = useState<RestrictionKind>('ingredient')
  const [ingredientQuery, setIngredientQuery] = useState('')
  const [ingredientOptions, setIngredientOptions] = useState<IngredientSuggestion[]>([])
  const [selectedIngredient, setSelectedIngredient] = useState<IngredientSuggestion | null>(null)
  const [selectedGroupId, setSelectedGroupId] = useState('')
  const [confirmRemoveRestriction, setConfirmRemoveRestriction] = useState<AdminRestriction | null>(null)

  const isAdminUser = user?.role === 'admin'

  useEffect(() => {
    if (!isAdminUser) return
    setNotice('')
    dispatch(fetchAdminStatsThunk())
    dispatch(fetchAdminIngredientsThunk())
    dispatch(fetchAdminRestrictionsThunk())
    dispatch(fetchAdminIngredientGroupsThunk())
  }, [isAdminUser, dispatch])

  useEffect(() => {
    if (!isAdminUser) return
    dispatch(fetchAdminUsersThunk())
      .unwrap()
      .catch(err => setNotice(asApiFailure(err).message))
  }, [isAdminUser, dispatch])

  if (authLoading) {
    return <p className="muted">Loading…</p>
  }

  if (!isAdminUser || accessDenied) {
    return (
      <section className="page narrow">
        <div className="card">
          <h1>Administrator access required</h1>
          <p className="muted">
            {user ? 'This account does not have administrator access.' : 'Please log in first.'}
          </p>
          <Link to="/" className="btn-outline">
            Back to home
          </Link>
        </div>
      </section>
    )
  }

  const search = userSearch.trim().toLowerCase()
  const visibleUsers = users.filter(row => {
    if (search && !row.username.toLowerCase().includes(search)) return false
    if (roleFilter === 'admin' && !row.isAdmin) return false
    if (roleFilter === 'user' && row.isAdmin) return false
    if (statusFilter === 'banned' && row.bannedAt === null) return false
    if (statusFilter === 'active' && row.bannedAt !== null) return false
    return true
  })

  async function refreshAdminData() {
    const results = await Promise.allSettled([
      dispatch(fetchAdminUsersThunk()).unwrap(),
      dispatch(fetchAdminStatsThunk()).unwrap()
    ])
    for (const result of results) {
      if (result.status === 'rejected') {
        setNotice(asApiFailure(result.reason).message)
      }
    }
  }

  async function handleCreate(event: FormEvent) {
    event.preventDefault()
    setNotice('')
    setSuccess('')
    try {
      await dispatch(createAdminIngredientThunk(newName)).unwrap()
      setNewName('')
    } catch (err) {
      setNotice(asApiFailure(err).message)
    }
  }

  useEffect(() => {
    if (!isAdminUser || restrictionKind === 'group') return
    const query = ingredientQuery.trim()
    if (query.length < 2) {
      setIngredientOptions([])
      return
    }
    let cancelled = false
    searchCatalog(query)
      .then(result => {
        if (!cancelled) {
          setIngredientOptions(
            [result.match, ...result.suggestions].filter(
              (item): item is IngredientSuggestion => Boolean(item)
            )
          )
        }
      })
      .catch(() => {
        if (!cancelled) setIngredientOptions([])
      })
    return () => {
      cancelled = true
    }
  }, [ingredientQuery, restrictionKind, isAdminUser])

  async function handleAddRestriction(event: FormEvent) {
    event.preventDefault()
    setNotice('')
    setSuccess('')
    if (restrictionKind === 'group') {
      const groupId = Number(selectedGroupId)
      if (!Number.isInteger(groupId) || groupId <= 0) {
        setNotice('Choose an ingredient group to restrict.')
        return
      }
      try {
        const created = await dispatch(createAdminRestrictionThunk({ kind: 'group', groupId })).unwrap()
        setSelectedGroupId('')
        setSuccess(`Restricted the ingredient group "${created.name}" (${created.coverage} ingredients).`)
      } catch (err) {
        setNotice(asApiFailure(err).message)
      }
      return
    }
    if (!selectedIngredient) {
      setNotice('Search the catalog and pick an ingredient to restrict.')
      return
    }
    try {
      const created = await dispatch(
        createAdminRestrictionThunk({
          kind: restrictionKind,
          ingredientId: selectedIngredient.id
        })
      ).unwrap()
      setIngredientQuery('')
      setSelectedIngredient(null)
      setIngredientOptions([])
      setSuccess(
        restrictionKind === 'family'
          ? `Restricted the ingredient family "${created.name}" (${created.coverage} ingredients).`
          : `Restricted the ingredient "${created.name}".`
      )
    } catch (err) {
      setNotice(asApiFailure(err).message)
    }
  }

  async function handleRemoveRestriction() {
    if (!confirmRemoveRestriction) return
    setNotice('')
    setSuccess('')
    try {
      await dispatch(
        removeAdminRestrictionThunk({
          kind: confirmRemoveRestriction.kind,
          targetId: confirmRemoveRestriction.targetId
        })
      ).unwrap()
      setSuccess(`Removed the ${restrictionKindLabels[confirmRemoveRestriction.kind]} restriction for "${confirmRemoveRestriction.name}".`)
      setConfirmRemoveRestriction(null)
    } catch (err) {
      setConfirmRemoveRestriction(null)
      setNotice(asApiFailure(err).message)
    }
  }

  async function handleEditSave() {
    if (!editing) return
    setNotice('')
    setSuccess('')
    try {
      await dispatch(updateAdminIngredientThunk({ id: editing.id, name: editing.name })).unwrap()
      setEditing(null)
    } catch (err) {
      setNotice(asApiFailure(err).message)
    }
  }

  async function handleDelete() {
    if (!confirmDelete) return
    setNotice('')
    setSuccess('')
    try {
      await dispatch(removeAdminIngredientThunk(confirmDelete.id)).unwrap()
      setConfirmDelete(null)
    } catch (err) {
      setConfirmDelete(null)
      setNotice(asApiFailure(err).message)
    }
  }

  async function handleEditUserSave() {
    if (!editingUser) return
    setNotice('')
    setSuccess('')
    try {
      await dispatch(editAdminUserThunk({ id: editingUser.id, username: editingUser.username })).unwrap()
      setEditingUser(null)
      setSuccess('Username updated.')
      await refreshAdminData()
    } catch (err) {
      setEditingUser(null)
      setNotice(asApiFailure(err).message)
    }
  }

  async function handleResetPassword(event: FormEvent) {
    event.preventDefault()
    if (!resetUser) return
    setNotice('')
    setSuccess('')
    try {
      await dispatch(resetAdminUserPasswordThunk({ id: resetUser.id, newPassword: resetUser.newPassword })).unwrap()
      setResetUser(null)
      setSuccess('Password reset. Deliver the new password to the account owner through a private channel.')
      await refreshAdminData()
    } catch (err) {
      setNotice(asApiFailure(err).message)
    }
  }

  async function handleUserActionConfirm() {
    if (!userAction) return
    setNotice('')
    setSuccess('')
    const target = userAction.user
    const actions = {
      ban: banAdminUserThunk,
      unban: unbanAdminUserThunk
    }
    try {
      if (userAction.kind === 'ban') {
        await dispatch(actions.ban(target.id)).unwrap()
        setSuccess(`Banned ${target.username}. Their sessions and tokens stopped working immediately.`)
      } else if (userAction.kind === 'unban') {
        await dispatch(actions.unban(target.id)).unwrap()
        setSuccess(`Unbanned ${target.username}. They must log in again.`)
      } else if (userAction.kind === 'grant') {
        await dispatch(grantAdminRoleThunk(target.id)).unwrap()
        setSuccess(`Granted administrator privileges to ${target.username}.`)
      } else if (userAction.kind === 'revoke') {
        await dispatch(revokeAdminRoleThunk(target.id)).unwrap()
        setSuccess(`Revoked administrator privileges from ${target.username}.`)
      } else {
        await dispatch(deleteAdminUserThunk(target.id)).unwrap()
        setSuccess(`Deleted ${target.username}.`)
      }
      setUserAction(null)
      await refreshAdminData()
    } catch (err) {
      setUserAction(null)
      setNotice(asApiFailure(err).message)
    }
  }

  function actionConfirmText(kind: UserActionKind, target: AdminUser): string {
    if (kind === 'delete') {
      return `Delete ${target.username}? This permanently removes the account and all of its pantry, preferences and favourites records.`
    }
    if (kind === 'ban') {
      return `Ban ${target.username}? They will be logged out immediately and cannot sign in again until unbanned.`
    }
    if (kind === 'unban') {
      return `Unban ${target.username}? They can log in again with their current password.`
    }
    if (kind === 'grant') {
      return `Grant administrator privileges to ${target.username}?`
    }
    return `Revoke administrator privileges from ${target.username}?`
  }

  return (
    <section className="page">
      <h1>Admin</h1>
      {notice && <p className="error">{notice}</p>}
      {success && !notice && <p className="muted">{success}</p>}
      {adminLoading && !stats ? (
        <p className="muted">Loading admin data…</p>
      ) : (
        <>
          <div className="card">
            <h2>Statistics</h2>
            {stats && (
              <ul className="stat-list">
                <li>Users: {stats.users}</li>
                <li>Ingredients: {stats.ingredients}</li>
                <li>Pantry entries: {stats.pantryItems}</li>
                <li>Favourites: {stats.favourites}</li>
                <li>Administrators: {stats.admins}</li>
              </ul>
            )}
          </div>
          <div className="card">
            <h2>Ingredient Restrictions</h2>
            <p className="muted small-note">
              Blocked ingredients hide recipes from every user across all recipe sources — live,
              cached and offline results alike. An <strong>ingredient</strong> restriction blocks the
              exact catalog entry; an <strong>ingredient family</strong> also blocks every child
              below it (e.g. mushroom → button, cremini, portobello, shiitake); an{' '}
              <strong>ingredient group</strong> blocks its listed members.
            </p>
            <form className="form admin-form" onSubmit={handleAddRestriction}>
              <label>
                Restriction type
                <select
                  value={restrictionKind}
                  onChange={e => {
                    setRestrictionKind(e.target.value as RestrictionKind)
                    setIngredientOptions([])
                  }}
                >
                  <option value="ingredient">Ingredient (exact)</option>
                  <option value="family">Ingredient family (with children)</option>
                  <option value="group">Ingredient group</option>
                </select>
              </label>
              {restrictionKind === 'group' ? (
                <label>
                  Ingredient group
                  <select value={selectedGroupId} onChange={e => setSelectedGroupId(e.target.value)}>
                    <option value="">Choose a group…</option>
                    {groups.map(group => (
                      <option key={group.id} value={group.id}>
                        {group.name} ({group.members} ingredients)
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <label>
                  Search ingredient
                  <input
                    value={ingredientQuery}
                    onChange={e => {
                      setIngredientQuery(e.target.value)
                      setSelectedIngredient(null)
                    }}
                    placeholder="e.g. mushroom"
                  />
                </label>
              )}
              {restrictionKind !== 'group' && !selectedIngredient && ingredientOptions.length > 0 && (
                <ul className="admin-ingredient-suggestions">
                  {ingredientOptions.map(option => (
                    <li key={option.id}>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => {
                          setSelectedIngredient(option)
                          setIngredientQuery(option.name)
                          setIngredientOptions([])
                        }}
                      >
                        {option.name}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <button type="submit" className="btn-outline">
                Add restriction
              </button>
            </form>
            {restrictions.length === 0 ? (
              <p className="muted">
                Nothing is globally restricted yet — all ingredients are eligible for every user.
              </p>
            ) : (
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Target</th>
                    <th>Ingredients blocked</th>
                    <th>Added</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {restrictions.map(restriction => (
                    <tr key={`${restriction.kind}-${restriction.targetId}`}>
                      <td>{restrictionKindLabels[restriction.kind]}</td>
                      <td>{restriction.name}</td>
                      <td>{restriction.coverage}</td>
                      <td>{formatDate(String(restriction.createdAt))}</td>
                      <td>
                        <button
                          type="button"
                          className="btn-ghost"
                          onClick={() => setConfirmRemoveRestriction(restriction)}
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          {confirmRemoveRestriction && (
            <div className="card">
              <p>
                Remove this {restrictionKindLabels[confirmRemoveRestriction.kind]} restriction?{' '}
                Recipes using {confirmRemoveRestriction.name} become eligible again for every user
                immediately.
              </p>
              <button type="button" className="btn-outline" onClick={handleRemoveRestriction}>
                Yes, remove
              </button>
              <button type="button" className="btn-ghost" onClick={() => setConfirmRemoveRestriction(null)}>
                Cancel
              </button>
            </div>
          )}
          <div className="card">
            <h2>User management</h2>
            <form
              className="form"
              onSubmit={event => {
                event.preventDefault()
              }}
            >
              <label>
                Search usernames
                <input
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  placeholder="e.g. demo"
                />
              </label>
              <label>
                Status
                <select value={statusFilter} onChange={e => setStatusFilter(e.target.value as typeof statusFilter)}>
                  <option value="all">All</option>
                  <option value="active">Active</option>
                  <option value="banned">Banned</option>
                </select>
              </label>
              <label>
                Role
                <select value={roleFilter} onChange={e => setRoleFilter(e.target.value as typeof roleFilter)}>
                  <option value="all">All</option>
                  <option value="user">Users</option>
                  <option value="admin">Admins</option>
                </select>
              </label>
            </form>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Username</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {visibleUsers.map(row => (
                  <tr key={row.id}>
                    <td>{row.id}</td>
                    <td>{row.username}</td>
                    <td>{row.isAdmin ? 'admin' : 'user'}</td>
                    <td>{row.bannedAt ? `banned ${formatDate(row.bannedAt)}` : 'active'}</td>
                    <td>{formatDate(row.createdAt)}</td>
                    <td>
                      {editingUser && editingUser.id === row.id ? (
                        <>
                          <input
                            value={editingUser.username}
                            onChange={e => setEditingUser({ ...editingUser, username: e.target.value })}
                          />
                          <button type="button" className="btn-ghost" onClick={handleEditUserSave}>
                            Save
                          </button>
                          <button type="button" className="btn-ghost" onClick={() => setEditingUser(null)}>
                            Cancel
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() => setEditingUser({ id: row.id, username: row.username })}
                          >
                            Edit
                          </button>
                          {row.bannedAt ? (
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() => setUserAction({ kind: 'unban', user: row })}
                            >
                              Unban
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() => setUserAction({ kind: 'ban', user: row })}
                            >
                              Ban
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn-ghost"
                            onClick={() =>
                              setResetUser({ id: row.id, username: row.username, newPassword: '' })
                            }
                          >
                            Reset password
                          </button>
                          {row.isAdmin ? (
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() => setUserAction({ kind: 'revoke', user: row })}
                            >
                              Revoke admin
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() => setUserAction({ kind: 'grant', user: row })}
                            >
                              Grant admin
                            </button>
                          )}
                          {user?.id !== row.id && (
                            <button
                              type="button"
                              className="btn-ghost"
                              onClick={() => setUserAction({ kind: 'delete', user: row })}
                            >
                              Delete
                            </button>
                          )}
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {visibleUsers.length === 0 && <p className="muted">No users match the current filters.</p>}
          </div>
          {resetUser && (
            <div className="card">
              <h2>Reset password for {resetUser.username}</h2>
              <p className="muted small-note">
                Enter a temporary password manually. Deliver it to the account owner through an
                appropriate private channel — it is stored hashed and cannot be read back. The reset
                signs out all of their current sessions and tokens.
              </p>
              <form className="form admin-form" onSubmit={handleResetPassword}>
                <label>
                  New temporary password
                  <input
                    value={resetUser.newPassword}
                    onChange={e => setResetUser({ ...resetUser, newPassword: e.target.value })}
                    required
                    minLength={6}
                  />
                </label>
                <button type="submit" className="btn-outline">
                  Reset password
                </button>
                <button type="button" className="btn-ghost" onClick={() => setResetUser(null)}>
                  Cancel
                </button>
              </form>
            </div>
          )}
          {userAction && (
            <div className="card">
              <p>
                {actionConfirmText(userAction.kind, userAction.user)}
              </p>
              <button type="button" className="btn-outline" onClick={handleUserActionConfirm}>
                {actionLabels[userAction.kind]}
              </button>
              <button type="button" className="btn-ghost" onClick={() => setUserAction(null)}>
                Cancel
              </button>
            </div>
          )}
          <div className="card">
            <h2>Ingredients</h2>
            <form className="form admin-form" onSubmit={handleCreate}>
              <label>
                Ingredient name
                <input
                  value={newName}
                  onChange={e => setNewName(e.target.value)}
                  placeholder="e.g. fennel"
                  required
                />
              </label>
              <button type="submit" className="btn-outline">
                Add ingredient
              </button>
            </form>
            <ul className="admin-ingredients">
              {ingredients.map(item => (
                <li key={item.id} className="admin-ingredient-row">
                  {editing && editing.id === item.id ? (
                    <>
                      <input
                        value={editing.name}
                        onChange={e => setEditing({ ...editing, name: e.target.value })}
                      />
                      <button type="button" className="btn-outline" onClick={handleEditSave}>
                        Save
                      </button>
                      <button type="button" className="btn-ghost" onClick={() => setEditing(null)}>
                        Cancel
                      </button>
                    </>
                  ) : (
                    <>
                      <span>{item.name}</span>
                      {item.isStaple ? <span className="muted">staple</span> : null}
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => setEditing({ id: item.id, name: item.name })}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn-ghost"
                        onClick={() => setConfirmDelete(item)}
                      >
                        Remove
                      </button>
                    </>
                  )}
                </li>
              ))}
            </ul>
          </div>
          {confirmDelete && (
            <div className="card">
              <p>
                Delete {confirmDelete.name}? This fails if the ingredient is used by pantries,
                aliases, groups, substitutions, exclusions, or child ingredients.
              </p>
              <button type="button" className="btn-outline" onClick={handleDelete}>
                Yes, delete
              </button>
              <button type="button" className="btn-ghost" onClick={() => setConfirmDelete(null)}>
                Cancel
              </button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
