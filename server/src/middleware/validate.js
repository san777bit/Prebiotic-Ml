import { z } from 'zod'
import { ApiError } from './errors.js'

/** Checks req.body with a zod schema and replaces it with the cleaned value. */
export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body ?? {})
  if (!result.success) {
    const details = result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message }))
    throw new ApiError(400, 'Some fields are not valid', details)
  }
  req.body = result.data
  next()
}

const id = z.coerce.number().int().positive().max(2147483647)

/** router.param('id', parseId): turns "12" into 12, answers 400 for "abc". */
export function parseId(req, res, next, value) {
  const result = id.safeParse(value)
  if (!result.success) throw new ApiError(400, 'The id must be a positive integer')
  req.params.id = result.data
  next()
}
