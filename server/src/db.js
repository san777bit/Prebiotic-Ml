import pg from 'pg'
import { config } from './config.js'

export const pool = new pg.Pool({ connectionString: config.databaseUrl })
// an idle connection can be closed by the server (hosted databases do it); do not crash the API
pool.on('error', (err) => console.error('Idle database connection lost:', err.message))

/** Parameterized query: values always go separately as $1, $2, never inside the SQL text. */
export const query = (text, values) => pool.query(text, values)
