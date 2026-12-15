import { z } from 'zod'
import { ApiError } from '../middleware/errors.js'
import * as network from '../models/network.js'

export const speciesSchema = z
  .object({ name: z.string().trim().min(1).max(80), notes: z.string().trim().max(1000) })
  .partial()
  .refine((body) => Object.keys(body).length > 0, 'Send a name or notes')

export async function get(req, res) {
  const [species, reactions, cycles] = await Promise.all([
    network.listSpecies(), network.listReactions(), network.listCycles(),
  ])
  res.json({ species, reactions, cycles })
}

export async function updateSpecies(req, res) {
  const species = await network.updateSpecies(req.params.id, req.body)
  if (!species) throw new ApiError(404, 'Species not found')
  res.json({ species })
}
