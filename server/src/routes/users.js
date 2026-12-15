import { Router } from 'express'
import * as users from '../controllers/users.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { parseId, validateBody } from '../middleware/validate.js'

export const usersRouter = Router()
usersRouter.use(requireAuth, requireAdmin) // the whole router is for administrators
usersRouter.param('id', parseId)
usersRouter
  .get('/', users.list)
  .patch('/:id', validateBody(users.roleSchema), users.setRole)
  .delete('/:id', users.remove)
