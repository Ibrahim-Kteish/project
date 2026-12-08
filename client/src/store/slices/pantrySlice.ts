import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import {
  addPantryItem as addPantryItemApi,
  fetchPantry,
  removePantryItem as removePantryItemApi,
  updatePantryItem as updatePantryItemApi
} from '../../api/pantry'
import { toApiFailure } from '../../api/client'
import { logoutUser } from './authSlice'
import type { ApiFailure } from '../../api/client'
import type { PantryItem, UpdatePantryBody } from '../../types'

interface AddArgs {
  ingredientName: string
  quantity: number | null
  unit: string | null
}

interface UpdateArgs {
  id: number
  body: UpdatePantryBody
}

interface PantryState {
  items: PantryItem[]
  loading: boolean
}

const initialState: PantryState = {
  items: [],
  loading: true
}

function sortItems(items: PantryItem[]): PantryItem[] {
  return [...items].sort((a, b) => a.isStaple - b.isStaple || a.name.localeCompare(b.name))
}

export const fetchPantryItems = createAsyncThunk<PantryItem[], void, { rejectValue: ApiFailure }>(
  'pantry/fetch',
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchPantry()
      return data.items
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const addPantryItem = createAsyncThunk<PantryItem, AddArgs, { rejectValue: ApiFailure }>(
  'pantry/add',
  async (args, { rejectWithValue }) => {
    try {
      const data = await addPantryItemApi(args.ingredientName, args.quantity, args.unit)
      return data.item
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const updatePantryItem = createAsyncThunk<PantryItem, UpdateArgs, { rejectValue: ApiFailure }>(
  'pantry/update',
  async (args, { rejectWithValue }) => {
    try {
      const data = await updatePantryItemApi(args.id, args.body)
      return data.item
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const removePantryItem = createAsyncThunk<number, number, { rejectValue: ApiFailure }>(
  'pantry/remove',
  async (id, { rejectWithValue }) => {
    try {
      await removePantryItemApi(id)
      return id
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

const pantrySlice = createSlice({
  name: 'pantry',
  initialState,
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchPantryItems.fulfilled, (state, action) => {
        state.items = sortItems(action.payload)
        state.loading = false
      })
      .addCase(fetchPantryItems.rejected, state => {
        state.loading = false
      })
      .addCase(addPantryItem.fulfilled, (state, action) => {
        state.items = sortItems([...state.items, action.payload])
      })
      .addCase(updatePantryItem.fulfilled, (state, action) => {
        state.items = sortItems(
          state.items.map(item => (item.id === action.payload.id ? action.payload : item))
        )
      })
      .addCase(removePantryItem.fulfilled, (state, action) => {
        state.items = state.items.filter(item => item.id !== action.payload)
      })
      .addCase(logoutUser.fulfilled, () => initialState)
  }
})

export default pantrySlice.reducer
