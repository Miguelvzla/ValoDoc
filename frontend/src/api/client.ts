const BASE_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5237'

export class ApiError extends Error {
  status: number
  body?: unknown
  constructor(status: number, message: string, body?: unknown) {
    super(message)
    this.status = status
    this.body = body
  }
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

  const res = await fetch(url.toString(), {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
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
