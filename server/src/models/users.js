import { query } from '../db.js'

// password_hash is deliberately not in this list, so it cannot reach a response by accident
const PUBLIC = 'id, email, name, role, created_at'

export async function create({ email, name, passwordHash }) {
  const { rows } = await query(
    `INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3) RETURNING ${PUBLIC}`,
    [email, name, passwordHash],
  )
  return rows[0]
}

export async function findById(id) {
  const { rows } = await query(`SELECT ${PUBLIC} FROM users WHERE id = $1`, [id])
  return rows[0]
}

/** Only for login: the one query that reads the hash. */
export async function findWithHash(email) {
  const { rows } = await query(`SELECT ${PUBLIC}, password_hash FROM users WHERE email = $1`, [email])
  return rows[0]
}

export async function list() {
  const { rows } = await query(
    `SELECT u.id, u.email, u.name, u.role, u.created_at, count(e.id)::int AS experiments
     FROM users u LEFT JOIN experiments e ON e.user_id = u.id
     GROUP BY u.id ORDER BY u.id`,
  )
  return rows
}

export async function setRole(id, role) {
  const { rows } = await query(`UPDATE users SET role = $2 WHERE id = $1 RETURNING ${PUBLIC}`, [id, role])
  return rows[0]
}

export async function remove(id) {
  const { rowCount } = await query('DELETE FROM users WHERE id = $1', [id])
  return rowCount > 0
}
