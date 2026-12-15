import { z } from 'zod'
import { ApiError } from '../middleware/errors.js'
import * as users from '../models/users.js'

export const roleSchema = z.object({ role: z.enum(['user', 'admin']) })

/** Otherwise the last administrator could lock everyone out. */
function forbidSelf(req) {
  if (req.params.id === req.user.id) throw new ApiError(409, 'You cannot change your own account here')
}

export async function list(req, res) {
  res.json({ users: await users.list() })
}

export async function setRole(req, res) {
  forbidSelf(req)
  const user = await users.setRole(req.params.id, req.body.role)
  if (!user) throw new ApiError(404, 'User not found')
  res.json({ user })
}

export async function remove(req, res) {
  forbidSelf(req)
  if (!(await users.remove(req.params.id))) throw new ApiError(404, 'User not found')
  res.status(204).end()
}
