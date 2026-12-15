import { pool, query } from '../db.js'

const COLUMNS = ['name', 'description', 'is_public', 'rules', 'generations', 'max_carbons', 'result']
const JSON_COLUMNS = new Set(['rules', 'result'])
const toSql = (key, value) => (JSON_COLUMNS.has(key) ? JSON.stringify(value) : value)

const MOLECULES = (role) => `ARRAY(
  SELECT molecule_id FROM network_molecules WHERE network_id = n.id AND role = '${role}' ORDER BY molecule_id)`

// For lists: the counts instead of the whole result, which can be 100 KB.
const SUMMARY = `
  SELECT n.id, n.user_id, n.name, n.description, n.is_public, n.generations, n.max_carbons, n.updated_at,
         u.name AS author, ${MOLECULES('food')} AS food, ${MOLECULES('seed')} AS seeds,
         jsonb_array_length(n.result->'species') AS species_count,
         jsonb_array_length(n.result->'reactions') AS reaction_count,
         jsonb_array_length(n.result->'cycles') AS cycle_count
  FROM networks n JOIN users u ON u.id = n.user_id`

export async function listPublic() {
  const { rows } = await query(`${SUMMARY} WHERE n.is_public ORDER BY n.id LIMIT 200`)
  return rows
}

export async function listByUser(userId) {
  const { rows } = await query(`${SUMMARY} WHERE n.user_id = $1 ORDER BY n.updated_at DESC`, [userId])
  return rows
}

export async function listAll() {
  const { rows } = await query(`${SUMMARY} ORDER BY n.id DESC LIMIT 500`)
  return rows
}

export async function findById(id) {
  const { rows } = await query(
    `SELECT n.*, u.name AS author, ${MOLECULES('food')} AS food, ${MOLECULES('seed')} AS seeds
     FROM networks n JOIN users u ON u.id = n.user_id WHERE n.id = $1`,
    [id],
  )
  return rows[0]
}

/** Starting molecules allowed in the builder, as { id: SMILES }. */
export async function starters() {
  const { rows } = await query('SELECT id, smiles FROM molecules WHERE is_starter')
  return Object.fromEntries(rows.map((m) => [m.id, m.smiles]))
}

/** Two tables change together, so both changes are one transaction: all or nothing. */
async function transaction(work) {
  const client = await pool.connect()
  try {
    await client.query('BEGIN')
    const result = await work(client)
    await client.query('COMMIT')
    return result
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

async function replaceMolecules(client, id, { food, seeds }) {
  await client.query('DELETE FROM network_molecules WHERE network_id = $1', [id])
  await client.query(
    `INSERT INTO network_molecules (network_id, molecule_id, role)
     SELECT $1::int, unnest($2::int[]), 'food' UNION ALL SELECT $1::int, unnest($3::int[]), 'seed'`,
    [id, food, seeds],
  )
}

export async function create(userId, data) {
  const id = await transaction(async (client) => {
    const { rows } = await client.query(
      `INSERT INTO networks (user_id, ${COLUMNS.join(', ')})
       VALUES ($1, ${COLUMNS.map((_, i) => `$${i + 2}`).join(', ')}) RETURNING id`,
      [userId, ...COLUMNS.map((key) => toSql(key, data[key]))],
    )
    await replaceMolecules(client, rows[0].id, data)
    return rows[0].id
  })
  return findById(id)
}

export async function update(id, data) {
  await transaction(async (client) => {
    await client.query(
      `UPDATE networks SET ${COLUMNS.map((key, i) => `${key} = $${i + 2}`).join(', ')}, updated_at = now() WHERE id = $1`,
      [id, ...COLUMNS.map((key) => toSql(key, data[key]))],
    )
    await replaceMolecules(client, id, data)
  })
  return findById(id)
}

export async function remove(id) {
  await query('DELETE FROM networks WHERE id = $1', [id])
}
