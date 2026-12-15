import { Router } from 'express'
import * as experiments from '../controllers/experiments.js'
import { optionalAuth, requireAuth } from '../middleware/auth.js'
import { parseId, validateBody } from '../middleware/validate.js'

const { load, requireEditor } = experiments

export const experimentsRouter = Router()
experimentsRouter.param('id', parseId)
experimentsRouter
  .get('/', optionalAuth, experiments.list)
  .post('/', requireAuth, validateBody(experiments.createSchema), experiments.create)
  .get('/:id', optionalAuth, load, experiments.get)
  .patch('/:id', requireAuth, load, requireEditor, validateBody(experiments.updateSchema), experiments.update)
  .delete('/:id', requireAuth, load, requireEditor, experiments.remove)
  .get('/:id/runs', optionalAuth, load, experiments.listRuns)
  .post('/:id/runs', requireAuth, load, requireEditor, experiments.startRun)

export const runsRouter = Router()
runsRouter.param('id', parseId)
runsRouter.get('/:id', optionalAuth, experiments.getRun)
