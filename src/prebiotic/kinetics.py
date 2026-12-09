"""Mass-action kinetics of a generated network in a CSTR with time-dependent temperature.

Units: concentration in M, time in minutes, energy in kJ/mol.

Rate constants: k = k_ref * exp(-Ea/R * (1/T - 1/T_ref)) per reaction.
Class-level k_ref and Ea below are PLACEHOLDERS of plausible order of magnitude,
not fitted values. They are meant to be replaced by ML-predicted barriers
(Chemprop on RGD1, see STATE.md) and explored as an ensemble, never trusted as single numbers.
"""
from __future__ import annotations

from dataclasses import dataclass, field
from typing import Callable

import numpy as np
from scipy.integrate import solve_ivp

from .network import Network

R_KJ = 8.314462618e-3  # kJ/(mol K)
T_REF = 333.15  # 60 C, typical formose temperature

# rule class -> (k_ref at T_REF [M^(1-order) min^-1], Ea [kJ/mol])
DEFAULT_CLASS_PARAMS: dict[str, tuple[float, float]] = {
    "aldol": (0.05, 60.0),
    "retro_aldol": (0.01, 80.0),
    "isomerization": (0.05, 70.0),
    "cannizzaro": (0.002, 90.0),
}


@dataclass
class KineticModel:
    net: Network
    k_ref: np.ndarray
    ea: np.ndarray
    species: list[str] = field(init=False)
    index: dict[str, int] = field(init=False)
    N: np.ndarray = field(init=False)  # stoichiometric matrix species x reactions
    reactant_idx: list[np.ndarray] = field(init=False)

    def __post_init__(self) -> None:
        self.species = list(self.net.species)
        self.index = {s: i for i, s in enumerate(self.species)}
        n_s, n_r = len(self.species), len(self.net.reactions)
        self.N = np.zeros((n_s, n_r))
        self.reactant_idx = []
        for j, r in enumerate(self.net.reactions):
            for s in r.reactants:
                self.N[self.index[s], j] -= 1
            for s in r.products:
                self.N[self.index[s], j] += 1
            self.reactant_idx.append(np.array([self.index[s] for s in r.reactants]))
        # pad reactant indices to 2 columns; -1 means "no second reactant"
        self._r1 = np.array([ri[0] for ri in self.reactant_idx])
        self._r2 = np.array([ri[1] if len(ri) > 1 else -1 for ri in self.reactant_idx])

    @classmethod
    def from_classes(
        cls,
        net: Network,
        params: dict[str, tuple[float, float]] | None = None,
        noise_sigma: float = 0.0,
        seed: int | None = None,
    ) -> "KineticModel":
        """Per-reaction constants from class defaults, optional log-normal noise on k_ref."""
        params = params or DEFAULT_CLASS_PARAMS
        k = np.array([params[r.rule][0] for r in net.reactions])
        ea = np.array([params[r.rule][1] for r in net.reactions])
        if noise_sigma > 0:
            rng = np.random.default_rng(seed)
            k = k * rng.lognormal(0.0, noise_sigma, size=k.size)
        return cls(net, k, ea)

    def k_at(self, T: float) -> np.ndarray:
        return self.k_ref * np.exp(-self.ea / R_KJ * (1.0 / T - 1.0 / T_REF))

    def rates(self, c: np.ndarray, T: float) -> np.ndarray:
        c = np.maximum(c, 0.0)
        second = np.where(self._r2 >= 0, c[np.maximum(self._r2, 0)], 1.0)
        return self.k_at(T) * c[self._r1] * second

    def jacobian(self, c: np.ndarray, T: float) -> np.ndarray:
        """d(N r)/dc for mass-action rates (analytic)."""
        c = np.maximum(c, 0.0)
        k = self.k_at(T)
        n_r = len(self.net.reactions)
        dr = np.zeros((n_r, len(self.species)))
        rows = np.arange(n_r)
        bi = self._r2 >= 0
        # d r_j / d c_a = k_j * c_b (bimolecular) or k_j (unimolecular)
        np.add.at(dr, (rows, self._r1), np.where(bi, k * c[np.maximum(self._r2, 0)], k))
        np.add.at(dr, (rows[bi], self._r2[bi]), k[bi] * c[self._r1[bi]])
        return self.N @ dr

    def simulate(
        self,
        t_end: float,
        tau: float,
        feed: Callable[[float], dict[str, float]],
        temperature: Callable[[float], float],
        c0: dict[str, float] | None = None,
        n_points: int = 600,
        max_step: float = 1.0,
    ) -> "Trajectory":
        """CSTR: dc/dt = N r(c, T(t)) + (c_in(t) - c) / tau."""
        n_s = len(self.species)
        y0 = np.zeros(n_s)
        for s, v in (c0 or {}).items():
            y0[self.index[s]] = v

        def c_in(t: float) -> np.ndarray:
            v = np.zeros(n_s)
            for s, x in feed(t).items():
                v[self.index[s]] = x
            return v

        def rhs(t, y):
            return self.N @ self.rates(y, temperature(t)) + (c_in(t) - y) / tau

        t_eval = np.linspace(0.0, t_end, n_points)
        sol = solve_ivp(rhs, (0.0, t_end), y0, method="LSODA", t_eval=t_eval,
                        rtol=1e-6, atol=1e-10, max_step=max_step)
        if not sol.success:
            raise RuntimeError(sol.message)
        T = np.array([temperature(t) for t in sol.t])
        flux = np.array([self.rates(sol.y[:, i], T[i]) for i in range(sol.t.size)]).T
        return Trajectory(self, sol.t, np.maximum(sol.y, 0.0), T, flux)


@dataclass
class Trajectory:
    model: KineticModel
    t: np.ndarray
    c: np.ndarray  # species x time
    T: np.ndarray
    flux: np.ndarray  # reactions x time

    def conc(self, smiles: str) -> np.ndarray:
        return self.c[self.model.index[smiles]]


def square_wave(mean: float, amplitude: float, period: float) -> Callable[[float], float]:
    """Hot/cold half-periods; amplitude 0 or period <= 0 gives a constant."""
    if amplitude == 0 or period <= 0:
        return lambda t: mean
    return lambda t: mean + (amplitude if (t % period) < period / 2 else -amplitude)


def sine_wave(mean: float, amplitude: float, period: float) -> Callable[[float], float]:
    if amplitude == 0 or period <= 0:
        return lambda t: mean
    return lambda t: mean + amplitude * np.sin(2 * np.pi * t / period)
