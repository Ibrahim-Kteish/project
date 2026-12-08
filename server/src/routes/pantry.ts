import { Router } from 'express'
import { listItem, addItem, updateItem, removeItem } from '../controllers/pantry.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { validateBody, validateParams } from '../validation/validate.ts'
import { createSchema, updateSchema, updateParams, removeParams } from '../validation/pantry.ts'

const router = Router()

router.use(requireAuth)

router.get('/', listItem)
router.post('/', validateBody(createSchema), addItem)
router.put('/:id', validateParams(updateParams, 404), validateBody(updateSchema), updateItem)
router.delete('/:id', validateParams(removeParams, 404), removeItem)

export default router
