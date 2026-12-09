# STATE

Updated: 2026-12-10

## Done
- Formose network generator (RDKit SMARTS): HCHO + glycolaldehyde, 6 generations, C<=6 -> 26 species, 71 reactions.
- Autocatalysis detector (cycles + LP): 9 minimal cycles, Breslow cycle found without hints.
- Kinetics (`kinetics.py`): mass-action CSTR, Arrhenius per reaction, time-dependent T(t), analytic Jacobian.
- Invasion analysis (`invasion.py`): growth rate lambda of a sugar trace in a sugar-free reactor;
  Floquet exponent for periodic T; fast-cycling limit (Jensen-averaged k) and slow-cycling limit;
  critical residence time tau_c.
- Experiment `scripts/run_cycling.py` -> results/*.png, results/summary.json (90 s on laptop).
- 9 tests pass (Breslow, carbon conservation, Jacobian vs finite differences, bistability,
  fast limit == Floquet).

## Results (PLACEHOLDER rate constants, qualitative only)
- Bistability / ignition: at tau=1000 min the network self-sustains only after a GA seed pulse.
- lambda(T) is non-monotonic: optimum ~90 C; above it Cannizzaro drains formaldehyde.
- Square-wave cycling 60+-15 C at tau=500 min turns washout (lambda=-5.8e-5) into invasion
  (lambda=6.7e-4 for periods <= 60 min); slow cycling (2000 min) gives only 3.9e-4.
- Fast-cycling limit equals Floquet result to 4 digits: mechanism is Jensen averaging of Arrhenius rates,
  which reweights the network toward high-Ea steps (retro-aldol = the doubling step of Breslow).
- Fast cycling lowers tau_c: 517 -> 343 min; ensemble of 30 log-normal k perturbations (sigma=0.5):
  fast > steady and fast > slow in 30/30, median tau_c ratio 0.66.
- Cycling (P=60) shifts products toward C2-C3 and raises product entropy 3.38 -> 3.57 bits.
- Caveat: cycling around 60 C does NOT beat the best constant temperature (90 C). The non-trivial
  question is a constrained one (fixed mean T or energy budget), a target for Bayesian optimization.

## Next (plan agreed 2026-12-10, details and sources in DISCUSSION.md)
A. Honest model (~1 week):
   1. Thermodynamic consistency: k_retro = k_aldol / K(T) for each aldol/retro-aldol pair
      (Ea difference = reaction enthalpy); values from Kua et al. free-energy maps of the core cycle.
   2. Ensemble over enthalpies and barriers (not only k_ref), GP surrogate + active learning
      to find the boundary where cycling stops helping.
   3. Initiation: trace glycolaldehyde impurity in the feed instead of exact zero.
   4. tau_c ratio (cycling / constant T) as the headline metric; regenerate figures and summary.json.
B. One-pager + meeting with the supervisor: mechanism, barrier map, chemist questions below.
C. After B, one of: compare with Huck CSTR data (github.com/huckgroup/formose-2021, needs a simple
   catalysis/pH model first) or a droplet model after Lu et al. 2023 (does cycling change which
   droplets win).
Dropped/deferred: Chemprop on RGD1 (gas phase, <=10 heavy atoms, niche taken by ReactionAtlas),
waveform BO, wet-dry cycling. Later: core enumeration via arXiv 2511.18883.

## Open questions for a chemist
- Catalysis model (OH-, Ca2+): how to put it into rules and rate laws.
- Realistic Ea ranges per class in water; are branched sugars at our level realistic.
- Is temperature cycling of +-15 C at minute-scale periods geochemically plausible (hydrothermal, day/night)?
