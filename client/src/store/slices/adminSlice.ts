import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import {
  createAdminIngredient,
  createAdminRestriction,
  fetchAdminIngredientGroups,
  fetchAdminIngredients,
  fetchAdminRestrictions,
  fetchAdminStats,
  fetchAdminUsers,
  removeAdminIngredient,
  removeAdminRestriction,
  removeAdminUser,
  resetAdminUserPassword,
  setAdminUserBan,
  setAdminUserRole,
  updateAdminIngredient,
  updateAdminUser
} from '../../api/admin'
import { toApiFailure } from '../../api/client'
import { logoutUser } from './authSlice'
import type { ApiFailure } from '../../api/client'
import type {
  AdminGroupInfo,
  AdminRestriction,
  AdminStats,
  AdminUser,
  CreateRestrictionBody,
  RestrictionKind,
  SimpleIngredient
} from '../../types'

export interface AdminState {
  users: AdminUser[]
  stats: AdminStats | null
  ingredients: SimpleIngredient[]
  restrictions: AdminRestriction[]
  groups: AdminGroupInfo[]
  loading: boolean
  accessDenied: boolean
}

const initialState: AdminState = {
  users: [],
  stats: null,
  ingredients: [],
  restrictions: [],
  groups: [],
  loading: true,
  accessDenied: false
}

export const fetchAdminUsersThunk = createAsyncThunk<AdminUser[], void, { rejectValue: ApiFailure }>(
  'admin/users',
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchAdminUsers()
      return data.users
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const fetchAdminStatsThunk = createAsyncThunk<AdminStats, void, { rejectValue: ApiFailure }>(
  'admin/stats',
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchAdminStats()
      return data.stats
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const fetchAdminIngredientsThunk = createAsyncThunk<
  SimpleIngredient[],
  void,
  { rejectValue: ApiFailure }
>('admin/ingredients', async (_, { rejectWithValue }) => {
  try {
    const data = await fetchAdminIngredients()
    return data.ingredients
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const createAdminIngredientThunk = createAsyncThunk<
  SimpleIngredient,
  string,
  { rejectValue: ApiFailure }
>('admin/createIngredient', async (name, { rejectWithValue }) => {
  try {
    const data = await createAdminIngredient(name)
    return data.ingredient
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const updateAdminIngredientThunk = createAsyncThunk<
  SimpleIngredient,
  { id: number; name: string },
  { rejectValue: ApiFailure }
>('admin/updateIngredient', async ({ id, name }, { rejectWithValue }) => {
  try {
    const data = await updateAdminIngredient(id, name)
    return data.ingredient
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const removeAdminIngredientThunk = createAsyncThunk<
  number,
  number,
  { rejectValue: ApiFailure }
>('admin/removeIngredient', async (id, { rejectWithValue }) => {
  try {
    await removeAdminIngredient(id)
    return id
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const editAdminUserThunk = createAsyncThunk<
  { id: number; username: string },
  { id: number; username: string },
  { rejectValue: ApiFailure }
>('admin/editUser', async ({ id, username }, { rejectWithValue }) => {
  try {
    const data = await updateAdminUser(id, username)
    return { id, username: data.user.username }
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export interface AdminActionResult {
  ok: true
}

export const banAdminUserThunk = createAsyncThunk<AdminActionResult, number, { rejectValue: ApiFailure }>(
  'admin/banUser',
  async (id, { rejectWithValue }) => {
    try {
      await setAdminUserBan(id, true)
      return { ok: true }
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const unbanAdminUserThunk = createAsyncThunk<
  AdminActionResult,
  number,
  { rejectValue: ApiFailure }
>('admin/unbanUser', async (id, { rejectWithValue }) => {
  try {
    await setAdminUserBan(id, false)
    return { ok: true }
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const resetAdminUserPasswordThunk = createAsyncThunk<
  string,
  { id: number; newPassword: string },
  { rejectValue: ApiFailure }
>('admin/resetUserPassword', async ({ id, newPassword }, { rejectWithValue }) => {
  try {
    const data = await resetAdminUserPassword(id, newPassword)
    return data.message
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const grantAdminRoleThunk = createAsyncThunk<
  AdminActionResult,
  number,
  { rejectValue: ApiFailure }
>('admin/grantRole', async (id, { rejectWithValue }) => {
  try {
    await setAdminUserRole(id, true)
    return { ok: true }
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const revokeAdminRoleThunk = createAsyncThunk<
  AdminActionResult,
  number,
  { rejectValue: ApiFailure }
>('admin/revokeRole', async (id, { rejectWithValue }) => {
  try {
    await setAdminUserRole(id, false)
    return { ok: true }
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const deleteAdminUserThunk = createAsyncThunk<
  { id: number; username: string },
  number,
  { rejectValue: ApiFailure }
>('admin/deleteUser', async (id, { rejectWithValue }) => {
  try {
    const data = await removeAdminUser(id)
    return data.deleted
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const fetchAdminRestrictionsThunk = createAsyncThunk<
  AdminRestriction[],
  void,
  { rejectValue: ApiFailure }
>('admin/restrictions', async (_, { rejectWithValue }) => {
  try {
    const data = await fetchAdminRestrictions()
    return data.restrictions
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const fetchAdminIngredientGroupsThunk = createAsyncThunk<
  AdminGroupInfo[],
  void,
  { rejectValue: ApiFailure }
>('admin/ingredientGroups', async (_, { rejectWithValue }) => {
  try {
    const data = await fetchAdminIngredientGroups()
    return data.groups
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const createAdminRestrictionThunk = createAsyncThunk<
  AdminRestriction,
  CreateRestrictionBody,
  { rejectValue: ApiFailure }
>('admin/createRestriction', async (body, { rejectWithValue }) => {
  try {
    const data = await createAdminRestriction(body)
    return data.restriction
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const removeAdminRestrictionThunk = createAsyncThunk<
  { kind: RestrictionKind; targetId: number },
  { kind: RestrictionKind; targetId: number },
  { rejectValue: ApiFailure }
>('admin/removeRestriction', async ({ kind, targetId }, { rejectWithValue }) => {
  try {
    await removeAdminRestriction(kind, targetId)
    return { kind, targetId }
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

const adminSlice = createSlice({
  name: 'admin',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchAdminUsersThunk.pending, state => {
        state.loading = true
        state.accessDenied = false
      })
      .addCase(fetchAdminUsersThunk.fulfilled, (state, action) => {
        state.users = action.payload
        state.loading = false
      })
      .addCase(fetchAdminUsersThunk.rejected, (state, action) => {
        state.loading = false
        state.accessDenied = action.payload?.status === 403 || action.payload?.status === 401
      })
      .addCase(fetchAdminStatsThunk.fulfilled, (state, action) => {
        state.stats = action.payload
      })
      .addCase(fetchAdminIngredientsThunk.fulfilled, (state, action) => {
        state.ingredients = action.payload
      })
      .addCase(createAdminIngredientThunk.fulfilled, (state, action) => {
        state.ingredients = [...state.ingredients, action.payload].sort((a, b) =>
          a.name.localeCompare(b.name)
        )
        if (state.stats) {
          state.stats.ingredients += 1
        }
      })
      .addCase(updateAdminIngredientThunk.fulfilled, (state, action) => {
        state.ingredients = [...state.ingredients]
          .sort((a, b) => a.name.localeCompare(b.name))
          .map(item =>
            item.id === action.payload.id && action.payload.name ? action.payload : item
          )
      })
      .addCase(removeAdminIngredientThunk.fulfilled, (state, action) => {
        state.ingredients = state.ingredients.filter(item => item.id !== action.payload)
        if (state.stats) {
          state.stats.ingredients = Math.max(0, state.stats.ingredients - 1)
        }
      })
      .addCase(fetchAdminRestrictionsThunk.fulfilled, (state, action) => {
        state.restrictions = action.payload
      })
      .addCase(fetchAdminIngredientGroupsThunk.fulfilled, (state, action) => {
        state.groups = action.payload
      })
      .addCase(createAdminRestrictionThunk.fulfilled, (state, action) => {
        state.restrictions = [...state.restrictions, action.payload]
      })
      .addCase(removeAdminRestrictionThunk.fulfilled, (state, action) => {
        state.restrictions = state.restrictions.filter(
          restriction =>
            restriction.kind !== action.payload.kind ||
            restriction.targetId !== action.payload.targetId
        )
      })
      .addCase(logoutUser.fulfilled, () => initialState)
  }
})

export default adminSlice.reducer
