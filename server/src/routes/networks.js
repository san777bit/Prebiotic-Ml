import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import * as networks from '../controllers/networks.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'
import { ApiError } from '../middleware/errors.js'
import { parseId, validateBody } from '../middleware/validate.js'

const { load, requireEditor } = networks

// every build starts a Python process, so one client may not start too many
const buildLimit = rateLimit({
  windowMs: 60_000,
  limit: 20,
  handler: (req, res, next) => next(new ApiError(429, 'Too many builds. Wait a minute and try again')),
})

export const networksRouter = Router()
networksRouter.param('id', parseId)
networksRouter
  .get('/', optionalAuth, networks.list)
  .post('/', requireAuth, buildLimit, validateBody(networks.createSchema), networks.create)
  .get('/:id', optionalAuth, load, networks.get)
  .patch('/:id', requireAuth, buildLimit, load, requireEditor, validateBody(networks.updateSchema), networks.update)
  .delete('/:id', requireAuth, load, requireEditor, networks.remove)
