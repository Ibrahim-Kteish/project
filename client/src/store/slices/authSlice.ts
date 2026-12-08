import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'
import { changePassword, fetchMe, login, logout, register } from '../../api/auth'
import { clearToken, getStoredToken, saveToken } from '../../api/token'
import { toApiFailure } from '../../api/client'
import type { ApiFailure } from '../../api/client'
import type { User } from '../../types'

interface Credentials {
  username: string
  password: string
}

interface AuthResponse {
  user: User
  token: string
}

interface AuthState {
  user: User | null
  token: string | null
  loading: boolean
}

const initialState: AuthState = {
  user: null,
  token: getStoredToken(),
  loading: true
}

export const bootstrapAuth = createAsyncThunk('auth/bootstrap', async () => {
  if (!getStoredToken()) {
    try {
      return (await fetchMe()).user
    } catch {
      return null
    }
  }
  try {
    return (await fetchMe()).user
  } catch {
    clearToken()
    try {
      return (await fetchMe()).user
    } catch {
      return null
    }
  }
})

export const loginUser = createAsyncThunk<AuthResponse, Credentials, { rejectValue: ApiFailure }>(
  'auth/login',
  async (credentials, { rejectWithValue }) => {
    try {
      const data = await login(credentials.username, credentials.password)
      saveToken(data.token)
      return data
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const registerUser = createAsyncThunk<AuthResponse, Credentials, { rejectValue: ApiFailure }>(
  'auth/register',
  async (credentials, { rejectWithValue }) => {
    try {
      const data = await register(credentials.username, credentials.password)
      saveToken(data.token)
      return data
    } catch (err) {
      return rejectWithValue(toApiFailure(err))
    }
  }
)

export const logoutUser = createAsyncThunk('auth/logout', async () => {
  await logout().catch(() => undefined)
  clearToken()
})

export interface PasswordChangeData {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}

export const changeOwnPassword = createAsyncThunk<
  { user: User; token: string; message: string },
  PasswordChangeData,
  { rejectValue: ApiFailure }
>('auth/changePassword', async (payload, { rejectWithValue }) => {
  try {
    const data = await changePassword(
      payload.currentPassword,
      payload.newPassword,
      payload.confirmPassword
    )
    saveToken(data.token)
    return data
  } catch (err) {
    return rejectWithValue(toApiFailure(err))
  }
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    authUserSet(state, action: PayloadAction<User | null>) {
      if (action.payload === null) {
        state.user = null
        state.token = null
        clearToken()
        return
      }
      state.user = action.payload
    }
  },
  extraReducers: builder => {
    builder
      .addCase(bootstrapAuth.fulfilled, (state, action) => {
        state.user = action.payload
        state.token = getStoredToken()
        state.loading = false
      })
      .addCase(bootstrapAuth.rejected, state => {
        state.user = null
        state.loading = false
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.user = action.payload.user
        state.token = action.payload.token
      })
      .addCase(loginUser.rejected, state => {
        state.user = null
        state.token = null
        clearToken()
      })
      .addCase(registerUser.fulfilled, (state, action) => {
        state.user = action.payload.user
        state.token = action.payload.token
      })
      .addCase(registerUser.rejected, state => {
        state.user = null
        state.token = null
        clearToken()
      })
      .addCase(changeOwnPassword.fulfilled, (state, action) => {
        state.user = action.payload.user
        state.token = action.payload.token
      })
      .addCase(logoutUser.fulfilled, state => {
        state.user = null
        state.token = null
        state.loading = false
      })
  }
})

export const { authUserSet } = authSlice.actions
export default authSlice.reducer
