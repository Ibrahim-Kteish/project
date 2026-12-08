import { Router } from 'express'
import { requireAdmin } from '../middleware/requireAdmin.ts'
import { validateBody, validateParams } from '../validation/validate.ts'
import {
  ingredientBodySchema,
  ingredientParams,
  userParams,
  userUpdateSchema,
  resetPasswordSchema,
  restrictionBodySchema,
  restrictionParams
} from '../validation/admin.ts'
import {
  listUsers,
  stats,
  listIngredients,
  createIngredient,
  updateIngredient,
  deleteIngredient
} from '../controllers/admin.ts'
import {
  listRestrictions,
  createRestriction,
  removeRestriction,
  listIngredientGroups
} from '../controllers/adminRestrictions.ts'
import {
  updateUser,
  banUser,
  unbanUser,
  resetUserPassword,
  grantAdmin,
  revokeAdmin,
  deleteUser
} from '../controllers/adminUsers.ts'

const router = Router()

router.use(requireAdmin)

router.get('/users', listUsers)
router.get('/stats', stats)
router.patch('/users/:id', validateParams(userParams, 404), validateBody(userUpdateSchema), updateUser)
router.patch('/users/:id/ban', validateParams(userParams, 404), banUser)
router.patch('/users/:id/unban', validateParams(userParams, 404), unbanUser)
router.post(
  '/users/:id/reset-password',
  validateParams(userParams, 404),
  validateBody(resetPasswordSchema),
  resetUserPassword
)
router.post('/users/:id/grant-admin', validateParams(userParams, 404), grantAdmin)
router.delete('/users/:id/grant-admin', validateParams(userParams, 404), revokeAdmin)
router.delete('/users/:id', validateParams(userParams, 404), deleteUser)

router.get('/ingredients', listIngredients)
router.post('/ingredients', validateBody(ingredientBodySchema), createIngredient)
router.put(
  '/ingredients/:id',
  validateParams(ingredientParams, 404),
  validateBody(ingredientBodySchema),
  updateIngredient
)
router.delete('/ingredients/:id', validateParams(ingredientParams, 404), deleteIngredient)

router.get('/restrictions', listRestrictions)
router.post('/restrictions', validateBody(restrictionBodySchema), createRestriction)
router.delete('/restrictions/:kind/:targetId', validateParams(restrictionParams, 404), removeRestriction)
router.get('/ingredient-groups', listIngredientGroups)

export default router
