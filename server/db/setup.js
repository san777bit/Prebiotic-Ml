// Creates the tables, loads the seed data and (optionally) an admin account.
// `node db/setup.js`            resets the database
// `node db/setup.js --if-empty` does nothing when the tables already exist (used on deploy)
import { readFile } from 'node:fs/promises'
import bcrypt from 'bcrypt'
import '../src/config.js'
import { pool } from '../src/db.js'

const sql = (name) => readFile(new URL(name, import.meta.url), 'utf8')

export async function setupDatabase({ ifEmpty = false } = {}) {
  if (ifEmpty) {
    const { rows } = await pool.query("SELECT to_regclass('public.users') AS existing")
    if (rows[0].existing) return console.log('Database already set up')
  }
  await pool.query(await sql('./schema.sql'))
  await pool.query(await sql('./seed.sql')) // demo user and the reactor section
  await pool.query(await sql('./atlas.sql')) // atlas and sample networks

  const { ADMIN_EMAIL, ADMIN_PASSWORD } = process.env
  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    await pool.query(
      `INSERT INTO users (email, name, password_hash, role) VALUES ($1, 'Admin', $2, 'admin')`,
      [ADMIN_EMAIL.toLowerCase(), await bcrypt.hash(ADMIN_PASSWORD, 10)],
    )
  }
  console.log('Database is ready')
}

if (process.argv[1]?.endsWith('setup.js')) {
  await setupDatabase({ ifEmpty: process.argv.includes('--if-empty') })
  await pool.end()
}
