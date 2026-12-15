# STATE

Updated: 2026-12-15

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
- `scripts/run_cycling.py`: ~290 s, seeds fixed. 19 tests pass (legacy model tests in
  test_kinetics.py, consistent model in test_thermo.py).

- Web app "Prebiotic Lab" (2026-12-15, branch `web-app`): React client, Express API, PostgreSQL, Python workers as child
  processes. Sections: atlas (8 routes, 45 molecules, papers), network builder (17 rules in `src/prebiotic/builder.py`:
  sugars, amino acids, adenine, pyrimidines), formose reactor (the kinetic model), research page. 3D with three.js,
  light/dark, EN/RU. 23 API tests, 28 Python tests. Live on Render + Neon (free plans): https://prebiotic-lab.onrender.com, deployed from `main`.
  - Reactor: one run takes 5-20 s. Besides tau_c it reports the equivalent constant heating: 5.16 K for fast +-15 C swings
    at 60 C, 4.9 K at P=60, so cycling acts like mild heating (the effect is not specific to autocatalysis).
  - Builder: possibility only, no rates or yields. Atlas texts give no numbers; the abstracts were not checked, and the
    Robertson & Miller DOI (10.1038/377257a0) may be a correction notice: check before citing.

## Results (consistent model, literature Ea for aldol and isomerization; qualitative)
Parameter status: from literature: 7 free energies (Kua 2024), Ea aldol 64 kJ/mol (Delidovich 2009,
pH 10.4, apparent), k_iso 0.0113 1/min at 60 C and Ea iso 35.4 (Breslow 2015, Ca(OH)2 pH 10).
Still placeholders: k_aldol, Cannizzaro k and Ea, ketone-electrophile factor, both entropies.
- tau_c at constant 60 C: 257 min; fast cycling 60+-15 C: 193 min, ratio 0.75.
  By period (Floquet): 0.75 (P<=20) -> 0.76 (60) -> 0.78 (200) -> 0.81 (600) -> 0.83 (2000). Ratio vs
  amplitude (fast limit): 0.96 / 0.87 / 0.75 / 0.64 / 0.54 for 5 / 10 / 15 / 20 / 25 K.
- History of the ratio: 0.66 (inconsistent model) -> 0.70 (consistent, assumed tetrose dG) -> 0.64
  (Kua Fig. 10) -> 0.75 (literature Ea). The low measured Ea of isomerization (35 instead of 70)
  weakens the effect: Jensen favours high-barrier steps, and this step is now low-barrier.
- Ensemble, 200 members around the literature point (Ea +-25 kJ/mol, log k sigma 0.5, group dG sd
  1 kcal/mol, entropies): cycling helps in 98%, median ratio 0.76 (p5-p95 0.52-0.96). Drivers
  (Spearman): Ea aldol -0.71, Ea iso -0.32, g_cc +0.30, g_ket -0.27; Cannizzaro +0.15.
- GP map (Ea aldol x Ea iso, 20-110 kJ/mol, 52 runs, holdout sign 15/15): cycling stops helping only
  for Ea aldol < ~32 with Ea iso < ~43 kJ/mol (2% of the square). The literature point (64, 35.4)
  is ~30 kJ/mol away from that boundary along Ea aldol; the pH 7.3 values (109 / 90) are deeper inside.
- Mechanism: Jensen averaging favours the highest-barrier steps; cycling helps when the loop barriers
  exceed the sink's (Cannizzaro, still a placeholder: the key remaining unknown).
- Spark test: no bistability away from the threshold. Up-sweep (impurity 1e-6, 1e-4) and down-sweep
  coincide except in the bin just below tau_c (constant 240, cycling 192 min), where the down-sweep
  has not finished decaying in 20000 min (critical slowing down near lambda = 0); not resolved.
- Selectivity at tau = 2 tau_c (515 min): cycling raises C3-C5 and lowers C6, product entropy
  3.44 -> 3.32 bits. The entropy sign changed between model versions: not a robust result.
- NEGATIVE: constant 100 C gives tau_c 44 min, far below any cycling around 60 C. The question only
  makes sense at a fixed mean T (or energy budget).

## Next
B. One-pager (ONEPAGER.md) + meeting with the supervisor: mechanism, GP barrier map, chemist questions.
C. After B, one of: Huck CSTR data (github.com/huckgroup/formose-2021, needs a catalysis/pH model
   first) or a droplet model after Lu et al. 2023.
Small leftovers from A: Cannizzaro kinetics (Martin 1954, Aust. J. Chem., third/fourth order in
HCHO/OH-; not read) is now the most important placeholder; absolute aldol rate (Delidovich 2009
original); fixed-mean-T framing vs energy budget; Floquet tau_c resolution ~0.5%.
Dropped/deferred: Chemprop on RGD1, waveform BO, wet-dry cycling. Later: arXiv 2511.18883.

## Open questions for a chemist
- Catalysis model (OH-, Ca2+): how to put it into rules and rate laws.
- Apparent Ea of Cannizzaro under formose conditions (Ca(OH)2, pH 10-12): the effect needs the loop
  barriers (aldol 64, iso 35) to exceed it on balance. Are branched sugars at our level realistic?
- Are apparent Ea measured with MgO (Delidovich) and Ca(OH)2 (Breslow) comparable in one model?
- Association entropy of aldol in water (we use -120 J/(mol K), range -200..-40).
- Is temperature cycling of +-15 C at minute-scale periods geochemically plausible (hydrothermal, day/night)?
