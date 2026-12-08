import type { NextFunction, Request, Response } from 'express'
import type { ZodTypeAny } from 'zod'

export function validateBody(schema: ZodTypeAny) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req.body)
    if (!result.success) {
      res.status(400).json({ error: result.error.issues[0]!.message })
      return
    }
    next()
  }
}

export function validateParams(schema: ZodTypeAny, status: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(params(req))
    if (!result.success) {
      res.status(status).json({ error: result.error.issues[0]!.message })
      return
    }
    next()
  }
}

function params(req: Request): Record<string, unknown> {
  return req.params as Record<string, unknown>
}
