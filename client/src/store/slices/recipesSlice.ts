import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { discoverRecipes, fetchRecipe as fetchRecipeApi } from '../../api/recipes'
import { toApiFailure } from '../../api/client'
import { logoutUser } from './authSlice'
import type { ApiFailure } from '../../api/client'
import type { RecipeCard, RecipeDetail } from '../../types'

interface RecipeDetailState {
  recipe: RecipeDetail | null
  offline: boolean
  snapshot: boolean
  loading: boolean
  error: string
}

interface RecipesState {
  recipes: RecipeCard[]
  alsoUses: RecipeCard[]
  attraction: string | null
  strict: boolean
  pantryEmpty: boolean
  fixtureMode: boolean
  offline: boolean
  notice: string | null
  restrictionNotice: string | null
  loading: boolean
  error: string
  detail: RecipeDetailState
}

const initialDetail: RecipeDetailState = {
  recipe: null,
  offline: false,
  snapshot: false,
  loading: true,
  error: ''
}

const initialState: RecipesState = {
  recipes: [],
  alsoUses: [],
  attraction: null,
  strict: false,
  pantryEmpty: false,
  fixtureMode: false,
  offline: false,
  notice: null,
  restrictionNotice: null,
  loading: false,
  error: '',
  detail: initialDetail
}

export const fetchDiscover = createAsyncThunk<
  Awaited<ReturnType<typeof discoverRecipes>>,
  void,
  { rejectValue: ApiFailure; state: { recipes: RecipesState } }
>('recipes/discover', async (_, { getState, rejectWithValue }) => {
  try {
    const { attraction, strict } = getState().recipes
    return await discoverRecipes(attraction, strict)
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

export const fetchRecipeDetail = createAsyncThunk<
  { recipe: RecipeDetail; offline: boolean; snapshot: boolean },
  string | undefined,
  { rejectValue: ApiFailure }
>('recipes/detail', async (id, { rejectWithValue }) => {
  try {
    const data = await fetchRecipeApi(id)
    return { recipe: data.recipe, offline: Boolean(data.offline), snapshot: Boolean(data.snapshot) }
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

const recipesSlice = createSlice({
  name: 'recipes',
  initialState,
  reducers: {
    setAttraction(state, action: PayloadAction<string | null>) {
      state.attraction = action.payload
    },
    setStrict(state, action: PayloadAction<boolean>) {
      state.strict = action.payload
    }
  },
  extraReducers: builder => {
    builder
      .addCase(fetchDiscover.pending, state => {
        state.loading = true
        state.error = ''
      })
      .addCase(fetchDiscover.fulfilled, (state, action) => {
        state.recipes = action.payload.recipes
        state.alsoUses = action.payload.alsoUses
        state.pantryEmpty = action.payload.pantryEmpty
        state.fixtureMode = action.payload.fixtureMode
        state.offline = action.payload.offline
        state.notice = action.payload.notice
        state.restrictionNotice = action.payload.restrictionNotice
        state.loading = false
      })
      .addCase(fetchDiscover.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload?.message ?? 'Could not load recipes'
      })
      .addCase(fetchRecipeDetail.pending, state => {
        state.detail = { ...initialDetail }
      })
      .addCase(fetchRecipeDetail.fulfilled, (state, action) => {
        state.detail.recipe = action.payload.recipe
        state.detail.offline = action.payload.offline
        state.detail.snapshot = action.payload.snapshot
        state.detail.loading = false
      })
      .addCase(fetchRecipeDetail.rejected, (state, action) => {
        state.detail.loading = false
        state.detail.error = action.payload?.message ?? 'Could not load this recipe'
      })
      .addCase(logoutUser.fulfilled, () => initialState)
  }
})

export const { setAttraction, setStrict } = recipesSlice.actions
export default recipesSlice.reducer
