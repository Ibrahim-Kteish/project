import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import {
  listFavourites,
  removeFavourite as removeFavouriteApi,
  saveFavourite
} from '../../api/favourites'
import { toApiFailure } from '../../api/client'
import { logoutUser } from './authSlice'
import type { ApiFailure } from '../../api/client'
import type { FavouriteRecipe } from '../../types'

interface AddArgs {
  id: number
  title: string
  imageUrl: string | null
}

interface FavouritesState {
  favourites: FavouriteRecipe[]
  loading: boolean
}

const initialState: FavouritesState = {
  favourites: [],
  loading: true
}

export const fetchFavourites = createAsyncThunk<FavouriteRecipe[], void, { rejectValue: ApiFailure }>(
  'favourites/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const data = await listFavourites()
      return data.favourites
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const addFavourite = createAsyncThunk<FavouriteRecipe, AddArgs, { rejectValue: ApiFailure }>(
  'favourites/add',
  async (args, { rejectWithValue }) => {
    try {
      await saveFavourite(args.id)
      return {
        id: args.id,
        title: args.title,
        imageUrl: args.imageUrl,
        savedAt: new Date().toISOString(),
        hasSnapshot: true
      }
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const removeFavourite = createAsyncThunk<number, number, { rejectValue: ApiFailure }>(
  'favourites/remove',
  async (recipeId, { rejectWithValue }) => {
    try {
      await removeFavouriteApi(recipeId)
      return recipeId
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

const favouritesSlice = createSlice({
  name: 'favourites',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchFavourites.fulfilled, (state, action) => {
        state.favourites = action.payload
        state.loading = false
      })
      .addCase(fetchFavourites.rejected, state => {
        state.loading = false
      })
      .addCase(addFavourite.fulfilled, (state, action) => {
        if (!state.favourites.some(item => item.id === action.payload.id)) {
          state.favourites.push(action.payload)
        }
      })
      .addCase(removeFavourite.fulfilled, (state, action) => {
        state.favourites = state.favourites.filter(item => item.id !== action.payload)
      })
      .addCase(logoutUser.fulfilled, () => initialState)
  }
})

export default favouritesSlice.reducer
