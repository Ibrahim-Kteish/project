import { Router } from 'express'
import { register, login, logout, me, changeOwnPassword } from '../controllers/auth.ts'
import { requireAuth } from '../middleware/requireAuth.ts'
import { validateBody } from '../validation/validate.ts'
import { registerSchema, loginSchema, passwordChangeSchema } from '../validation/auth.ts'

const router = Router()

router.post('/register', validateBody(registerSchema), register)
router.post('/login', validateBody(loginSchema), login)
router.post('/logout', logout)
router.get('/me', me)
router.post('/password', requireAuth, validateBody(passwordChangeSchema), changeOwnPassword)

export default router
