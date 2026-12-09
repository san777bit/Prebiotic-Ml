# prebiotic-ml

In silico prebiotic chemistry: rule-based reaction networks + autocatalysis detection + ML kinetics.
Research question: which environmental conditions (temperature / wet-dry cycling, flow, compartments)
select and sustain autocatalytic cores in prebiotic networks (formose first).

## Setup (PowerShell)

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python -m pip install rdkit networkx numpy scipy matplotlib pytest
```

## Run

```powershell
.\.venv\Scripts\python scripts\run_formose.py
.\.venv\Scripts\python scripts\run_cycling.py
.\.venv\Scripts\python -m pytest -q
```

Outputs go to `results/`: network figure + GraphML (Cytoscape / Gephi), invasion-rate plots,
ignition (bistability), product distribution, `summary.json`. Current findings: see `STATE.md`.

Main metric: invasion rate lambda, the growth rate of a trace of sugars in a sugar-free CSTR
(dominant eigenvalue, or Floquet exponent under periodic temperature). lambda > 0 means the
autocatalytic network beats dilution.

## Layout

- `src/prebiotic/rules.py`: reaction rules as RDKit reaction SMARTS (aldol, retro-aldol, aldose-ketose isomerization, Cannizzaro)
- `src/prebiotic/network.py`: breadth-first network generation by generations
- `src/prebiotic/autocat.py`: autocatalytic cycle detection (cycle enumeration + LP feasibility)
- `src/prebiotic/kinetics.py`: mass-action CSTR with Arrhenius rates and T(t)
- `src/prebiotic/invasion.py`: invasion rate, Floquet exponent, fast/slow cycling limits, critical tau
- `src/prebiotic/metrics.py`: product distribution, entropy, cycle flux
- `tests/`: sanity checks; key one: the Breslow cycle is found without hints
- `RESOURCES.md`: reading and video list (chemistry, origin of life, stack)
- `STATE.md`: current status and next steps

## Known simplifications

Open-chain forms only, no stereochemistry, no enol species, aldehydes only as aldol electrophiles,
cycle-based autocatalysis check (not full enumeration of Blokhuis cores), rate constants are class-level placeholders.
