import { Router } from 'express'
import * as network from '../controllers/network.js'
import { requireAdmin, requireAuth } from '../middleware/auth.js'
import { parseId, validateBody } from '../middleware/validate.js'

export const networkRouter = Router()
networkRouter.param('id', parseId)
networkRouter
  .get('/', network.get)
  .patch('/species/:id', requireAuth, requireAdmin, validateBody(network.speciesSchema), network.updateSpecies)
