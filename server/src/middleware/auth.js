import jwt from 'jsonwebtoken'
import { config } from '../config.js'
import * as users from '../models/users.js'
import { ApiError } from './errors.js'

export const signToken = (user) =>
  jwt.sign({}, config.jwtSecret, { subject: String(user.id), expiresIn: '7d', algorithm: 'HS256' })

async function userFromRequest(req) {
  const [scheme, token] = (req.get('authorization') ?? '').split(' ')
  if (scheme !== 'Bearer' || !token) return null
  let payload
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] })
  } catch {
    throw new ApiError(401, 'Your session has expired. Log in again')
  }
  // The role is read from the database, so a role change or a deleted account works at once.
  const user = await users.findById(Number(payload.sub))
  if (!user) throw new ApiError(401, 'This account no longer exists')
  return user
}

/** Public routes: req.user is set when a token is sent, null otherwise. */
export async function optionalAuth(req, res, next) {
  req.user = await userFromRequest(req)
  next()
}

/** 401: we do not know who you are. */
export async function requireAuth(req, res, next) {
  req.user = await userFromRequest(req)
  if (!req.user) throw new ApiError(401, 'Log in to continue')
  next()
}

/** 403: we know who you are, but you may not do this. Use after requireAuth. */
export function requireAdmin(req, res, next) {
  if (req.user.role !== 'admin') throw new ApiError(403, 'Only an administrator can do this')
  next()
}
