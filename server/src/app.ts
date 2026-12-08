import express from 'express'
import cors from 'cors'
import session from 'express-session'
import authRouter from './routes/auth.ts'
import pantryRouter from './routes/pantry.ts'
import ingredientsRouter from './routes/ingredients.ts'
import recipesRouter from './routes/recipes.ts'
import preferencesRouter from './routes/preferences.ts'
import favouritesRouter from './routes/favourites.ts'
import adminRouter from './routes/admin.ts'
import { assertAuthTokenConfig } from './services/authToken.ts'
import type { NextFunction, Request, Response } from 'express'

declare module 'express-session' {
  interface SessionData {
    userId: number
    authVersion?: number
  }
}

export function createApp() {
  const sessionSecret = process.env.SESSION_SECRET
  if (typeof sessionSecret !== 'string' || sessionSecret.length < 16) {
    throw new Error(
      'SESSION_SECRET is not configured properly. Set it in server/.env (at least 16 characters) before starting the server.'
    )
  }
  assertAuthTokenConfig()
  const app = express()

  app.use(cors({ origin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173', credentials: true }))
  app.use(express.json())
  app.use(
    session({
      secret: sessionSecret,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 1000 * 60 * 60 * 24 * 7
      }
    })
  )

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' })
  })

  app.use('/api/auth', authRouter)
  app.use('/api/ingredients', ingredientsRouter)
  app.use('/api/pantry', pantryRouter)
  app.use('/api/recipes', recipesRouter)
  app.use('/api/preferences', preferencesRouter)
  app.use('/api/favourites', favouritesRouter)
  app.use('/api/admin', adminRouter)

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    // Known body-parser failures are client errors, not server faults: report
    // them as 400/413 without dumping internals into the server log.
    const type = (err as { type?: string } | null)?.type
    if (type === 'entity.parse.failed') {
      res.status(400).json({ error: 'Request body must be valid JSON' })
      return
    }
    if (type === 'entity.too.large') {
      res.status(413).json({ error: 'Request body is too large' })
      return
    }
    console.error(err)
    res.status(500).json({ error: 'Something went wrong on the server' })
  })

  return app
}
