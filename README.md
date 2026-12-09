# prebiotic-ml

In silico prebiotic chemistry: rule-based reaction networks + autocatalysis detection + ML kinetics.
Research question: which environmental conditions (temperature / wet-dry cycling, flow, compartments)
select and sustain autocatalytic cores in prebiotic networks (formose first).

## Setup (PowerShell)

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python -m pip install rdkit networkx numpy scipy matplotlib scikit-learn pytest
```

## Run

```powershell
.\.venv\Scripts\python scripts\run_formose.py
.\.venv\Scripts\python scripts\run_cycling.py
.\.venv\Scripts\python -m pytest -q
```

Outputs go to `results/`: network figure + GraphML (Cytoscape / Gephi), tau_c plots, spark
(ignition) test, product distribution, ensemble and GP boundary maps, `summary.json`
(`run_cycling.py` takes ~10 min, `--quick` ~3 min). Current findings: see `STATE.md`.

Headline metric: critical residence time tau_c, the smallest residence time at which a trace of
sugars grows in a sugar-free CSTR (invasion rate lambda = dominant eigenvalue, or Floquet exponent
under periodic temperature, crosses zero). Reported as the ratio tau_c(cycling) / tau_c(constant
T at the same mean): < 1 means cycling helps the network beat dilution.

Kinetics are thermodynamically consistent: k_reverse = k_forward / K(T), with group-additive
free energies fitted to Kua & Tripoli 2024 (`thermo.py`). Forward barriers and entropies are
placeholders, explored as an ensemble.

## Layout

- `src/prebiotic/rules.py`: reaction rules as RDKit reaction SMARTS (aldol, retro-aldol, aldose-ketose isomerization, Cannizzaro)
- `src/prebiotic/network.py`: breadth-first network generation by generations
- `src/prebiotic/autocat.py`: autocatalytic cycle detection (cycle enumeration + LP feasibility)
- `src/prebiotic/kinetics.py`: mass-action CSTR with Arrhenius rates and T(t)
- `src/prebiotic/thermo.py`: thermodynamically consistent rate constants (K(T) from group free energies), ensemble sampling
- `src/prebiotic/ignition.py`: nonlinear spark test (glycolaldehyde impurity in feed, up/down sweeps)
- `src/prebiotic/invasion.py`: invasion rate, Floquet exponent, fast/slow cycling limits, critical tau
- `src/prebiotic/metrics.py`: product distribution, entropy, cycle flux
- `tests/`: sanity checks; key one: the Breslow cycle is found without hints
- `RESOURCES.md`: reading and video list (chemistry, origin of life, stack)
- `STATE.md`: current status and next steps

## Known simplifications

Open-chain forms only, no stereochemistry, no enol species, aldehydes only as aldol electrophiles,
cycle-based autocatalysis check (not full enumeration of Blokhuis cores), rate constants are class-level placeholders.
