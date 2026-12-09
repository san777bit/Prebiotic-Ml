"""Invasion growth rate of the autocatalytic network into a sugar-free CSTR.

The 'dead' state has only food (and inert Cannizzaro products). A trace of
sugars either grows (the network ignites and self-sustains) or washes out.
The rate is the dominant eigenvalue of the linearized dynamics:
- constant temperature: max Re eig(J - I/tau) on non-food species;
- periodic temperature with period P: Floquet exponent log(rho(Phi(P))) / P,
  Phi is the monodromy matrix of the linearized periodic system.
lambda > 0: autocatalysis wins against dilution; lambda < 0: washout.
"""
from __future__ import annotations

from typing import Callable

import numpy as np
from scipy.integrate import solve_ivp

from .kinetics import KineticModel


def _dead_state_rhs(model: KineticModel, tau: float, feed: dict[str, float],
                    temperature: Callable[[float], float]):
    n = len(model.species)
    c_in = np.zeros(n)
    for s, v in feed.items():
        c_in[model.index[s]] = v

    def rhs(t, y):
        return model.N @ model.rates(y, temperature(t)) + (c_in - y) / tau

    return rhs, c_in


def invasion_rate(
    model: KineticModel,
    tau: float,
    feed: dict[str, float],
    temperature: Callable[[float], float],
    period: float = 0.0,
    burn_in_periods: int = 30,
) -> float:
    n = len(model.species)
    alive = np.array([s not in model.net.food for s in model.species])
    rhs, c_in = _dead_state_rhs(model, tau, feed, temperature)
    I = np.eye(n)

    if period <= 0:
        # steady dead state: only food species are nonzero
        sol = solve_ivp(rhs, (0, 50 * tau), c_in.copy(), method="LSODA", rtol=1e-9, atol=1e-12)
        c = sol.y[:, -1]
        A = model.jacobian(c, temperature(0.0)) - I / tau
        A = A[np.ix_(alive, alive)]
        return float(np.max(np.linalg.eigvals(A).real))

    # periodic dead state: converge the food dynamics, then integrate the variational system
    # 1) relax to the constant-mean dead state, 2) a few periods to lock onto the cycle.
    # The dead state only involves food dynamics, which relax on the timescale ~tau.
    sol = solve_ivp(rhs, (0, 20 * tau), c_in.copy(), method="LSODA", rtol=1e-9, atol=1e-12)
    c_start = sol.y[:, -1]
    n_lock = max(burn_in_periods, int(np.ceil(5 * tau / period)))
    n_lock = min(n_lock, max(3, int(np.ceil(50 * tau / period))))
    t0 = n_lock * period
    sol = solve_ivp(rhs, (0, t0), c_start, method="LSODA", rtol=1e-9, atol=1e-12,
                    max_step=period / 8)
    c_start = sol.y[:, -1]
    m = int(alive.sum())

    def var_rhs(t, y):
        c = y[:n]
        phi = y[n:].reshape(m, m)
        A = (model.jacobian(c, temperature(t)) - I / tau)[np.ix_(alive, alive)]
        return np.concatenate([rhs(t, c), (A @ phi).ravel()])

    y0 = np.concatenate([c_start, np.eye(m).ravel()])
    sol = solve_ivp(var_rhs, (t0, t0 + period), y0, method="LSODA", rtol=1e-8, atol=1e-12,
                    max_step=period / 40)
    phi = sol.y[n:, -1].reshape(m, m)
    rho = np.max(np.abs(np.linalg.eigvals(phi)))
    return float(np.log(max(rho, 1e-300)) / period)


def averaged_model(model: KineticModel, temperature: Callable[[float], float],
                   period: float, n: int = 400) -> KineticModel:
    """Fast-cycling limit: constant rate constants k_eff = <k(T(t))> over one period.

    By Jensen's inequality k_eff > k(<T>) for Arrhenius kinetics, and the gain grows with Ea,
    so fast cycling reweights the network toward high-barrier reactions.
    """
    ts = (np.arange(n) + 0.5) / n * period
    k_eff = np.mean([model.k_at(temperature(t)) for t in ts], axis=0)
    return KineticModel(model.net, k_eff, np.zeros_like(k_eff))


def quasi_static_rate(model: KineticModel, tau: float, feed: dict[str, float],
                      temperature: Callable[[float], float], period: float, n: int = 64) -> float:
    """Slow-cycling limit: time average of the instantaneous constant-T invasion rate."""
    ts = (np.arange(n) + 0.5) / n * period
    return float(np.mean([invasion_rate(model, tau, feed, (lambda t, T=temperature(s): T))
                          for s in ts]))


def critical_tau(
    model: KineticModel,
    feed: dict[str, float],
    temperature: Callable[[float], float],
    period: float = 0.0,
    lo: float = 10.0,
    hi: float = 3000.0,
    iters: int = 12,
) -> float:
    """Smallest residence time at which the network invades (lambda = 0), bisection in log tau."""
    f = lambda tau: invasion_rate(model, tau, feed, temperature, period)  # noqa: E731
    if f(hi) <= 0:
        return float("inf")
    if f(lo) > 0:
        return lo
    a, b = np.log(lo), np.log(hi)
    for _ in range(iters):
        mid = 0.5 * (a + b)
        if f(np.exp(mid)) > 0:
            b = mid
        else:
            a = mid
    return float(np.exp(b))
