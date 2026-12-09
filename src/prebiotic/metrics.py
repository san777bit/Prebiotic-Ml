"""Metrics of a CSTR trajectory: autocatalytic flux, persistence, selectivity."""
from __future__ import annotations

import numpy as np
from rdkit import Chem

from .autocat import AutocatalyticCycle
from .kinetics import Trajectory


def _carbons(smiles: str) -> int:
    return sum(1 for a in Chem.MolFromSmiles(smiles).GetAtoms() if a.GetSymbol() == "C")


def window(traj: Trajectory, frac: float = 0.25) -> slice:
    """Last `frac` of the trajectory (quasi steady / periodic regime)."""
    return slice(int(len(traj.t) * (1 - frac)), None)


def cycle_flux(traj: Trajectory, cycle: AutocatalyticCycle, frac: float = 0.25) -> float:
    """Bottleneck flux of the cycle: time-averaged min over its reactions [M/min]."""
    net = traj.model.net
    ids = [net.reactions.index(r) for r, v in zip(cycle.reactions, cycle.flux) if v > 1e-9]
    w = window(traj, frac)
    return float(np.mean(np.min(traj.flux[ids][:, w], axis=0)))


def carbon_distribution(traj: Trajectory, frac: float = 0.25) -> dict[int, float]:
    """Time-averaged carbon mass (M of C atoms) by chain length, food excluded."""
    w = window(traj, frac)
    out: dict[int, float] = {}
    food = traj.model.net.food
    for s, i in traj.model.index.items():
        if s in food:
            continue
        n = _carbons(s)
        out[n] = out.get(n, 0.0) + n * float(np.mean(traj.c[i, w]))
    return dict(sorted(out.items()))


def product_entropy(traj: Trajectory, frac: float = 0.25) -> float:
    """Shannon entropy (bits) of carbon-weighted product distribution over species."""
    w = window(traj, frac)
    food = traj.model.net.food
    vals = np.array([
        _carbons(s) * np.mean(traj.c[i, w])
        for s, i in traj.model.index.items() if s not in food
    ])
    p = vals[vals > 0] / vals.sum() if vals.sum() > 0 else np.array([1.0])
    return float(-(p * np.log2(p)).sum())


def sugar_carbon(traj: Trajectory, frac: float = 0.25) -> float:
    """Total carbon in C>=2 products (M of C), a proxy for formose 'yield'."""
    return float(sum(v for n, v in carbon_distribution(traj, frac).items() if n >= 2))


def fraction_c(traj: Trajectory, n: int, frac: float = 0.25) -> float:
    d = carbon_distribution(traj, frac)
    tot = sum(v for k, v in d.items() if k >= 2)
    return d.get(n, 0.0) / tot if tot > 0 else 0.0
