import { z } from 'zod'
import { ApiError } from '../middleware/errors.js'
import * as experiments from '../models/experiments.js'
import * as runs from '../models/runs.js'
import { enqueue } from '../services/simulator.js'

// The same limits are CHECK constraints in schema.sql: here for clear messages, there as a guarantee.
const barrier = z.number().min(20).max(120)
const fields = {
  name: z.string().trim().min(1, 'Enter a name').max(100),
  description: z.string().trim().max(2000),
  is_public: z.boolean(),
  t_mean_c: z.number().min(30).max(90),
  amplitude_k: z.number().min(0).max(30),
  period_min: z.number().min(5).max(2000),
  tau_min: z.number().min(10).max(2000),
  ea_aldol: barrier,
  ea_iso: barrier,
  ea_cannizzaro: barrier,
}
export const createSchema = z.object({
  ...fields,
  description: fields.description.default(''),
  is_public: fields.is_public.default(false),
})
export const updateSchema = z
  .object(fields)
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field to change')

const canEdit = (user, experiment) =>
  Boolean(user) && (user.id === experiment.user_id || user.role === 'admin')
const canView = (user, experiment) => experiment.is_public || canEdit(user, experiment)

/** Middleware: puts the experiment into req.experiment or answers 404. */
export async function load(req, res, next) {
  const experiment = await experiments.findById(req.params.id)
  // a private experiment of someone else looks exactly like a missing one
  if (!experiment || !canView(req.user, experiment)) throw new ApiError(404, 'Experiment not found')
  req.experiment = experiment
  next()
}

/** Middleware after load: only the author or an administrator may go on. */
export function requireEditor(req, res, next) {
  if (!canEdit(req.user, req.experiment)) {
    throw new ApiError(403, 'Only the author can change this experiment')
  }
  next()
}

/** GET /api/experiments?scope=public|mine|all */
export async function list(req, res) {
  const scope = req.query.scope ?? 'public'
  if (scope === 'public') return res.json({ experiments: await experiments.listPublic() })
  if (!req.user) throw new ApiError(401, 'Log in to continue')
  if (scope === 'mine') return res.json({ experiments: await experiments.listByUser(req.user.id) })
  if (scope !== 'all') throw new ApiError(400, 'scope must be public, mine or all')
  if (req.user.role !== 'admin') throw new ApiError(403, 'Only an administrator can do this')
  res.json({ experiments: await experiments.listAll() })
}

export const get = (req, res) =>
  res.json({ experiment: req.experiment, can_edit: canEdit(req.user, req.experiment) })

export async function create(req, res) {
  const experiment = await experiments.create(req.user.id, req.body)
  res.status(201).location(`/api/experiments/${experiment.id}`).json({ experiment })
}

export async function update(req, res) {
  res.json({ experiment: await experiments.update(req.experiment.id, req.body) })
}

export async function remove(req, res) {
  await experiments.remove(req.experiment.id)
  res.status(204).end()
}

export async function listRuns(req, res) {
  res.json({ runs: await runs.listByExperiment(req.experiment.id) })
}

/** Answers at once with a queued run; the client asks GET /api/runs/:id until it is finished. */
export async function startRun(req, res) {
  const params = Object.fromEntries(experiments.PARAMETERS.map((key) => [key, req.experiment[key]]))
  const run = await runs.create(req.experiment.id, params)
  enqueue(run.id, params)
  res.status(202).location(`/api/runs/${run.id}`).json({ run })
}

export async function getRun(req, res) {
  const run = await runs.findById(req.params.id)
  const experiment = run && (await experiments.findById(run.experiment_id))
  if (!experiment || !canView(req.user, experiment)) throw new ApiError(404, 'Run not found')
  res.json({ run })
}
