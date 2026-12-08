const entries = new Map<string, { value: unknown; expires: number }>()

export async function cached<T>(key: string, ttlMs: number, loader: () => Promise<T>): Promise<T> {
  const now = Date.now()
  const hit = entries.get(key)
  if (hit && hit.expires > now) {
    return hit.value as T
  }
  const value = await loader()
  entries.set(key, { value, expires: now + ttlMs })
  return value
}
