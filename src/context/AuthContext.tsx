import React, { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { AuthUser } from '../types/incident'
import {
  changePasswordApi,
  fetchMeApi,
  loginApi,
  logoutApi,
  registerResidentApi,
} from '../services/api'

interface AuthContextType {
  user: AuthUser | null
  isLoading: boolean
  isAuthenticated: boolean
  login: (email: string, password: string, rememberMe?: boolean) => Promise<AuthUser>
  register: (fullName: string, email: string, password: string) => Promise<AuthUser>
  logout: () => Promise<void>
  refreshSession: () => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const refreshSession = useCallback(async () => {
    setIsLoading(true)
    try {
      const res = await fetchMeApi()
      setUser(res.user)
    } catch {
      setUser(null)
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    refreshSession()
  }, [refreshSession])

  const login = async (
    email: string,
    password: string,
    rememberMe = false
  ): Promise<AuthUser> => {
    const res = await loginApi({ email, password, rememberMe })
    setUser(res.user)
    return res.user
  }

  const register = async (
    fullName: string,
    email: string,
    password: string
  ): Promise<AuthUser> => {
    const res = await registerResidentApi({ fullName, email, password })
    return res.user
  }

  const logout = async () => {
    try {
      await logoutApi()
    } finally {
      setUser(null)
    }
  }

  const changePassword = async (currentPassword: string, newPassword: string) => {
    const res = await changePasswordApi({ currentPassword, newPassword })
    setUser(res.user)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshSession,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return ctx
}
