import bcrypt from 'bcrypt'
import { z } from 'zod'
import { signToken } from '../middleware/auth.js'
import { ApiError } from '../middleware/errors.js'
import * as users from '../models/users.js'

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email').max(200))
export const registerSchema = z.object({
  email,
  name: z.string().trim().min(1, 'Enter your name').max(80),
  // bcrypt reads only the first 72 bytes, so longer passwords are refused instead of cut
  password: z.string().min(8, 'Use at least 8 characters')
    .refine((p) => Buffer.byteLength(p) <= 72, 'Use at most 72 bytes'),
})
export const loginSchema = z.object({ email, password: z.string().min(1, 'Enter your password') })

// Compared when the email is unknown, so both failures take the same time.
const DUMMY_HASH = bcrypt.hashSync('not a real password', 10)

export async function register(req, res) {
  const { email, name, password } = req.body
  const user = await users.create({ email, name, passwordHash: await bcrypt.hash(password, 10) })
  res.status(201).json({ user, token: signToken(user) })
}

export async function login(req, res) {
  const found = await users.findWithHash(req.body.email)
  const matches = await bcrypt.compare(req.body.password, found?.password_hash ?? DUMMY_HASH)
  if (!found || !matches) throw new ApiError(401, 'Wrong email or password')
  const { password_hash, ...user } = found
  res.json({ user, token: signToken(user) })
}

export const me = (req, res) => res.json({ user: req.user })
