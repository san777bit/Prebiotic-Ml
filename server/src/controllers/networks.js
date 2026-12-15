import { z } from 'zod'
import { ApiError } from '../middleware/errors.js'
import * as networks from '../models/networks.js'
import { runWorker } from '../services/simulator.js'

/** Same names as in src/prebiotic/builder.py. */
export const RULES = [
  'aldol', 'retro_aldol', 'isomerization', 'cannizzaro',
  'cyanohydrin', 'imine', 'strecker', 'nitrile_hydration', 'amide_hydrolysis',
  'hcn_dimerization', 'hcn_tetramer', 'photoisomerization', 'purine_closure',
  'alkyne_hydration', 'pyrimidine_closure', 'deamination', 'aminooxazole_closure',
]
const BUILD_TIMEOUT_MS = 60_000

const unique = (schema) => schema.transform((items) => [...new Set(items)])
const moleculeIds = z.array(z.number().int().positive().max(2147483647)).max(6)
const fields = {
  name: z.string().trim().min(1, 'Enter a name').max(100),
  description: z.string().trim().max(2000),
  is_public: z.boolean(),
  food: unique(moleculeIds.min(1, 'Choose at least one molecule')),
  seeds: unique(moleculeIds),
  rules: unique(z.array(z.enum(RULES)).min(1, 'Choose at least one reaction')),
  generations: z.number().int().min(1).max(5),
  max_carbons: z.number().int().min(2).max(6),
}
export const createSchema = z.object({
  ...fields,
  description: fields.description.default(''),
  is_public: fields.is_public.default(false),
  seeds: fields.seeds.default([]),
})
export const updateSchema = z
  .object(fields)
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Send at least one field to change')

const CHEMISTRY = ['food', 'seeds', 'rules', 'generations', 'max_carbons']

const canEdit = (user, network) => Boolean(user) && (user.id === network.user_id || user.role === 'admin')

/** Turns molecule ids into SMILES and lets Python grow the network. */
async function build(data) {
  const smiles = await networks.starters()
  for (const field of ['food', 'seeds']) {
    if (data[field].some((id) => !smiles[id])) {
      throw new ApiError(400, 'Some fields are not valid', [{ field, message: 'This molecule cannot be a starting one' }])
    }
  }
  if (data.seeds.some((id) => data.food.includes(id))) {
    throw new ApiError(400, 'Some fields are not valid', [{ field: 'seeds', message: 'A molecule cannot be both supply and trace' }])
  }
  return runWorker('build_network.py', {
    food: data.food.map((id) => smiles[id]),
    seeds: data.seeds.map((id) => smiles[id]),
    rules: data.rules,
    generations: data.generations,
    max_carbons: data.max_carbons,
  }, BUILD_TIMEOUT_MS)
}

/** Middleware: puts the network into req.network or answers 404, also for private ones of others. */
export async function load(req, res, next) {
  const network = await networks.findById(req.params.id)
  if (!network || !(network.is_public || canEdit(req.user, network))) throw new ApiError(404, 'Network not found')
  req.network = network
  next()
}

export function requireEditor(req, res, next) {
  if (!canEdit(req.user, req.network)) throw new ApiError(403, 'Only the author can change this network')
  next()
}

/** GET /api/networks?scope=public|mine|all */
export async function list(req, res) {
  const scope = req.query.scope ?? 'public'
  if (scope === 'public') return res.json({ networks: await networks.listPublic() })
  if (!req.user) throw new ApiError(401, 'Log in to continue')
  if (scope === 'mine') return res.json({ networks: await networks.listByUser(req.user.id) })
  if (scope !== 'all') throw new ApiError(400, 'scope must be public, mine or all')
  if (req.user.role !== 'admin') throw new ApiError(403, 'Only an administrator can do this')
  res.json({ networks: await networks.listAll() })
}

export const get = (req, res) => res.json({ network: req.network, can_edit: canEdit(req.user, req.network) })

export async function create(req, res) {
  const network = await networks.create(req.user.id, { ...req.body, result: await build(req.body) })
  res.status(201).location(`/api/networks/${network.id}`).json({ network })
}

export async function update(req, res) {
  const data = { ...req.network, ...req.body }
  // a new name does not change the chemistry, so Python runs only when it has to
  if (CHEMISTRY.some((key) => req.body[key] !== undefined)) data.result = await build(data)
  res.json({ network: await networks.update(req.network.id, data) })
}

export async function remove(req, res) {
  await networks.remove(req.network.id)
  res.status(204).end()
}
