import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..')
dotenv.config({ path: path.join(ROOT, 'server/.env'), quiet: true })

function required(name) {
  const value = process.env[name]
  if (!value) throw new Error(`${name} is not set. Copy server/.env.example to server/.env and fill it in.`)
  return value
}

function findPython() {
  const candidates = [
    path.join(ROOT, '.venv/Scripts/python.exe'), // Windows
    path.join(ROOT, '.venv/bin/python'), // Linux, macOS
  ]
  return process.env.PYTHON_PATH || candidates.find(existsSync) || 'python3'
}

export const config = {
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  port: Number(process.env.PORT) || 4000,
  python: findPython(),
  runTimeoutMs: 10 * 60 * 1000,
}
