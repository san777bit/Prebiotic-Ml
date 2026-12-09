# STATE

Updated: 2026-12-10

## Done
- Formose network generator (RDKit SMARTS): HCHO + glycolaldehyde, 6 generations, C<=6 -> 26 species,
  71 generated reactions (75 with completed reverses).
- Autocatalysis detector (cycles + LP): 9 minimal cycles, Breslow cycle found without hints.
- Kinetics (`kinetics.py`): mass-action CSTR, Arrhenius per reaction, time-dependent T(t), analytic Jacobian.
- Invasion analysis (`invasion.py`): invasion rate lambda, Floquet exponent for periodic T,
  fast-cycling (Jensen) and slow-cycling limits, critical residence time tau_c.
- Step A (2026-12-10), honest model:
  - `thermo.py`: k_reverse = k_forward / K(T) for every reversible pair; 4 ketone-releasing retro-aldols
    got an `aldol_ketone` partner. Group-additive free energies (C-C bond, free HCHO, ketone) fitted to
    7 values of Kua & Tripoli 2024 incl. Fig. 10 (erythrose/threose -> 2 GA +2.2/+2.9 kcal/mol):
    g_cc = -2.55, g_hcho = +8.70, g_ket = -3.73 kcal/mol, residuals <= 1.85. Wegscheider holds by
    construction; closed-system run reaches detailed balance (test).
  - `ignition.py`: glycolaldehyde impurity in the feed (spark) + up/down sweeps.
  - Headline metric: tau_c ratio (cycling / constant T at the same mean). GP surrogate (sklearn) with
    straddle active learning.
- `scripts/run_cycling.py`: 277-566 s, seeds fixed. 19 tests pass (legacy model tests in
  test_kinetics.py, consistent model in test_thermo.py).

## Results (consistent model; barriers and entropies still PLACEHOLDERS, qualitative)
- tau_c at constant 60 C: 174 min; fast cycling 60+-15 C: 112 min, ratio 0.64.
  By period (Floquet): 0.64 (P<=60) -> 0.66 (200) -> 0.69 (600) -> 0.72 (2000). Ratio vs amplitude
  (fast limit): 0.94 / 0.80 / 0.64 / 0.50 / 0.38 for 5 / 10 / 15 / 20 / 25 K.
- The exact Kua Fig. 10 value mattered: with the earlier assumed +1 kcal/mol, tau_c was 119 and the
  ratio 0.70. A more endergonic tetrose split (stronger C-C bond) slows the doubling step and makes
  the network more dependent on cycling.
- Ensemble, 200 members (Ea +-25 kJ/mol, log k sigma 0.5, group dG sd 1 kcal/mol, entropies):
  cycling helps in 99.5%, median ratio 0.67 (p5-p95 0.44-0.92).
  Effect is set mainly by the forward aldol barrier (Spearman -0.82); then g_ket (-0.25), g_cc (+0.22),
  Ea iso (-0.18); Cannizzaro barrier works against it (+0.17). Entropies matter little (|rho| <= 0.13).
- GP map (Ea aldol x Ea iso, 20-110 kJ/mol, 52 runs, holdout sign accuracy 15/15): cycling stops
  helping only for Ea aldol < ~25 kJ/mol with Ea iso < ~55 (2% of the square). Mechanism: Jensen
  averaging favours the steps with the highest barriers; when the loop barriers are lower than the
  Cannizzaro sink, cycling helps the sink instead.
- Correction of the earlier claim: the effect does not rest on the retro-aldol barrier being higher;
  it rests on the barriers of the bond-forming loop steps being higher than the sink's.
- Spark test: NO bistability. Up-sweep with impurity 1e-6 or 1e-4 and down-sweep from an ignited state
  coincide; sugar yield switches on at the linear tau_c (constant between 153 and 192 min, cycling
  between 98 and 122). The old "ignition / bistability" result was an exact-zero artifact.
- Selectivity at tau=200: product entropy 2.99 (constant) -> 3.50 bits (cycling), C3-C5 up.
  Caveat: tau=200 is just above tau_c=174 for constant T, so the comparison mixes "barely alive"
  with "well alive"; compare at equal distance from threshold before citing.
- NEGATIVE: constant 100 C (edge of scanned range) gives tau_c 15 min, far below any cycling around
  60 C. The question only makes sense at a fixed mean T (or energy budget).
- Legacy inconsistent model gave tau_c 517 -> 343 (ratio 0.66): the qualitative effect survived
  thermodynamic consistency, the numbers changed.

## Next
B. One-pager (ONEPAGER.md) + meeting with the supervisor: mechanism, GP barrier map, chemist questions.
C. After B, one of: Huck CSTR data (github.com/huckgroup/formose-2021, needs a catalysis/pH model
   first) or a droplet model after Lu et al. 2023.
Small leftovers from A: selectivity at equal distance from threshold; fixed-mean-T framing vs energy
budget; Floquet tau_c resolution ~0.5% (9 bisection steps, P=5 and P=20 give the same bin).
Dropped/deferred: Chemprop on RGD1, waveform BO, wet-dry cycling. Later: arXiv 2511.18883.

## Open questions for a chemist
- Catalysis model (OH-, Ca2+): how to put it into rules and rate laws.
- Realistic Ea ranges per class in water (the effect hinges on the aldol barrier: is it above ~25 kJ/mol
  under formose conditions with OH-/Ca2+?); are branched sugars at our level realistic.
- Association entropy of aldol in water (we use -120 J/(mol K), range -200..-40).
- Is temperature cycling of +-15 C at minute-scale periods geochemically plausible (hydrothermal, day/night)?
