import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import * as auth from '../controllers/auth.js'
import { requireAuth } from '../middleware/auth.js'
import { ApiError } from '../middleware/errors.js'
import { validateBody } from '../middleware/validate.js'

// slows down password guessing: only failed requests are counted
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  handler: (req, res, next) => next(new ApiError(429, 'Too many attempts. Try again in 15 minutes')),
})

export const authRouter = Router()
  .post('/register', limiter, validateBody(auth.registerSchema), auth.register)
  .post('/login', limiter, validateBody(auth.loginSchema), auth.login)
  .get('/me', requireAuth, auth.me)
