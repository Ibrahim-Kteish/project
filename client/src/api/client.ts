import { getStoredToken } from './token'

const baseUrl = 'http://localhost:4000/api'

export class ApiError extends Error {
  status: number
  body: Record<string, unknown> | null

  constructor(status: number, body: Record<string, unknown> | null, message: string) {
    super(message)
    this.status = status
    this.body = body
  }
}

export interface ApiFailure {
  status: number
  message: string
  body: Record<string, unknown> | null
}

export function toApiFailure(err: unknown): ApiFailure {
  if (err instanceof ApiError) {
    return { status: err.status, message: err.message, body: err.body }
  }
  return {
    status: 0,
    message: err instanceof Error ? err.message : 'Something went wrong',
    body: null
  }
}

export function asApiFailure(value: unknown): ApiFailure {
  if (value instanceof ApiError) {
    return toApiFailure(value)
  }
  if (typeof value === 'object' && value !== null && 'status' in value && 'message' in value) {
    return value as ApiFailure
  }
  return toApiFailure(value)
}

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const { headers, ...rest } = options
  const token = getStoredToken()
  const response = await fetch(`${baseUrl}${path}`, {
    ...rest,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers
    }
  })
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null
    const message =
      typeof body?.error === 'string' ? body.error : `Request failed with status ${response.status}`
    throw new ApiError(response.status, body, message)
  }
  return response.json() as Promise<T>
}
