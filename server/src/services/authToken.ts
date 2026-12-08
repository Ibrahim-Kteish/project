import jwt from 'jsonwebtoken'

const issuer = 'what-we-eating-api'
const audience = 'what-we-eating-client'
const algorithm = 'HS256'

const secretMessage =
  'JWT_SECRET is not configured properly. Set it in server/.env (at least 32 characters) before starting the server.'
const expiresMessage =
  'JWT_EXPIRES_IN is not configured properly. Set it in server/.env with a value like 7d or 12h before starting the server.'

export interface AuthTokenPayload {
  id: number
  username: string
  av: number
}

function authTokenConfig(): { secret: string; expiresIn: string } {
  const secret = process.env.JWT_SECRET
  if (typeof secret !== 'string' || secret.length < 32) {
    throw new Error(secretMessage)
  }
  const expiresIn = process.env.JWT_EXPIRES_IN
  if (typeof expiresIn !== 'string' || !/^\d+(?:s|m|h|d|w|ms)?$/.test(expiresIn)) {
    throw new Error(expiresMessage)
  }
  return { secret, expiresIn }
}

export function assertAuthTokenConfig(): void {
  authTokenConfig()
}

export function signAuthToken(user: { id: number; username: string; authVersion: number }): string {
  const { secret, expiresIn } = authTokenConfig()
  return jwt.sign(
    { username: user.username, av: user.authVersion },
    secret,
    {
      algorithm,
      subject: String(user.id),
      issuer,
      audience,
      expiresIn: expiresIn as jwt.SignOptions['expiresIn']
    }
  )
}

export function verifyAuthToken(token: string): AuthTokenPayload | null {
  const { secret } = authTokenConfig()
  try {
    const payload = jwt.verify(token, secret, {
      algorithms: [algorithm],
      issuer,
      audience
    })
    if (typeof payload === 'string') {
      return null
    }
    const id = Number(payload.sub)
    if (!Number.isInteger(id) || typeof payload.username !== 'string') {
      return null
    }
    const av = typeof payload.av === 'number' && Number.isInteger(payload.av) ? payload.av : 0
    return { id, username: payload.username, av }
  } catch {
    return null
  }
}
