# STATE

Updated: 2026-12-10

## Done
- Project skeleton, venv (Python 3.11, RDKit 2026.09.3, NetworkX 3.6.1, SciPy 1.17.1).
- Formose network generator: from HCHO + glycolaldehyde, 6 generations, C<=6 -> 26 species, 71 reactions.
- Autocatalysis detector: 9 minimal autocatalytic cycles; the Breslow cycle
  (glycolaldehyde -> glyceraldehyde -> DHA -> erythrulose -> aldotetrose -> 2 glycolaldehyde)
  is found without hints. Without retro-aldol no autocatalysis (control test).
- 3 tests pass. Figure: results/formose_network.png.
- RESOURCES.md with reading/video list.

## Next (MVP plan, 2 weeks)
1. Kinetics: mass-action ODE in CSTR (scipy solve_ivp, BDF), rate constants by rule class + Arrhenius.
2. Barrier model: Chemprop (CGR) on an RGD1 subset, ensemble of 5 for uncertainty; predict Ea for our reactions.
   Caveat: RGD1 is gas phase, uncatalyzed; formose is aqueous and base/Ca2+ catalyzed.
3. Periodic forcing (T(t), water activity) vs steady state; metrics: flux through Breslow core,
   core persistence after GA feed stops, product entropy, pentose yield.
4. Bayesian optimization (BoTorch) over cycling period/amplitude/flow.
5. Compare with Huck group formose CSTR data (github.com/huckgroup/formose-2021).

## Open questions for a chemist
- Which catalysis model to use (OH-, Ca2+) and how to represent it in rules.
- Are branched sugars at the level we generate realistic.
