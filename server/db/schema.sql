-- Formose Lab schema. Running this file resets the database.
DROP TABLE IF EXISTS runs, experiments, cycle_species, cycles, reaction_species, reactions, species, users CASCADE;

CREATE TABLE users (
  id            SERIAL PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE CHECK (email = lower(email)),
  name          TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Reaction network: species and reactions are many-to-many through reaction_species.
CREATE TABLE species (
  id            SERIAL PRIMARY KEY,
  smiles        TEXT NOT NULL UNIQUE,
  name          TEXT NOT NULL,
  carbons       INT  NOT NULL CHECK (carbons BETWEEN 1 AND 6),
  generation    INT  NOT NULL CHECK (generation >= 0),
  kind          TEXT NOT NULL CHECK (kind IN ('food', 'aldose', 'ketose', 'byproduct')),
  structure_svg TEXT NOT NULL,
  notes         TEXT NOT NULL DEFAULT ''
);

CREATE TABLE reactions (
  id    SERIAL PRIMARY KEY,
  rule  TEXT NOT NULL,
  k_ref DOUBLE PRECISION NOT NULL CHECK (k_ref > 0),  -- rate constant at 60 C, min^-1 or M^-1 min^-1
  ea_kj DOUBLE PRECISION NOT NULL                     -- activation energy, kJ/mol
);

CREATE TABLE reaction_species (
  reaction_id INT  NOT NULL REFERENCES reactions(id) ON DELETE CASCADE,
  species_id  INT  NOT NULL REFERENCES species(id)   ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK (role IN ('reactant', 'product')),
  count       INT  NOT NULL CHECK (count > 0),
  PRIMARY KEY (reaction_id, species_id, role)
);

CREATE TABLE cycles (
  id   SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE cycle_species (
  cycle_id   INT NOT NULL REFERENCES cycles(id)  ON DELETE CASCADE,
  position   INT NOT NULL CHECK (position >= 0),
  species_id INT NOT NULL REFERENCES species(id) ON DELETE CASCADE,
  PRIMARY KEY (cycle_id, position)
);

-- One user has many experiments, one experiment has many runs.
CREATE TABLE experiments (
  id            SERIAL PRIMARY KEY,
  user_id       INT  NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name          TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  is_public     BOOLEAN NOT NULL DEFAULT FALSE,
  t_mean_c      DOUBLE PRECISION NOT NULL CHECK (t_mean_c BETWEEN 30 AND 90),
  amplitude_k   DOUBLE PRECISION NOT NULL CHECK (amplitude_k BETWEEN 0 AND 30),
  period_min    DOUBLE PRECISION NOT NULL CHECK (period_min BETWEEN 5 AND 2000),
  tau_min       DOUBLE PRECISION NOT NULL CHECK (tau_min BETWEEN 10 AND 2000),
  ea_aldol      DOUBLE PRECISION NOT NULL CHECK (ea_aldol BETWEEN 20 AND 120),
  ea_iso        DOUBLE PRECISION NOT NULL CHECK (ea_iso BETWEEN 20 AND 120),
  ea_cannizzaro DOUBLE PRECISION NOT NULL CHECK (ea_cannizzaro BETWEEN 20 AND 120),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, name)
);

CREATE TABLE runs (
  id            SERIAL PRIMARY KEY,
  experiment_id INT  NOT NULL REFERENCES experiments(id) ON DELETE CASCADE,
  status        TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'running', 'done', 'failed')),
  params        JSONB NOT NULL,  -- copy of the parameters: later edits must not change old results
  result        JSONB,
  error         TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at   TIMESTAMPTZ,
  CHECK (status <> 'done' OR result IS NOT NULL)
);
CREATE INDEX runs_by_experiment ON runs (experiment_id, id DESC);
-- at most one unfinished run per experiment; a second one is answered with 409
CREATE UNIQUE INDEX one_active_run ON runs (experiment_id) WHERE status IN ('queued', 'running');
