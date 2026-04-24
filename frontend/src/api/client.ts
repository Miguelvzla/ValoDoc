const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5237'
const USER_KEY = 'valodoc.user'

export class ApiError extends Error {
  status: number
  body?: unknown
  constructor(status: number, message: string, body?: unknown) {
    super(message)
    this.status = status
    this.body = body
  }
}

let currentToken: string | null = null
export function setAuthToken(token: string | null) {
  currentToken = token
}

export async function api<T>(
  path: string,
  init?: RequestInit & { params?: Record<string, string | number | boolean | undefined | null> }
): Promise<T> {
  const url = new URL(path.startsWith('/') ? path : `/${path}`, BASE_URL)
  if (init?.params) {
    for (const [k, v] of Object.entries(init.params)) {
      if (v !== undefined && v !== null && v !== '') url.searchParams.set(k, String(v))
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((init?.headers as Record<string, string> | undefined) ?? {}),
  }
  if (currentToken) headers['Authorization'] = `Bearer ${currentToken}`
  const mockEmail = getStoredUserEmail()
  if (mockEmail && !headers['X-User-Email']) headers['X-User-Email'] = mockEmail

  const res = await fetch(url.toString(), {
    ...init,
    headers,
  })

  if (!res.ok) {
    let body: unknown = undefined
    try {
      body = await res.json()
    } catch {}
    throw new ApiError(res.status, `${res.status} ${res.statusText}`, body)
  }

  if (res.status === 204) return undefined as T
  return (await res.json()) as T
}

function getStoredUserEmail(): string | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as { email?: string }
    return parsed.email ?? null
  } catch {
    return null
  }
}
