"""Nonlinear check of the linear invasion threshold: a 'spark' instead of an exact zero.

The linear analysis (invasion.py) linearizes around a sugar-free reactor. Exact zero sugar is
an invariant set of the model, so an unseeded run never ignites even when the dead state is
unstable. Here the feed carries a trace of glycolaldehyde (impurity eps, M per M of HCHO), and
we measure the time-averaged sugar yield after a long run:
- up-sweep: cold start (empty reactor), feed with impurity eps;
- down-sweep: start from an ignited state, feed without impurity (eps = 0),
  to detect hysteresis (an alive branch below the linear threshold tau_c).
"""
from __future__ import annotations

from typing import Callable

import numpy as np
from rdkit import Chem

from .kinetics import KineticModel


def carbon_numbers(model: KineticModel) -> np.ndarray:
    return np.array([sum(a.GetSymbol() == "C" for a in Chem.MolFromSmiles(s).GetAtoms())
                     for s in model.species], float)


def sugar_yield(model: KineticModel, tau: float, food: str, spark: str, eps: float,
                temperature: Callable[[float], float], t_end: float, max_step: float,
                c0: dict[str, float] | None = None, hcho_in: float = 1.0) -> float:
    """Fraction of fed carbon found in C>=2 species, averaged over the last 20% of the run."""
    feed = {food: hcho_in, spark: eps * hcho_in} if eps > 0 else {food: hcho_in}
    tr = model.simulate(t_end, tau, lambda t: feed, temperature, c0=c0,
                        n_points=1000, max_step=max_step)
    nc = carbon_numbers(model)
    sugar = (nc >= 2) & np.array([s not in model.net.food for s in model.species])
    w = slice(int(0.8 * tr.t.size), None)
    return float(np.mean(nc[sugar] @ tr.c[sugar][:, w]) / hcho_in)


def ignited_state(model: KineticModel, tau: float, food: str, spark: str,
                  temperature: Callable[[float], float], t_end: float = 20000.0,
                  max_step: float = 5.0) -> dict[str, float]:
    """Final state of a run seeded with a strong spark pulse (for down-sweeps)."""
    feed = lambda t: {food: 1.0, spark: 0.02} if t < 200 else {food: 1.0}  # noqa: E731
    tr = model.simulate(t_end, tau, feed, temperature, n_points=50, max_step=max_step)
    return {s: float(tr.c[i, -1]) for s, i in model.index.items()}
