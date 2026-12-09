"""Experiment: does temperature cycling help the formose autocatalytic network invade a CSTR?

Outputs (results/):
  invasion_vs_T.png        lambda vs constant T, plus cycling around 60 C at several periods
  invasion_heatmap.png     lambda over (period, amplitude) at mean 60 C
  ignition.png             seeded vs unseeded run: bistability (ignition) of formose
  chain_length.png         carbon by chain length: steady vs cycling
  summary.json             numbers + ensemble statistics over rate-constant noise

Usage: python scripts/run_cycling.py [--quick] [--ensemble 30]
"""
from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402

from prebiotic.invasion import (  # noqa: E402
    averaged_model, critical_tau, invasion_rate, quasi_static_rate)
from prebiotic.kinetics import KineticModel, square_wave  # noqa: E402
from prebiotic.metrics import carbon_distribution, product_entropy  # noqa: E402
from prebiotic.network import canon, generate  # noqa: E402

HC, GA = canon("C=O"), canon("OCC=O")
T0 = 333.15
FEED = {HC: 1.0}


def lam(model, tau, mean, amp, period):
    return invasion_rate(model, tau, FEED, square_wave(mean, amp, period), period if amp else 0)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--quick", action="store_true")
    ap.add_argument("--ensemble", type=int, default=30)
    ap.add_argument("--tau", type=float, default=500.0)
    ap.add_argument("--amp", type=float, default=15.0)
    args = ap.parse_args()
    out = ROOT / "results"
    out.mkdir(exist_ok=True)
    t_start = time.time()

    net = generate(["OCC=O"], ["C=O"], max_generations=6, max_carbons=6)
    model = KineticModel.from_classes(net)
    tau, amp = args.tau, args.amp
    summary: dict = {"species": len(net.species), "reactions": len(net.reactions),
                     "tau": tau, "amplitude_K": amp, "T_mean_K": T0}

    # 1. lambda vs constant T and vs cycling period
    Ts = np.arange(313.15, 383.16, 2.5)
    lam_T = [lam(model, tau, T, 0, 0) for T in Ts]
    periods = [5, 20, 60, 200, 600, 2000] if not args.quick else [10, 200, 2000]
    lam_P = [lam(model, tau, T0, amp, P) for P in periods]
    lam_steady = lam(model, tau, T0, 0, 0)
    quasi_static = 0.5 * (lam(model, tau, T0 - amp, 0, 0) + lam(model, tau, T0 + amp, 0, 0))
    summary.update(lambda_steady=lam_steady, lambda_quasi_static=quasi_static,
                   lambda_by_period=dict(zip(map(str, periods), lam_P)),
                   T_opt_K=float(Ts[int(np.argmax(lam_T))]), lambda_T_opt=float(max(lam_T)))

    fig, axs = plt.subplots(1, 2, figsize=(12, 4.5))
    axs[0].plot(Ts - 273.15, lam_T, "o-", ms=3)
    axs[0].axhline(0, color="k", lw=0.8)
    axs[0].axvline(T0 - 273.15, ls=":", color="gray")
    axs[0].set(xlabel="constant temperature, C", ylabel="invasion rate lambda, 1/min",
               title=f"Formose invasion vs temperature (tau={tau:g} min)")
    axs[1].semilogx(periods, lam_P, "o-", label=f"square wave {T0-273.15:.0f}+-{amp:g} C")
    axs[1].axhline(lam_steady, color="C3", ls="--", label="constant mean T")
    axs[1].axhline(quasi_static, color="C2", ls=":", label="slow-cycling limit")
    axs[1].axhline(0, color="k", lw=0.8)
    axs[1].set(xlabel="cycling period, min", ylabel="lambda (Floquet), 1/min",
               title="Effect of cycling period")
    axs[1].legend(fontsize=8)
    fig.tight_layout()
    fig.savefig(out / "invasion_vs_T.png", dpi=150)
    plt.close(fig)

    # 2. heatmap period x amplitude
    if not args.quick:
        hp = [5, 20, 60, 200, 600, 2000]
        ha = [0, 5, 10, 15, 20, 25]
        H = np.array([[lam(model, tau, T0, a, P) for P in hp] for a in ha])
        fig, ax = plt.subplots(figsize=(6.5, 4.5))
        v = np.max(np.abs(H))
        im = ax.imshow(H, origin="lower", cmap="RdBu_r", vmin=-v, vmax=v, aspect="auto")
        ax.set_xticks(range(len(hp)), [str(p) for p in hp])
        ax.set_yticks(range(len(ha)), [str(a) for a in ha])
        ax.set(xlabel="period, min", ylabel="amplitude, K",
               title=f"Invasion rate, mean {T0-273.15:.0f} C, tau={tau:g} min")
        fig.colorbar(im, label="lambda, 1/min (red: network invades)")
        fig.tight_layout()
        fig.savefig(out / "invasion_heatmap.png", dpi=150)
        plt.close(fig)
        summary["heatmap"] = {"periods": hp, "amplitudes": ha, "lambda": H.tolist()}

    # 3. ignition: seeded vs unseeded, full nonlinear model
    tau_alive = 1000.0
    runs = {}
    for label, feed in [("seeded (GA pulse 0-200 min)",
                         lambda t: {HC: 1.0, GA: 0.02} if t < 200 else {HC: 1.0}),
                        ("unseeded", lambda t: {HC: 1.0})]:
        runs[label] = model.simulate(8000, tau_alive, feed, square_wave(T0, 0, 0), max_step=5)
    fig, ax = plt.subplots(figsize=(7, 4))
    for label, tr in runs.items():
        sugars_c = sum(n * tr.c[i] for s, i in model.index.items()
                       if s not in net.food and (n := s.count("C") + s.count("c")) >= 2)
        ax.semilogy(tr.t, np.maximum(sugars_c, 1e-12), label=label)
    ax.set(xlabel="time, min", ylabel="carbon in C>=2 sugars, M",
           title=f"Ignition: same reactor, different history (tau={tau_alive:g} min)")
    ax.legend()
    fig.tight_layout()
    fig.savefig(out / "ignition.png", dpi=150)
    plt.close(fig)

    # 4. selectivity: steady vs fast cycling, seeded, alive regime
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
    ax.set(ylabel="carbon, M (time-averaged)", title="Products by chain length")
    ax.legend()
    fig.tight_layout()
    fig.savefig(out / "chain_length.png", dpi=150)
    plt.close(fig)
    summary["selectivity"] = {
        "steady": {"carbon_by_length": d_s, "entropy_bits": product_entropy(tr_s)},
        "cycling_P60": {"carbon_by_length": d_c, "entropy_bits": product_entropy(tr_c)},
    }

    # 5. robustness: ensemble over rate-constant noise
    # fast limit = Jensen-averaged rate constants (validated against Floquet above),
    # slow limit = time average of instantaneous lambda; both are cheap and exact in their limits
    n_ens = 8 if args.quick else args.ensemble
    const = lambda t: T0  # noqa: E731
    wave = square_wave(T0, amp, 1.0)
    rows = []
    for seed in range(n_ens):
        m = KineticModel.from_classes(net, noise_sigma=0.5, seed=seed)
        fast_m = averaged_model(m, wave, 1.0)
        rows.append({
            "steady": invasion_rate(m, tau, FEED, const),
            "fast": invasion_rate(fast_m, tau, FEED, const),
            "slow": quasi_static_rate(m, tau, FEED, wave, 1.0, n=2),
            "tau_c_steady": critical_tau(m, FEED, const, hi=20000),
            "tau_c_fast": critical_tau(fast_m, FEED, const, hi=20000),
        })
    arr = {k: np.array([r[k] for r in rows]) for k in rows[0]}
    finite = np.isfinite(arr["tau_c_steady"]) & np.isfinite(arr["tau_c_fast"])
    summary["ensemble"] = {
        "n": n_ens, "noise_sigma_log_k": 0.5,
        "frac_fast_gt_steady": float(np.mean(arr["fast"] > arr["steady"])),
        "frac_fast_gt_slow": float(np.mean(arr["fast"] > arr["slow"])),
        "median_tau_c_ratio_fast_over_steady":
            float(np.median(arr["tau_c_fast"][finite] / arr["tau_c_steady"][finite]))
            if finite.any() else None,
    }
    summary["runtime_s"] = round(time.time() - t_start, 1)
    (out / "summary.json").write_text(json.dumps(summary, indent=2))
    print(json.dumps({k: v for k, v in summary.items() if k not in ("heatmap", "selectivity")},
                     indent=2))


if __name__ == "__main__":
    main()
