import { Router } from 'express'
import { discover, detail } from '../controllers/recipes.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { validateParams } from '../validation/validate.ts'
import { detailParams } from '../validation/recipes.ts'

const router = Router()

router.use(requireAuth)

router.get('/discover', discover)
router.get('/:id', validateParams(detailParams, 404), detail)

export default router
