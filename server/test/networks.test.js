// Atlas and builder: real Express app, real PostgreSQL, real Python. Own database: formose_test_networks.
import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import pg from 'pg'

const ADMIN_URL = process.env.TEST_ADMIN_URL ?? 'postgres://formose:formose@localhost:5433/formose'
const TEST_DB = 'formose_test_networks'
const testUrl = new URL(ADMIN_URL)
testUrl.pathname = `/${TEST_DB}`
// must be set before the app is imported, because config.js reads them once
process.env.DATABASE_URL = testUrl.href
process.env.JWT_SECRET = 'test-secret'
process.env.CLIENT_ORIGIN = 'http://localhost:5173'

let server, base, pool, network
const tokens = {}
const id = {} // molecule slug -> id

async function api(method, path, { token, body } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  })
  const text = await res.text()
  return { status: res.status, body: text ? JSON.parse(text) : null }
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
    tokens[name] = res.body.token
  }
})
after(async () => {
  server.close()
  await pool.end()
})

const strecker = () => ({
  name: 'Glycine', food: [id.formaldehyde, id['hydrogen-cyanide'], id.ammonia], seeds: [],
  rules: ['imine', 'strecker', 'nitrile_hydration', 'amide_hydrolysis'], generations: 4, max_carbons: 4,
})

test('atlas returns molecules with 3D shapes and routes with steps and papers', async () => {
  const { status, body } = await api('GET', '/atlas')
  assert.equal(status, 200)
  for (const m of body.molecules) id[m.slug] = m.id
  const adenine = body.pathways.find((p) => p.slug === 'adenine')
  assert.equal(adenine.steps.length, 5)
  assert.equal(adenine.steps[0].molecules.find((m) => m.role === 'reactant').count, 2)
  assert.ok(adenine.sources.every((s) => s.url.startsWith('https://doi.org/')))
  assert.equal(body.molecules.find((m) => m.slug === 'formaldehyde').geometry.atoms.length, 4)
})

test('creating a network needs an account: 401', async () => {
  assert.equal((await api('POST', '/networks', { body: strecker() })).status, 401)
})

test('a network is built by Python and saved: 201', async () => {
  const { status, body } = await api('POST', '/networks', { token: tokens.alice, body: strecker() })
  assert.equal(status, 201)
  network = body.network
  assert.ok(network.result.species.some((s) => s.smiles === 'NCC(=O)O'), 'glycine is in the result')
  assert.deepEqual(network.food, strecker().food.sort((a, b) => a - b))
  assert.equal(network.is_public, false)
})

test('the same name twice: 409', async () => {
  assert.equal((await api('POST', '/networks', { token: tokens.alice, body: strecker() })).status, 409)
})

test('invalid settings: 400 with the field', async () => {
  const cases = [
    ['food', []], ['rules', ['magic']], ['generations', 9],
    ['food', [id.ribose]], // exists, but is not a starting molecule
    ['seeds', [id.ammonia]], // already in the constant supply
  ]
  for (const [field, value] of cases) {
    const res = await api('POST', '/networks', { token: tokens.alice, body: { ...strecker(), name: 'Bad', [field]: value } })
    assert.equal(res.status, 400, field)
    assert.ok(res.body.error.details.some((d) => d.field.startsWith(field)), field)
  }
})

test('a private network looks missing to others: 404, a public one is read-only: 403', async () => {
  const path = `/networks/${network.id}`
  assert.equal((await api('GET', path)).status, 404)
  assert.equal((await api('GET', path, { token: tokens.bob })).status, 404)
  const shared = await api('PATCH', path, { token: tokens.alice, body: { is_public: true } })
  assert.equal(shared.status, 200)
  assert.deepEqual(shared.body.network.result, network.result) // not rebuilt
  assert.equal((await api('GET', path)).body.can_edit, false)
  assert.equal((await api('PATCH', path, { token: tokens.bob, body: { name: 'Mine' } })).status, 403)
  assert.equal((await api('DELETE', path, { token: tokens.bob })).status, 403)
})

test('changing the chemistry rebuilds the result', async () => {
  const { body } = await api('PATCH', `/networks/${network.id}`, {
    token: tokens.alice, body: { food: [id.acetaldehyde, id['hydrogen-cyanide'], id.ammonia] },
  })
  const smiles = body.network.result.species.map((s) => s.smiles)
  assert.ok(smiles.includes('CC(N)C(=O)O'), 'alanine')
  assert.ok(!smiles.includes('NCC(=O)O'), 'no glycine any more')
})

test('formose needs a trace of glycolaldehyde to amplify itself', async () => {
  const { body } = await api('GET', '/networks')
  const sample = body.networks.find((n) => n.name.startsWith('Formose'))
  assert.deepEqual(sample.seeds, [id.glycolaldehyde])
  assert.ok(sample.cycle_count > 0)
})

test('lists by scope: 401 without an account, 403 for all', async () => {
  assert.equal((await api('GET', '/networks?scope=mine')).status, 401)
  assert.equal((await api('GET', '/networks?scope=all', { token: tokens.bob })).status, 403)
  assert.equal((await api('GET', '/networks?scope=mine', { token: tokens.alice })).body.networks.length, 1)
})

test('delete: 204, then 404', async () => {
  const path = `/networks/${network.id}`
  assert.equal((await api('DELETE', path, { token: tokens.alice })).status, 204)
  assert.equal((await api('GET', path, { token: tokens.alice })).status, 404)
})
