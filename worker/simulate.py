"""Simulation worker for the web app: JSON parameters on stdin -> JSON result on stdout.

The Node server starts this file as a child process for every run. It only reuses the research
code in src/prebiotic, so the web app and the scripts always give the same numbers.

Question answered by one run: does switching the temperature between T_mean - A and T_mean + A
help the sugar network survive dilution, compared with a constant T_mean?
"""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

# the matrices are small (26 x 26): one BLAS thread is faster than many, set before numpy loads
for _var in ("OPENBLAS_NUM_THREADS", "OMP_NUM_THREADS", "MKL_NUM_THREADS"):
    os.environ.setdefault(_var, "1")

import numpy as np  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from prebiotic.invasion import averaged_model, critical_tau, invasion_rate  # noqa: E402
from prebiotic.kinetics import KineticModel, square_wave  # noqa: E402
from prebiotic.metrics import product_entropy  # noqa: E402
from prebiotic.network import canon, generate, n_carbons  # noqa: E402
from prebiotic.thermo import KineticParams, consistent_model  # noqa: E402
from rdkit import Chem  # noqa: E402

KELVIN = 273.15
HCHO, GLYCOLALDEHYDE = canon("C=O"), canon("OCC=O")
FEED = {HCHO: 1.0}  # mol/L of formaldehyde in the inflow
SPARK = 1e-4  # mol/L of glycolaldehyde at t = 0
TAU_LIMITS = (1.0, 1e6)  # min, search window for tau_c
FLOQUET_MIN_PERIOD = 60.0  # min; below this the fast-cycling limit is accurate to ~1%
POINTS = 160  # points per stored time series
OVERSAMPLE = 8  # solver output points per stored point


def build_model(p: dict) -> KineticModel:
    net = generate(["OCC=O"], ["C=O"], max_generations=6, max_carbons=6)
    return consistent_model(net, KineticParams(
        ea_aldol=p["ea_aldol"], ea_iso=p["ea_iso"], ea_cannizzaro=p["ea_cannizzaro"]))


def tau_c(model: KineticModel, T: float) -> float:
    """Critical residence time at constant temperature T [K]; inf if the network never survives."""
    return critical_tau(model, FEED, lambda t: T, lo=TAU_LIMITS[0], hi=TAU_LIMITS[1], iters=16)


def equivalent_heating(model: KineticModel, T0: float, target: float, max_dT: float) -> float | None:
    """Constant extra heating [K] that gives the same tau_c as cycling (bisection)."""
    if not np.isfinite(target):
        return None
    lo, hi = -max_dT, max_dT
    if not tau_c(model, T0 + lo) >= target >= tau_c(model, T0 + hi):
        return None
    for _ in range(10):
        mid = 0.5 * (lo + hi)
        if tau_c(model, T0 + mid) > target:
            lo = mid
        else:
            hi = mid
    return 0.5 * (lo + hi)


def num(x: float | None, digits: int = 5) -> float | None:
    """JSON has no inf/nan: send null. Rounding keeps the stored result small."""
    if x is None or not np.isfinite(x):
        return None
    return float(f"{float(x):.{digits}g}")


def time_course(model: KineticModel, p: dict, temperature, max_step: float,
                period: float = 0.0) -> dict:
    """Concentrations over 20 residence times (at least 4 periods) after a small sugar spark."""
    tau = p["tau_min"]
    t_end = max(20 * tau, 4 * period)
    dense = POINTS * OVERSAMPLE
    traj = model.simulate(t_end, tau, lambda t: FEED, temperature,
                          c0={**FEED, GLYCOLALDEHYDE: SPARK}, n_points=dense, max_step=max_step)
    c = traj.c
    window = int(round(period / (t_end / (dense - 1))))
    if 1 < window < dense / 20:
        # many periods on one chart: show the mean over one period instead of aliased ripples
        sums = np.cumsum(np.pad(c, ((0, 0), (window, 0)), mode="edge"), axis=1)
        c = (sums[:, window:] - sums[:, :-window]) / window
    shown = c[:, ::OVERSAMPLE]
    carbons = np.array([n_carbons(Chem.MolFromSmiles(s)) for s in model.species])
    return {
        "t": [num(v) for v in traj.t[::OVERSAMPLE]],
        # carbon stored in molecules of each chain length, mol C / L
        "carbon_by_length": {
            f"C{n}": [num(v, 4) for v in (shown[carbons == n] * n).sum(axis=0)]
            for n in range(1, 7)},
        # average over the last quarter of the run
        "final_concentration": {
            s: num(v, 4) for s, v in zip(model.species, traj.c[:, -dense // 4:].mean(axis=1))},
        "entropy_bits": num(product_entropy(traj)),
    }


def run(p: dict) -> dict:
    T0, amp, period = p["t_mean_c"] + KELVIN, p["amplitude_k"], p["period_min"]
    model = build_model(p)
    wave = square_wave(T0, amp, period)
    fast = averaged_model(model, square_wave(T0, amp, 1.0), 1.0) if amp else model

    # 1. thresholds
    tc_const, tc_fast = tau_c(model, T0), tau_c(fast, T0)
    use_floquet = amp > 0 and period >= FLOQUET_MIN_PERIOD and np.isfinite(tc_const + tc_fast)
    tc_cycle = critical_tau(model, FEED, wave, period, lo=0.5 * min(tc_fast, tc_const),
                            hi=3 * max(tc_fast, tc_const), iters=9) if use_floquet else tc_fast

    # 2. curves for the charts
    taus = np.geomspace(p["tau_min"] / 8, p["tau_min"] * 8, 25)
    temps = np.arange(30, 101, 5)
    amps = np.arange(0, 31, 5)

    # 3. does the chosen reactor sustain the sugars?
    rate_const = invasion_rate(model, p["tau_min"], FEED, lambda t: T0)
    rate_cycle = (invasion_rate(model, p["tau_min"], FEED, wave, period) if use_floquet
                  else invasion_rate(fast, p["tau_min"], FEED, lambda t: T0))
    # when many periods fit into one residence time the averaged model is equivalent and much faster
    resolve_period = amp > 0 and period >= 20 and period >= p["tau_min"] / 10
    cycling = (time_course(model, p, wave, period / 8, period) if resolve_period
               else time_course(fast, p, lambda t: T0, p["tau_min"] / 20))

    return {
        "tau_c_constant": num(tc_const),
        "tau_c_cycling": num(tc_cycle),
        "ratio": num(tc_cycle / tc_const if np.isfinite(tc_const) else None),
        "equivalent_heating_k": num(equivalent_heating(model, T0, tc_cycle, max(amp, 1.0)), 3),
        "method": "floquet" if use_floquet else "fast_limit",
        "growth_rate_constant": num(rate_const),
        "growth_rate_cycling": num(rate_cycle),
        "sustained_constant": bool(rate_const > 0),
        "sustained_cycling": bool(rate_cycle > 0),
        "growth_vs_tau": [
            {"tau": num(t), "constant": num(invasion_rate(model, t, FEED, lambda _: T0)),
             "fast_cycling": num(invasion_rate(fast, t, FEED, lambda _: T0))} for t in taus],
        "tau_c_vs_temperature": [
            {"t_c": int(t), "tau_c": num(tau_c(model, t + KELVIN))} for t in temps],
        "ratio_vs_amplitude": [
            {"amplitude": int(a), "ratio": num(
                tau_c(averaged_model(model, square_wave(T0, a, 1.0), 1.0), T0) / tc_const
                if np.isfinite(tc_const) else None)} for a in amps],
        "constant": time_course(model, p, lambda t: T0, p["tau_min"] / 20),
        "cycling": cycling,
    }


if __name__ == "__main__":
    json.dump(run(json.load(sys.stdin)), sys.stdout, allow_nan=False)
