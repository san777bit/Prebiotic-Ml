# Prebiotic Lab

**How did chemistry become life?** Prebiotic Lab is a full-stack web app about prebiotic chemistry: an atlas of
published routes from simple gases to sugars, amino acids and the parts of RNA, a builder that grows your own
reaction network, and a kinetic model with a tested research question.

**Live: https://prebiotic-lab.onrender.com** (free hosting: the first visit after a pause takes about a minute)

![Home page with a 3D model of ribose](docs/screenshots/home.png)

## Who it is for, and what it does

Origin-of-life chemistry is scattered over papers and Python scripts. This app lets a student or a chemist see the
routes side by side, change the starting molecules, and keep every result.

- **Atlas:** 8 routes and 45 molecules in 3D. Every step has its conditions and is checked for atom balance; every
  route lists its papers and what is still unclear.
- **Network builder:** choose molecules and allow any of 17 reaction rules. The server generates the network and
  finds self-amplifying cycles. Create, edit, delete and share networks.
- **Formose reactor:** experiments on one network in a flow reactor, constant temperature against swings. The server
  keeps the parameters and results of every run.
- **Research page:** question, method, findings, the negative result and the limits of the model.
- **Accounts:** users own their networks and experiments; administrators manage users and molecules.
- English and Russian, light and dark.

![A built network: the nodes are 3D models of the molecules](docs/screenshots/builder.png)
![One route of the atlas](docs/screenshots/atlas.png)
![A reactor experiment](docs/screenshots/experiment.png)

The builder shows what **can** form under the chosen rules, not how fast or with what yield.

## Tech stack

| Part | Choice | Why |
|---|---|---|
| Client | React 19, Vite, React Router, three.js, Recharts, d3-force | Linked views of the same data; three.js draws molecules and networks, d3-force only computes a layout |
| API | Node.js, Express 5, zod | Small and explicit; one zod schema gives both validation and error messages |
| Database | PostgreSQL 16, `pg` | The data is relational (users, networks, molecules, routes, experiments, runs); plain SQL with `$1` parameters |
| Auth | bcrypt, JWT | No session storage; works the same for the client and for Postman |
| Model | Python 3.11, RDKit, SciPy | The research code already existed; Node starts it as a child process |

```text
React client ──fetch /api──> Express: routes → middleware → controllers → models ──SQL──> PostgreSQL
                                                      └─> services/simulator.js ──stdin/stdout JSON──> worker/simulate.py, build_network.py
```

## Setup and run

You need Node.js 22+, Python 3.11 and Docker (or any PostgreSQL).

**Once:**

```powershell
npm install
py -3.11 -m venv .venv
.\.venv\Scripts\python -m pip install -r worker\requirements.txt
Copy-Item server\.env.example server\.env
```

Fill in `server/.env`: `DATABASE_URL`, `JWT_SECRET` and, if you want an administrator, `ADMIN_EMAIL` and
`ADMIN_PASSWORD`. The comments in the file show the local values. Then start the database and create the tables:

```powershell
npm run db:up
npm run db:setup
```

`db:setup` **resets** the database: it runs [schema.sql](server/db/schema.sql), [seed.sql](server/db/seed.sql) and [atlas.sql](server/db/atlas.sql).

**Every time:**

```powershell
npm run db:up
npm run dev
```

Open http://localhost:5173. The seed has a demo account: `demo@example.com`, password `formose-demo`.

## API

All paths start with `/api`. Errors look like `{ "error": { "message": "...", "details": [...] } }`.
Send the token as `Authorization: Bearer <token>`.

| Method | Path | Auth | Description |
|---|---|---|---|
| GET | `/health` | no | API and database status |
| POST | `/auth/register` | no | Create an account, returns a token |
| POST | `/auth/login` | no | Log in, returns a token |
| GET | `/auth/me` | user | Current user |
| GET | `/atlas` | no | Molecules with 3D geometry, routes, steps and papers |
| GET | `/networks?scope=public` | no | Public networks; `mine` needs a user, `all` an admin |
| POST | `/networks` | user | Build and save a network |
| GET | `/networks/:id` | no* | One network with species, reactions and cycles |
| PATCH | `/networks/:id` | author or admin | Change it; rebuilt only if the chemistry changed |
| DELETE | `/networks/:id` | author or admin | Delete a network |
| GET | `/network` | no | Formose reactor: species, reactions and cycles |
| PATCH | `/network/species/:id` | admin | Change the name or notes of a molecule |
| GET | `/experiments?scope=public` | no | Public experiments; `mine` needs a user, `all` an admin |
| POST | `/experiments` | user | Create an experiment |
| GET | `/experiments/:id` | no* | One experiment |
| PATCH | `/experiments/:id` | author or admin | Change any fields |
| DELETE | `/experiments/:id` | author or admin | Delete with all runs |
| GET | `/experiments/:id/runs` | no* | Run history |
| POST | `/experiments/:id/runs` | author or admin | Start a simulation, answers 202 at once |
| GET | `/runs/:id` | no* | Run status and result |
| GET | `/users` | admin | All users |
| PATCH | `/users/:id` | admin | Change the role |
| DELETE | `/users/:id` | admin | Delete a user with their networks and experiments |

\* Private networks and experiments are visible only to the author and administrators; for others they answer 404.

Status codes: `200`, `201` created, `202` run accepted, `204` deleted, `400` invalid input, `401` not logged in,
`403` not allowed, `404` not found, `409` duplicate or already running, `429` too many failed logins or builds.

## Database

```text
users 1──* experiments 1──* runs
users 1──* networks *──* molecules      (through network_molecules: supply or trace)
pathways 1──* pathway_steps *──* molecules   (through step_molecules: role, count)
pathways *──* sources     (through pathway_sources)
species *──* reactions   (through reaction_species: role, count)
species *──* cycles      (through cycle_species: position)
```

A run stores a copy of its parameters, so editing an experiment never changes the meaning of old results. A partial
unique index allows only one unfinished run per experiment.

## Tests

```powershell
npm test
.\.venv\Scripts\python -m pytest -q
```

`npm test` needs the local database. It creates separate test databases and checks the API from end to
end: CRUD, validation, access rights, CORS, network building and a real simulation compared with the project's own result. The Python tests
also need `pip install pytest scikit-learn matplotlib`. [docs/requests.http](docs/requests.http) has the same requests for a manual demo.

## Deployment

The [Dockerfile](Dockerfile) builds one image with the client, the API and the Python worker.
[render.yaml](render.yaml) describes the service for Render; the database can be a free Neon project. Set `DATABASE_URL`,
`ADMIN_EMAIL` and `ADMIN_PASSWORD` in the Render dashboard. Tables are created on the first start.

## The research

In the formose reaction, formaldehyde turns into sugars, and the sugars speed up the making of more sugars. In a flow
reactor the network must grow faster than it is washed out. At 60 ± 15 °C fast swings lower the survival threshold from
257 to 193 minutes, but constant heating by about 5 degrees does the same. The original hypothesis, that swings
specifically favour self-replication, is **not supported**.

| | |
|---|---|
| Question | Do temperature swings help an autocatalytic network beat dilution in a way constant conditions cannot? |
| Network | Four reaction rules (RDKit), up to C6: 26 species, 75 reactions |
| Cycles | Found by enumeration and linear programming: 9 minimal, the Breslow cycle among them |
| Kinetics | Mass action, Arrhenius, thermodynamically consistent: `k_reverse = k_forward / K(T)` |
| Metric | Critical residence time τc, where the growth rate (an eigenvalue or Floquet exponent) is zero |
| Robustness | 200 random parameter sets: swings help in 98%, median ratio 0.76 (90% between 0.52 and 0.96) |
| Negative result | The effect equals constant heating by about 5 K |
| Limits | Cannizzaro kinetics, the aldol rate and entropies are assumptions; no pH or Ca²⁺ catalysis; not yet compared with an experiment |

Reproduce it (about 5 minutes, needs matplotlib and scikit-learn):

```powershell
.\.venv\Scripts\python scripts\run_formose.py
.\.venv\Scripts\python scripts\run_cycling.py
```

Details: [STATE.md](STATE.md) (results and open questions), [DISCUSSION.md](DISCUSSION.md) (decisions, in Russian),
[RESOURCES.md](RESOURCES.md) (sources).

## Layout

```text
client/src/     pages, components, lib (API client, auth, translations)
server/src/     routes, controllers, models, middleware, services
server/db/      schema.sql, seed.sql, atlas.sql, setup.js
server/test/    end-to-end API tests
worker/         simulate.py, build_network.py; export_catalog.py and export_atlas.py write the seed files
src/prebiotic/  the research model
scripts/        full experiments, results go to results/
```
