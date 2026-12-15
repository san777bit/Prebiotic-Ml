// End-to-end API tests: real Express app, real PostgreSQL, real Python worker.
// They use their own database (formose_test), so your development data is safe.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import pg from 'pg'

const ADMIN_URL = process.env.TEST_ADMIN_URL ?? 'postgres://formose:formose@localhost:5433/formose'
const TEST_DB = 'formose_test'
const testUrl = new URL(ADMIN_URL)
testUrl.pathname = `/${TEST_DB}`

// must be set before the app is imported, because config.js reads them once
process.env.DATABASE_URL = testUrl.href
process.env.JWT_SECRET = 'test-secret'
process.env.CLIENT_ORIGIN = 'http://localhost:5173'
process.env.ADMIN_EMAIL = 'admin@test.local'
process.env.ADMIN_PASSWORD = 'admin-password'

let server, base, pool
const tokens = {}

/** fetch + JSON: returns { status, body, headers }. */
async function api(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(body !== undefined && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body === undefined ? undefined : typeof body === 'string' ? body : JSON.stringify(body),
  })
  const text = await res.text()
  return { status: res.status, body: text ? JSON.parse(text) : null, headers: res.headers }
}

const experiment = {
  name: 'Test', t_mean_c: 60, amplitude_k: 15, period_min: 5, tau_min: 220,
  ea_aldol: 64, ea_iso: 35.4, ea_cannizzaro: 90,
}

before(async () => {
  const admin = new pg.Client({ connectionString: ADMIN_URL })
  await admin.connect()
  await admin.query(`DROP DATABASE IF EXISTS ${TEST_DB} WITH (FORCE)`)
  await admin.query(`CREATE DATABASE ${TEST_DB}`)
  await admin.end()

  const { setupDatabase } = await import('../db/setup.js')
  await setupDatabase()
  const { app } = await import('../src/app.js')
  ;({ pool } = await import('../src/db.js'))
  server = app.listen(0)
  base = `http://localhost:${server.address().port}/api`

  for (const name of ['alice', 'bob']) {
    const res = await api('POST', '/auth/register', {
      body: { email: `${name}@test.local`, name, password: 'password-123' },
    })
    assert.equal(res.status, 201)
    tokens[name] = res.body.token
  }
  const res = await api('POST', '/auth/login', {
    body: { email: 'admin@test.local', password: 'admin-password' },
  })
  tokens.admin = res.body.token
})

after(async () => {
  server?.close()
  await pool?.end()
})

test('register: no hash in the answer, 409 for a duplicate, 400 for bad input', async () => {
  const body = { email: 'Carol@Test.local', name: 'Carol', password: 'password-123' }
  const created = await api('POST', '/auth/register', { body })
  assert.equal(created.status, 201)
  assert.equal(created.body.user.email, 'carol@test.local')
  assert.ok(!JSON.stringify(created.body).includes('hash'))

  assert.equal((await api('POST', '/auth/register', { body })).status, 409)
  const bad = await api('POST', '/auth/register', { body: { email: 'x', name: '', password: 'short' } })
  assert.equal(bad.status, 400)
  assert.deepEqual(bad.body.error.details.map((d) => d.field).sort(), ['email', 'name', 'password'])
})

test('login: 401 for a wrong password and for an unknown email, with the same message', async () => {
  const wrong = await api('POST', '/auth/login', { body: { email: 'alice@test.local', password: 'nope' } })
  const unknown = await api('POST', '/auth/login', { body: { email: 'no@test.local', password: 'nope' } })
  assert.equal(wrong.status, 401)
  assert.deepEqual(wrong.body, unknown.body)
})

test('a missing, broken or forged token gives 401', async () => {
  assert.equal((await api('GET', '/auth/me')).status, 401)
  assert.equal((await api('GET', '/auth/me', { token: 'garbage' })).status, 401)
  const [header, payload] = tokens.alice.split('.')
  assert.equal((await api('GET', '/auth/me', { token: `${header}.${payload}.x` })).status, 401)
  assert.equal((await api('GET', '/auth/me', { token: tokens.alice })).body.user.name, 'alice')
})

test('experiments: full CRUD with 201, 200, 204 and 404', async () => {
  const token = tokens.alice
  const created = await api('POST', '/experiments', { token, body: experiment })
  assert.equal(created.status, 201)
  const path = `/experiments/${created.body.experiment.id}`

  assert.equal((await api('GET', path, { token })).body.can_edit, true)
  const patched = await api('PATCH', path, { token, body: { tau_min: 300 } })
  assert.equal(patched.status, 200)
  assert.equal(patched.body.experiment.tau_min, 300)
  assert.equal(patched.body.experiment.amplitude_k, 15, 'other fields stay')

  assert.equal((await api('POST', '/experiments', { token, body: experiment })).status, 409)
  assert.equal((await api('DELETE', path, { token })).status, 204)
  assert.equal((await api('GET', path, { token })).status, 404)
})

test('experiments: bad input gives 400', async () => {
  const token = tokens.alice
  const post = (body) => api('POST', '/experiments', { token, body })
  assert.equal((await post({ ...experiment, t_mean_c: 500 })).status, 400)
  assert.equal((await post({ ...experiment, tau_min: '220' })).status, 400)
  assert.equal((await post('{broken')).status, 400)
  assert.equal((await api('GET', '/experiments/abc')).status, 400)
  assert.equal((await api('PATCH', '/experiments/1', { token: tokens.admin, body: {} })).status, 400)
})

test('SQL in a text field is stored as plain text', async () => {
  const name = "x'); DROP TABLE users; --"
  const res = await api('POST', '/experiments', { token: tokens.bob, body: { ...experiment, name } })
  assert.equal(res.body.experiment.name, name)
  assert.equal((await api('GET', '/auth/me', { token: tokens.bob })).status, 200)
})

test('access: private is hidden (404), public is read-only for others (403), guests get 401', async () => {
  const { body } = await api('POST', '/experiments', {
    token: tokens.alice, body: { ...experiment, name: 'Access' },
  })
  const path = `/experiments/${body.experiment.id}`
  assert.equal((await api('GET', path, { token: tokens.bob })).status, 404)
  assert.equal((await api('GET', path)).status, 404)
  assert.equal((await api('GET', path, { token: tokens.admin })).status, 200)

  await api('PATCH', path, { token: tokens.alice, body: { is_public: true } })
  assert.equal((await api('GET', path)).status, 200)
  assert.equal((await api('PATCH', path, { token: tokens.bob, body: { name: 'Mine' } })).status, 403)
  assert.equal((await api('DELETE', path, { token: tokens.bob })).status, 403)
  assert.equal((await api('POST', `${path}/runs`, { token: tokens.bob })).status, 403)
  assert.equal((await api('DELETE', path)).status, 401)
})

test('lists: public for everyone, mine needs a login, all needs an admin', async () => {
  const open = await api('GET', '/experiments')
  assert.ok(open.body.experiments.length >= 5)
  assert.ok(open.body.experiments.every((e) => e.is_public))
  assert.equal((await api('GET', '/experiments?scope=mine')).status, 401)
  assert.equal((await api('GET', '/experiments?scope=all', { token: tokens.bob })).status, 403)
  assert.equal((await api('GET', '/experiments?scope=all', { token: tokens.admin })).status, 200)
  assert.equal((await api('GET', '/experiments?scope=x', { token: tokens.bob })).status, 400)
})

test('network: 26 species, 75 reactions, 9 cycles; only an admin may edit', async () => {
  const { body } = await api('GET', '/network')
  assert.deepEqual([body.species.length, body.reactions.length, body.cycles.length], [26, 75, 9])
  const edit = (token) => api('PATCH', '/network/species/1', { token, body: { notes: 'checked' } })
  assert.equal((await edit()).status, 401)
  assert.equal((await edit(tokens.bob)).status, 403)
  assert.equal((await edit(tokens.admin)).body.species.notes, 'checked')
})

test('users: admin only; a removed account loses access at once', async () => {
  assert.equal((await api('GET', '/users', { token: tokens.bob })).status, 403)
  const { body } = await api('GET', '/users', { token: tokens.admin })
  assert.ok(!JSON.stringify(body).includes('hash'))
  const id = (email) => body.users.find((u) => u.email === email).id

  const self = `/users/${id('admin@test.local')}`
  assert.equal((await api('PATCH', self, { token: tokens.admin, body: { role: 'user' } })).status, 409)

  const { body: temp } = await api('POST', '/auth/register', {
    body: { email: 'temp@test.local', name: 'Temp', password: 'password-123' },
  })
  assert.equal((await api('DELETE', `/users/${temp.user.id}`, { token: tokens.admin })).status, 204)
  assert.equal((await api('GET', '/auth/me', { token: temp.token })).status, 401)
})

test('CORS: only the client origin is allowed', async () => {
  const { headers } = await api('GET', '/health')
  assert.equal(headers.get('access-control-allow-origin'), 'http://localhost:5173')
})

test('unknown route: 404 as JSON', async () => {
  const res = await api('GET', '/nothing')
  assert.equal(res.status, 404)
  assert.ok(res.body.error.message)
})

test('run: button to database row, with the numbers of the research script', async () => {
  const token = tokens.alice
  const { body } = await api('POST', '/experiments', { token, body: { ...experiment, name: 'Run' } })
  const runsPath = `/experiments/${body.experiment.id}/runs`
  const started = await api('POST', runsPath, { token })
  assert.equal(started.status, 202)
  assert.equal((await api('POST', runsPath, { token })).status, 409, 'a second run must wait')

  let run
  do {
    await new Promise((resolve) => setTimeout(resolve, 500))
    run = (await api('GET', `/runs/${started.body.run.id}`, { token })).body.run
  } while (run.status === 'queued' || run.status === 'running')
  assert.equal(run.status, 'done', run.error)
  // results/summary.json: tau_c_ratio_fast = 0.7518
  assert.ok(Math.abs(run.result.ratio - 0.7518) < 0.001)
  assert.equal((await api('GET', `/runs/${run.id}`, { token: tokens.bob })).status, 404)
})
