import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { getPreferences, updatePreferences } from '../../api/preferences'
import { toApiFailure } from '../../api/client'
import { logoutUser } from './authSlice'
import type { ApiFailure } from '../../api/client'
import type { Preferences } from '../../types'

interface SaveArgs {
  diets: string[]
  exclusions: { ingredientId: number; name: string }[]
}

interface PreferencesState {
  preferences: Preferences | null
  loading: boolean
}

const initialState: PreferencesState = {
  preferences: null,
  loading: true
}

export const fetchPreferences = createAsyncThunk<Preferences, void, { rejectValue: ApiFailure }>(
  'preferences/fetch',
  async (_, { rejectWithValue }) => {
    try {
      return await getPreferences()
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const savePreferences = createAsyncThunk<Preferences, SaveArgs, { rejectValue: ApiFailure }>(
  'preferences/save',
  async (args, { rejectWithValue }) => {
    try {
      return await updatePreferences(
        args.diets,
        args.exclusions.map(item => item.ingredientId)
      )
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

const preferencesSlice = createSlice({
  name: 'preferences',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchPreferences.fulfilled, (state, action) => {
        state.preferences = action.payload
        state.loading = false
      })
      .addCase(fetchPreferences.rejected, state => {
        state.loading = false
      })
      .addCase(savePreferences.fulfilled, (state, action) => {
        state.preferences = action.payload
      })
      .addCase(logoutUser.fulfilled, () => initialState)
  }
})

export default preferencesSlice.reducer
