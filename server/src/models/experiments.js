import { query } from '../db.js'

/** Columns the simulation needs; also the keys of the JSON sent to the Python worker. */
export const PARAMETERS = [
  't_mean_c', 'amplitude_k', 'period_min', 'tau_min', 'ea_aldol', 'ea_iso', 'ea_cannizzaro',
]
const EDITABLE = ['name', 'description', 'is_public', ...PARAMETERS]

// Headline numbers of the newest run come along, so a list needs one query and no big JSON.
const SELECT = `
  SELECT e.*, u.name AS author,
         r.id AS run_id, r.status AS run_status,
         (r.result->>'ratio')::float AS ratio,
         (r.result->>'equivalent_heating_k')::float AS equivalent_heating_k,
         (r.result->>'sustained_constant')::boolean AS sustained_constant,
         (r.result->>'sustained_cycling')::boolean AS sustained_cycling
  FROM experiments e
  JOIN users u ON u.id = e.user_id
  LEFT JOIN LATERAL (SELECT * FROM runs WHERE experiment_id = e.id ORDER BY id DESC LIMIT 1) r ON TRUE`

export async function listPublic() {
  const { rows } = await query(`${SELECT} WHERE e.is_public ORDER BY e.id LIMIT 200`)
  return rows
}

export async function listByUser(userId) {
  const { rows } = await query(`${SELECT} WHERE e.user_id = $1 ORDER BY e.updated_at DESC`, [userId])
  return rows
}

export async function listAll() {
  const { rows } = await query(`${SELECT} ORDER BY e.id DESC LIMIT 500`)
  return rows
}

export async function findById(id) {
  const { rows } = await query(`${SELECT} WHERE e.id = $1`, [id])
  return rows[0]
}

export async function create(userId, data) {
  // column names come from the constant above, never from the request
  const placeholders = EDITABLE.map((_, i) => `$${i + 2}`).join(', ')
  const { rows } = await query(
    `INSERT INTO experiments (user_id, ${EDITABLE.join(', ')}) VALUES ($1, ${placeholders}) RETURNING id`,
    [userId, ...EDITABLE.map((key) => data[key])],
  )
  return findById(rows[0].id)
}

export async function update(id, changes) {
  const keys = EDITABLE.filter((key) => changes[key] !== undefined)
  const assignments = keys.map((key, i) => `${key} = $${i + 2}`).join(', ')
  await query(
    `UPDATE experiments SET ${assignments}, updated_at = now() WHERE id = $1`,
    [id, ...keys.map((key) => changes[key])],
  )
  return findById(id)
}

export async function remove(id) {
  await query('DELETE FROM experiments WHERE id = $1', [id])
}
