import { Router } from 'express'
import { listFavourites, addFavourite, removeFavourite } from '../controllers/favourites.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { validateBody, validateParams } from '../validation/validate.ts'
import { createSchema, removeParams } from '../validation/favourites.ts'

const router = Router()

router.use(requireAuth)

router.get('/', listFavourites)
router.post('/', validateBody(createSchema), addFavourite)
router.delete('/:recipeId', validateParams(removeParams, 404), removeFavourite)

export default router
