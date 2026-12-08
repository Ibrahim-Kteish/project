import { z } from 'zod'

export const createSchema = z.unknown().superRefine((body, ctx) => {
  const source = body as Record<string, unknown> | null
  if (!Number.isInteger(Number(source?.recipeId))) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: 'A recipe id is required' })
  }
})

export const removeParams = z.object({
  recipeId: z
    .string()
    .refine(value => Number.isInteger(Number(value)), { message: 'Favourite not found' })
})
