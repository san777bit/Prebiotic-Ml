import { query } from '../db.js'

export async function listMolecules() {
  const { rows } = await query('SELECT * FROM molecules ORDER BY id')
  return rows
}

/** Every route with its steps and papers nested inside, in one query. */
export async function listPathways() {
  const { rows } = await query(
    `SELECT p.*,
       (SELECT json_agg(json_build_object(
                 'id', s.id, 'condition_en', s.condition_en, 'condition_ru', s.condition_ru,
                 'molecules', (SELECT json_agg(json_build_object(
                                 'molecule_id', sm.molecule_id, 'role', sm.role, 'count', sm.count))
                               FROM step_molecules sm WHERE sm.step_id = s.id))
               ORDER BY s.position)
        FROM pathway_steps s WHERE s.pathway_id = p.id) AS steps,
       (SELECT json_agg(src ORDER BY src.year)
        FROM pathway_sources ps JOIN sources src ON src.id = ps.source_id
        WHERE ps.pathway_id = p.id) AS sources
     FROM pathways p ORDER BY p.id`,
  )
  return rows
}
