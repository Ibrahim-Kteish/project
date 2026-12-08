const storageKey = 'what-we-eating-token'

export function getStoredToken(): string | null {
  return sessionStorage.getItem(storageKey)
}

export function saveToken(token: string) {
  sessionStorage.setItem(storageKey, token)
}

export function clearToken() {
  sessionStorage.removeItem(storageKey)
}
