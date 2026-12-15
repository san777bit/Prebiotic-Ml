import { query } from '../db.js'

export async function create(experimentId, params) {
  const { rows } = await query(
    'INSERT INTO runs (experiment_id, params) VALUES ($1, $2) RETURNING id, status, created_at',
    [experimentId, params],
  )
  return rows[0]
}

export async function listByExperiment(experimentId) {
  const { rows } = await query(
    `SELECT id, status, params, error, created_at, finished_at, (result->>'ratio')::float AS ratio
     FROM runs WHERE experiment_id = $1 ORDER BY id DESC LIMIT 50`,
    [experimentId],
  )
  return rows
}

export async function findById(id) {
  const { rows } = await query('SELECT * FROM runs WHERE id = $1', [id])
  return rows[0]
}

/** False when the run was deleted together with its experiment while waiting. */
export async function markRunning(id) {
  const { rowCount } = await query("UPDATE runs SET status = 'running' WHERE id = $1", [id])
  return rowCount > 0
}

export const markDone = (id, result) =>
  query("UPDATE runs SET status = 'done', result = $2, finished_at = now() WHERE id = $1", [id, result])

export const markFailed = (id, error) =>
  query("UPDATE runs SET status = 'failed', error = $2, finished_at = now() WHERE id = $1", [id, error])

/** After a restart the Python processes are gone, so unfinished runs can never finish. */
export const failInterrupted = () =>
  query(`UPDATE runs SET status = 'failed', error = 'The server was restarted', finished_at = now()
         WHERE status IN ('queued', 'running')`)
