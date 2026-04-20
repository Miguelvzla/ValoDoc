import { api } from './client'

export interface CurrentUser {
  id: string
  nombre: string
  email: string
  area: string | null
  roles: string[]
}

export interface LoginResponse {
  token: string
  user: CurrentUser
}

const TOKEN_KEY = 'valodoc.token'
const USER_KEY = 'valodoc.user'

export async function mockLogin(email?: string): Promise<LoginResponse> {
  const response = await api<LoginResponse>('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: email ?? null }),
  })
  localStorage.setItem(TOKEN_KEY, response.token)
  localStorage.setItem(USER_KEY, JSON.stringify(response.user))
  return response
}

export function getStoredUser(): CurrentUser | null {
  const raw = localStorage.getItem(USER_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as CurrentUser
  } catch {
    return null
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function logout() {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export async function fetchMe(): Promise<CurrentUser | null> {
  try {
    const user = getStoredUser()
    return await api<CurrentUser>('/api/auth/me', {
      headers: user ? { 'X-User-Email': user.email } : {},
    })
  } catch {
    return null
  }
}
