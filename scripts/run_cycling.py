"""Experiment: does temperature cycling lower the critical residence time of formose autocatalysis?

Model: thermodynamically consistent kinetics (prebiotic.thermo): k_reverse = k_forward / K(T),
group free energies fitted to Kua & Tripoli 2024; Ea aldol and isomerization kinetics from experiment; Cannizzaro, k_aldol, entropies placeholders.
Headline metric: tau_c(cycling) / tau_c(constant T at the same mean), < 1 means cycling helps.

Outputs (results/):
  tau_c_vs_T.png       critical residence time vs constant T; tau_c vs cycling period (Floquet)
  ignition.png         nonlinear check with a glycolaldehyde spark: sugar yield vs tau
  chain_length.png     carbon by chain length: steady vs cycling
  ensemble.png         tau_c ratio over the parameter ensemble + sensitivities
  gp_boundary.png      GP surrogate (active learning) of the ratio over two barriers
  summary.json

Usage: python scripts/run_cycling.py [--quick] [--ensemble 200] [--gp-iters 40]
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from dataclasses import asdict, replace
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from scipy.stats import spearmanr  # noqa: E402
from sklearn.gaussian_process import GaussianProcessRegressor  # noqa: E402
from sklearn.gaussian_process.kernels import ConstantKernel, Matern, WhiteKernel  # noqa: E402

from prebiotic.ignition import ignited_state, sugar_yield  # noqa: E402
from prebiotic.invasion import averaged_model, critical_tau, invasion_rate  # noqa: E402
from prebiotic.kinetics import KineticModel, square_wave  # noqa: E402
from prebiotic.metrics import carbon_distribution, product_entropy  # noqa: E402
from prebiotic.network import canon, generate  # noqa: E402
from prebiotic.thermo import (  # noqa: E402
    KineticParams, ThermoParams, consistent_model, fit_group_energies, perturbed)

HC, GA = canon("C=O"), canon("OCC=O")
T0 = 333.15
FEED = {HC: 1.0}
CONST = lambda t: T0  # noqa: E731


def tau_c(model: KineticModel, temperature=CONST, period: float = 0.0, iters: int = 16,
          lo: float = 1.0, hi: float = 1e6) -> float:
    return critical_tau(model, FEED, temperature, period, lo=lo, hi=hi, iters=iters)


def fast_ratio(model: KineticModel, amp: float) -> float:
    """tau_c in the fast-cycling limit (Jensen-averaged k, equal to Floquet) over constant T."""
    fast = averaged_model(model, square_wave(T0, amp, 1.0), 1.0)
    return tau_c(fast) / tau_c(model)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true")
    ap.add_argument("--ensemble", type=int, default=200)
    ap.add_argument("--gp-iters", type=int, default=40)
    ap.add_argument("--amp", type=float, default=15.0)
    args = ap.parse_args()
    out = ROOT / "results"
    out.mkdir(exist_ok=True)
    t_start = time.time()
    amp = args.amp

    net = generate(["OCC=O"], ["C=O"], max_generations=6, max_carbons=6)
    model = consistent_model(net)
    g_fit, g_res = fit_group_energies()
    summary: dict = {
        "model": "thermodynamically consistent (k_rev = k_fwd / K(T)), literature Ea aldol/iso, placeholder Cannizzaro",
        "species": len(net.species), "reactions_generated": len(net.reactions),
        "reactions_with_reverses": len(model.net.reactions),
        "amplitude_K": amp, "T_mean_K": T0,
        "group_free_energies_kJ": g_fit, "kua_fit_residuals_kcal": g_res,
        "thermo_defaults": asdict(ThermoParams()), "kinetic_defaults": asdict(KineticParams()),
    }

    # 1. tau_c vs constant T, and vs cycling period at fixed mean T (Floquet)
    Ts = np.arange(313.15, 373.16, 5.0)
    tc_T = [tau_c(model, lambda t, T=T: T) for T in Ts]
    tc_const = tau_c(model)
    periods = [5, 20, 60, 200, 600, 2000] if not args.quick else [20, 600]
    tc_fast = tau_c(averaged_model(model, square_wave(T0, amp, 1.0), 1.0))
    # Floquet cost grows with tau / period, so bracket tightly around the two limits
    tc_P = [tau_c(model, square_wave(T0, amp, P), P, iters=9, lo=0.5 * tc_fast, hi=3 * tc_const)
            for P in periods]
    summary.update(
        tau_c_constant_mean_T=tc_const, tau_c_fast_limit=tc_fast,
        tau_c_ratio_fast=tc_fast / tc_const,
        tau_c_by_period=dict(zip(map(str, periods), tc_P)),
        tau_c_ratio_by_period={str(P): v / tc_const for P, v in zip(periods, tc_P)},
        tau_c_vs_constant_T=dict(zip([f"{T - 273.15:.0f}C" for T in Ts], tc_T)),
        best_constant_T_K=float(Ts[int(np.argmin(tc_T))]), tau_c_best_constant_T=float(min(tc_T)),
        tau_c_ratio_by_amplitude_fast={str(a): fast_ratio(model, a) for a in (5, 10, 15, 20, 25)},
    )

    fig, axs = plt.subplots(1, 2, figsize=(12, 4.5))
    axs[0].semilogy(Ts - 273.15, tc_T, "o-", ms=3)
    axs[0].axvline(T0 - 273.15, ls=":", color="gray")
    axs[0].set(xlabel="constant temperature, C", ylabel="critical residence time tau_c, min",
               title="Below tau_c the network washes out")
    axs[1].semilogx(periods, tc_P, "o-", label=f"square wave {T0 - 273.15:.0f}+-{amp:g} C")
    axs[1].axhline(tc_const, color="C3", ls="--", label="constant mean T")
    axs[1].axhline(tc_fast, color="C2", ls=":", label="fast-cycling limit (Jensen)")
    axs[1].set(xlabel="cycling period, min", ylabel="tau_c, min",
               title="Cycling lowers the threshold (Floquet)")
    axs[1].legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(out / "tau_c_vs_T.png", dpi=150)
    plt.close(fig)

    # 2. nonlinear check: spark (GA impurity) instead of exact zero; hysteresis via down-sweep
    taus = np.geomspace(50, 300, 9 if not args.quick else 4)
    ign: dict = {"taus": taus.tolist()}
    fig, ax = plt.subplots(figsize=(7, 4.5))
    for lab, T, ms, P, col in [("constant", square_wave(T0, 0, 0), 5.0, 0, "C3"),
                               (f"cycling P=60, +-{amp:g}", square_wave(T0, amp, 60), 7.5, 60, "C0")]:
        for eps, ls in [(1e-6, "-"), (1e-4, "--")]:
            y = [sugar_yield(model, tau, HC, GA, eps, T, 20000, ms) for tau in taus]
            ign[f"{lab} up eps={eps:g}"] = y
            ax.loglog(taus, np.maximum(y, 1e-12), ls, color=col, marker="o", ms=3,
                      label=f"{lab}, cold start, spark {eps:g}")
        c0 = ignited_state(model, 300, HC, GA, T)
        y = [sugar_yield(model, tau, HC, GA, 0.0, T, 20000, ms, c0=c0) for tau in taus]
        ign[f"{lab} down eps=0"] = y
        ax.loglog(taus, np.maximum(y, 1e-12), ":", color=col, marker="x", ms=4,
                  label=f"{lab}, from ignited state, no spark")
        ax.axvline(tc_const if P == 0 else summary["tau_c_by_period"].get("60", tc_fast),
                   color=col, lw=0.8, alpha=0.6)
    ax.set_ylim(1e-8, 2)
    ax.set(xlabel="residence time tau, min", ylabel="fraction of fed carbon in C>=2 sugars",
           title="Spark test: vertical lines = linear tau_c")
    ax.legend(fontsize=7)
    fig.tight_layout()
    fig.savefig(out / "ignition.png", dpi=150)
    plt.close(fig)
    summary["ignition"] = ign

    # 3. selectivity in the alive regime
    tau_alive = round(2 * tc_const)  # well above both thresholds
    seeded = lambda t: {HC: 1.0, GA: 0.02} if t < 200 else {HC: 1.0}  # noqa: E731
    tr_s = model.simulate(8000, tau_alive, seeded, square_wave(T0, 0, 0), max_step=5)
    tr_c = model.simulate(8000, tau_alive, seeded, square_wave(T0, amp, 60), max_step=2)
    d_s, d_c = carbon_distribution(tr_s), carbon_distribution(tr_c)
    ns = sorted(set(d_s) | set(d_c))
    fig, ax = plt.subplots(figsize=(6.5, 4))
    w = 0.38
    ax.bar(np.arange(len(ns)) - w / 2, [d_s.get(n, 0) for n in ns], w, label="constant 60 C")
    ax.bar(np.arange(len(ns)) + w / 2, [d_c.get(n, 0) for n in ns], w,
           label=f"60+-{amp:g} C, period 60 min")
    ax.set_xticks(range(len(ns)), [f"C{n}" for n in ns])
    ax.set(ylabel="carbon, M (time-averaged)", title=f"Products by chain length (tau={tau_alive:g})")
    ax.legend()
    fig.tight_layout()
    fig.savefig(out / "chain_length.png", dpi=150)
    plt.close(fig)
    summary["selectivity"] = {
        "tau": tau_alive,
        "steady": {"carbon_by_length": d_s, "entropy_bits": product_entropy(tr_s)},
        "cycling_P60": {"carbon_by_length": d_c, "entropy_bits": product_entropy(tr_c)},
    }

    # 4. ensemble over barriers, prefactors, group free energies and entropies
    n_ens = 20 if args.quick else args.ensemble
    rng = np.random.default_rng(0)
    rows = []
    for _ in range(n_ens):
        kin, th = perturbed(KineticParams(), ThermoParams(), rng)
        m = consistent_model(net, kin, th)
        p = {k: v for k, v in {**asdict(kin), **asdict(th)}.items()
             if k != "ketone_electrophile_factor"}
        rows.append({**p, "ratio": fast_ratio(m, amp), "tau_c": tau_c(m)})
    ratio = np.array([r["ratio"] for r in rows])
    ok = np.isfinite(ratio)
    sens = {k: float(spearmanr([r[k] for r in rows if np.isfinite(r["ratio"])],
                               np.log(ratio[ok]))[0])
            for k in rows[0] if k not in ("ratio", "tau_c")}
    summary["ensemble"] = {
        "n": n_ens, "finite": int(ok.sum()),
        "frac_cycling_helps": float(np.mean(ratio[ok] < 1)),
        "median_tau_c_ratio": float(np.median(ratio[ok])),
        "tau_c_ratio_p5_p95": np.percentile(ratio[ok], [5, 95]).tolist(),
        "median_tau_c_constant": float(np.median([r["tau_c"] for r in rows])),
        "spearman_log_ratio": dict(sorted(sens.items(), key=lambda kv: -abs(kv[1]))),
        "ranges": "k log-normal sigma 0.5; Ea +-25 kJ/mol uniform; group dG sd 1 kcal/mol; "
                  "ds_assoc U[-200,-40], ds_iso U[-20,20] J/(mol K)",
    }
    top = list(summary["ensemble"]["spearman_log_ratio"].items())[:6]
    fig, axs = plt.subplots(1, 2, figsize=(12, 4.2))
    axs[0].hist(np.log10(ratio[ok]), bins=25, color="C0")
    axs[0].axvline(0, color="k", lw=0.8)
    axs[0].set(xlabel="log10 tau_c(fast cycling) / tau_c(constant)", ylabel="ensemble members",
               title=f"Cycling helps in {np.mean(ratio[ok] < 1):.0%} of {ok.sum()} members")
    axs[1].barh([k for k, _ in top][::-1], [v for _, v in top][::-1], color="C1")
    axs[1].set(xlabel="Spearman rho with log ratio (negative: larger value -> cycling helps more)",
               title="What the effect depends on")
    fig.tight_layout()
    fig.savefig(out / "ensemble.png", dpi=150)
    plt.close(fig)

    # 5. GP surrogate + active learning over the two barriers of the autocatalytic loop
    names, lo, hi = ("ea_aldol", "ea_iso"), np.array([20.0, 20.0]), np.array([110.0, 110.0])

    def f(x: np.ndarray) -> float:
        kin = replace(KineticParams(), **dict(zip(names, x)))
        r = fast_ratio(consistent_model(net, kin), amp)
        return float(np.log10(r)) if np.isfinite(r) and r > 0 else 1.0  # no threshold: cap

    g = np.linspace(0, 1, 61)
    grid = np.array([[a, b] for b in g for a in g])
    X = np.array([[0.1, 0.1], [0.9, 0.1], [0.1, 0.9], [0.9, 0.9], [0.5, 0.5],
                  *np.random.default_rng(1).uniform(0, 1, (7, 2))])
    y = np.array([f(lo + x * (hi - lo)) for x in X])
    kernel = ConstantKernel() * Matern(length_scale=[0.3, 0.3], nu=2.5) + WhiteKernel(1e-6)
    n_iter = 8 if args.quick else args.gp_iters
    for _ in range(n_iter):
        gp = GaussianProcessRegressor(kernel, normalize_y=True, n_restarts_optimizer=3,
                                      random_state=0).fit(X, y)
        mu, sd = gp.predict(grid, return_std=True)
        x_new = grid[int(np.argmax(1.96 * sd - np.abs(mu)))]  # straddle: sample near ratio = 1
        X = np.vstack([X, x_new])
        y = np.append(y, f(lo + x_new * (hi - lo)))
    gp = GaussianProcessRegressor(kernel, normalize_y=True, n_restarts_optimizer=3,
                                  random_state=0).fit(X, y)
    mu, sd = gp.predict(grid, return_std=True)
    Xt = np.random.default_rng(2).uniform(0, 1, (15 if not args.quick else 5, 2))
    yt = np.array([f(lo + x * (hi - lo)) for x in Xt])
    pt = gp.predict(Xt)
    summary["gp"] = {
        "params": names, "lo": lo.tolist(), "hi": hi.tolist(), "n_train": len(X),
        "holdout_sign_accuracy": float(np.mean(np.sign(pt) == np.sign(yt))),
        "holdout_rmse_log10": float(np.sqrt(np.mean((pt - yt) ** 2))),
        "frac_area_cycling_helps": float(np.mean(mu < 0)),
    }
    fig, ax = plt.subplots(figsize=(6.5, 5))
    ext = [lo[0], hi[0], lo[1], hi[1]]
    v = np.max(np.abs(mu))
    im = ax.imshow(mu.reshape(61, 61), origin="lower", extent=ext, aspect="auto",
                   cmap="RdBu_r", vmin=-v, vmax=v)
    A, B = np.meshgrid(lo[0] + g * (hi[0] - lo[0]), lo[1] + g * (hi[1] - lo[1]))
    ax.contour(A, B, mu.reshape(61, 61), levels=[0], colors="k")
    P = lo + X * (hi - lo)
    ax.plot(P[:, 0], P[:, 1], "k.", ms=4, label="sampled (active learning)")
    ax.plot(KineticParams().ea_aldol, KineticParams().ea_iso, "y*", ms=12, label="literature Ea (Delidovich, Breslow)")
    ax.set(xlabel="Ea aldol (forward), kJ/mol", ylabel="Ea isomerization (aldose->ketose), kJ/mol",
           title="GP: log10 tau_c ratio (blue: cycling helps)")
    fig.colorbar(im)
    ax.legend(fontsize=8, loc="upper left")
    fig.tight_layout()
    fig.savefig(out / "gp_boundary.png", dpi=150)
    plt.close(fig)

    summary["runtime_s"] = round(time.time() - t_start, 1)
    (out / "summary.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps({k: v for k, v in summary.items()
                      if k not in ("ignition", "selectivity", "thermo_defaults",
                                   "kinetic_defaults", "tau_c_vs_constant_T")}, indent=2))


if __name__ == "__main__":
    main()
