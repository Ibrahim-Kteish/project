import { configureStore } from '@reduxjs/toolkit'
import type { UnknownAction } from '@reduxjs/toolkit'
import authReducer from './slices/authSlice'
import pantryReducer from './slices/pantrySlice'
import favouritesReducer from './slices/favouritesSlice'
import preferencesReducer from './slices/preferencesSlice'
import recipesReducer from './slices/recipesSlice'
import adminReducer from './slices/adminSlice'

const tokenPlaceholder = '[redacted]'

interface TokenPayload {
  token?: unknown
}

function sanitizeState<S>(state: S): S {
  const root = state as RootState
  if (root.auth?.token) {
    return { ...root, auth: { ...root.auth, token: tokenPlaceholder } } as S
  }
  return state
}

function sanitizeAction<A extends UnknownAction>(action: A): A {
  if (action.type === 'auth/login/fulfilled' || action.type === 'auth/register/fulfilled') {
    const payload = action.payload as TokenPayload | undefined
    if (payload && typeof payload.token === 'string') {
      return { ...action, payload: { ...payload, token: tokenPlaceholder } } as A
    }
  }
  return action
}

const store = configureStore({
  reducer: {
    auth: authReducer,
    pantry: pantryReducer,
    favourites: favouritesReducer,
    preferences: preferencesReducer,
    recipes: recipesReducer,
    admin: adminReducer
  },
  devTools: {
    actionSanitizer: sanitizeAction,
    stateSanitizer: sanitizeState
  }
})

export default store
export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
