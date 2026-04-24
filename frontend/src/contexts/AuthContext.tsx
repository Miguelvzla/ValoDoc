import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import {
  getStoredUser,
  mockLogin,
  logout as doLogout,
  type CurrentUser,
} from '@/api/auth'
import { isOidcEnabled, userManager } from '@/api/oidc'
import { setAuthToken } from '@/api/client'

interface AuthContextValue {
  user: CurrentUser | null
  loading: boolean
  login: () => Promise<void>
  switchMockUser: (email: string) => Promise<void>
  logout: () => void
  mode: 'oidc' | 'mock'
}

const AuthContext = createContext<AuthContextValue | null>(null)

const USER_KEY = 'valodoc.user'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<CurrentUser | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const um = userManager
    if (isOidcEnabled && um) {
      // Modo OIDC — Keycloak
      um.getUser()
        .then((oidcUser) => {
          if (oidcUser && !oidcUser.expired) {
            setAuthToken(oidcUser.access_token)
            const profile = oidcUser.profile
            const appUser: CurrentUser = {
              id: (profile.sub as string) ?? '',
              nombre: (profile.name as string) ?? profile.preferred_username ?? 'Usuario',
              email: (profile.email as string) ?? '',
              area: null,
              roles: (profile.realm_access as { roles?: string[] } | undefined)?.roles ?? [],
            }
            setUser(appUser)
            localStorage.setItem(USER_KEY, JSON.stringify(appUser))
          }
        })
        .finally(() => setLoading(false))

      // Silent renew → actualizar token
      const onUserLoaded = (oidcUser: { access_token: string }) => {
        setAuthToken(oidcUser.access_token)
      }
      um.events.addUserLoaded(onUserLoaded)
      return () => um.events.removeUserLoaded(onUserLoaded)
    } else {
      // Modo mock
      setUser(getStoredUser())
      setLoading(false)
    }
  }, [])

  const login = async () => {
    if (isOidcEnabled && userManager) {
      await userManager.signinRedirect()
    } else {
      const res = await mockLogin()
      setUser(res.user)
    }
  }

  const switchMockUser = async (email: string) => {
    if (isOidcEnabled && userManager) return
    const res = await mockLogin(email)
    setUser(res.user)
  }

  const logout = () => {
    if (isOidcEnabled && userManager) {
      localStorage.removeItem(USER_KEY)
      setUser(null)
      setAuthToken(null)
      userManager.signoutRedirect().catch(() => {
        // Si falla el logout contra Keycloak, al menos limpiamos local
        window.location.href = '/login'
      })
    } else {
      doLogout()
      setUser(null)
    }
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, switchMockUser, logout, mode: isOidcEnabled ? 'oidc' : 'mock' }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
