import { useCallback, useEffect } from 'react'
import { createContext, useContext } from 'react'
import type { ReactNode } from 'react'
import { bootstrapAuth, authUserSet } from '../store/slices/authSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import type { User } from '../types'

interface AuthState {
  user: User | null
  loading: boolean
  setUser: (user: User | null) => void
}

const AuthContext = createContext<AuthState | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const dispatch = useAppDispatch()
  const user = useAppSelector(state => state.auth.user)
  const loading = useAppSelector(state => state.auth.loading)
  const setUser = useCallback(
    (next: User | null) => {
      dispatch(authUserSet(next))
    },
    [dispatch]
  )

  useEffect(() => {
    dispatch(bootstrapAuth())
  }, [dispatch])

  return (
    <AuthContext.Provider value={{ user, loading, setUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }
  return context
}
