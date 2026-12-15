import { existsSync } from 'node:fs'
import path from 'node:path'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { config, ROOT } from './config.js'
import { query } from './db.js'
import { errorHandler, notFound } from './middleware/errors.js'
import { atlasRouter } from './routes/atlas.js'
import { authRouter } from './routes/auth.js'
import { experimentsRouter, runsRouter } from './routes/experiments.js'
import { networkRouter } from './routes/network.js'
import { networksRouter } from './routes/networks.js'
import { usersRouter } from './routes/users.js'

export const app = express()
app.set('trust proxy', 1) // hosting puts one proxy in front; needed for the real client IP

app.use(helmet())
app.use(cors({ origin: config.clientOrigin })) // only our client may read answers from another origin
app.use(express.json({ limit: '50kb' }))

app.get('/api/health', async (req, res) => {
  await query('SELECT 1')
  res.json({ status: 'ok' })
})
app.use('/api/auth', authRouter)
app.use('/api/atlas', atlasRouter)
app.use('/api/networks', networksRouter) // networks built by users
app.use('/api/network', networkRouter) // the formose network of the reactor
app.use('/api/experiments', experimentsRouter)
app.use('/api/runs', runsRouter)
app.use('/api/users', usersRouter)
app.use('/api', notFound)

// In production the API also serves the built client, so one service is enough.
const dist = path.join(ROOT, 'client/dist')
if (existsSync(dist)) {
  app.use(express.static(dist))
  app.get('/{*page}', (req, res) => res.sendFile(path.join(dist, 'index.html')))
}
app.use(errorHandler)
