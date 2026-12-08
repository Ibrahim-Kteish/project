import { Router } from 'express'
import { getPreferences, updatePreferences } from '../controllers/preferences.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { validateBody } from '../validation/validate.ts'
import { updateSchema } from '../validation/preferences.ts'

const router = Router()

router.use(requireAuth)

router.get('/', getPreferences)
router.put('/', validateBody(updateSchema), updatePreferences)

export default router
