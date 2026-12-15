/** An error the client may see: throw new ApiError(404, 'Experiment not found'). */
export class ApiError extends Error {
  constructor(status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

const UNIQUE_VIOLATION = '23505'
const DUPLICATE_MESSAGES = {
  users_email_key: 'This email is already registered',
  experiments_user_id_name_key: 'You already have an experiment with this name',
  networks_user_id_name_key: 'You already have a network with this name',
  one_active_run: 'This experiment is already running',
}

export function notFound(req, res, next) {
  next(new ApiError(404, `No route ${req.method} ${req.originalUrl.split('?')[0]}`))
}

/** Last middleware: every error leaves the API as { error: { message, details } }. */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)
  if (err.code === UNIQUE_VIOLATION) {
    err = new ApiError(409, DUPLICATE_MESSAGES[err.constraint] ?? 'Already exists')
  } else if (err.type === 'entity.parse.failed') {
    err = new ApiError(400, 'The request body is not valid JSON')
  } else if (err.type === 'entity.too.large') {
    err = new ApiError(413, 'The request body is too large')
  }
  const known = err instanceof ApiError
  if (!known) console.error(err) // details stay in the server log
  res.status(known ? err.status : 500).json({
    error: { message: known ? err.message : 'Internal server error', details: err.details },
  })
}
