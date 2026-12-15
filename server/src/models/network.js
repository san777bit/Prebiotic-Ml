import { query } from '../db.js'

export async function listSpecies() {
  const { rows } = await query('SELECT * FROM species ORDER BY id')
  return rows
}

export async function listReactions() {
  const { rows } = await query(
    `SELECT r.*, json_agg(json_build_object(
              'species_id', rs.species_id, 'role', rs.role, 'count', rs.count)) AS species
     FROM reactions r JOIN reaction_species rs ON rs.reaction_id = r.id
     GROUP BY r.id ORDER BY r.id`,
  )
  return rows
}

export async function listCycles() {
  const { rows } = await query(
    `SELECT c.id, c.name, array_agg(cs.species_id ORDER BY cs.position) AS species_ids
     FROM cycles c JOIN cycle_species cs ON cs.cycle_id = c.id
     GROUP BY c.id ORDER BY c.id`,
  )
  return rows
}

export async function updateSpecies(id, { name, notes }) {
  const { rows } = await query(
    `UPDATE species SET name = COALESCE($2, name), notes = COALESCE($3, notes) WHERE id = $1 RETURNING *`,
    [id, name ?? null, notes ?? null],
  )
  return rows[0]
}
