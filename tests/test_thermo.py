import numpy as np
import pytest

from prebiotic.ignition import sugar_yield
from prebiotic.invasion import averaged_model, critical_tau
from prebiotic.kinetics import R_KJ, square_wave
from prebiotic.network import canon, generate
from prebiotic.thermo import (
    T298, KineticParams, ThermoParams, consistent_model, fit_group_energies, species_groups)

HC, GA = canon("C=O"), canon("OCC=O")
T0 = 333.15


@pytest.fixture(scope="module")
def net():
    return generate(["OCC=O"], ["C=O"], 6, 6)


@pytest.fixture(scope="module")
def model(net):
    return consistent_model(net)


def pairs(model):
    idx = {(r.reactants, r.products): j for j, r in enumerate(model.net.reactions)}
    return [(j, idx[(r.products, r.reactants)]) for j, r in enumerate(model.net.reactions)
            if r.rule != "cannizzaro"]


def test_kua_fit_residuals_small():
    _, res = fit_group_energies()
    assert max(abs(v) for v in res.values()) < 2.0  # kcal/mol


def test_every_reversible_reaction_has_reverse(model):
    assert len(pairs(model)) == len(model.net.reactions) - 1  # all but Cannizzaro


@pytest.mark.parametrize("T", [300.0, 333.15, 370.0])
def test_k_ratio_equals_species_free_energy_difference(model, T):
    # independent route: species G(T) from groups, dG of reaction, K = exp(-dG/RT)
    th = ThermoParams()
    H, S = th.groups()
    G = {s: species_groups(s) @ (H - T * S) for s in model.species}
    k = model.k_at(T)
    for f, b in pairs(model):
        r = model.net.reactions[f]
        dG = sum(G[s] for s in r.products) - sum(G[s] for s in r.reactants)
        assert np.log(k[f] / k[b]) == pytest.approx(-dG / (R_KJ * T), abs=1e-8)


def test_free_energies_match_kua_at_298(model):
    # glyceraldehyde -> dihydroxyacetone, Kua: -3.5 kcal/mol (fit gives -3.73)
    k = model.k_at(T298)
    j = {(r.reactants, r.products): i for i, r in enumerate(model.net.reactions)}
    a, b = (canon("OCC(O)C=O"),), (canon("OCC(=O)CO"),)
    dG = -R_KJ * T298 * np.log(k[j[(a, b)]] / k[j[(b, a)]])
    assert dG / 4.184 == pytest.approx(-3.73, abs=0.05)


def test_aldol_exothermic_so_retro_barrier_higher(model):
    for f, b in pairs(model):
        r = model.net.reactions[f]
        if r.rule.startswith("aldol"):
            assert model.ea[b] > model.ea[f]


def test_detailed_balance_in_closed_system(net):
    m = consistent_model(net, KineticParams(k_cannizzaro=0.0))
    tr = m.simulate(2e6, 1e15, lambda t: {}, square_wave(353.15, 0, 0),
                    c0={HC: 0.5, GA: 0.05}, n_points=5, max_step=np.inf)
    c = tr.c[:, -1]
    r = m.rates(c, 353.15)
    for f, b in pairs(m):
        if r[f] + r[b] > 1e-12:
            assert abs(r[f] - r[b]) / (r[f] + r[b]) < 1e-2


def test_jacobian_matches_finite_difference(model):
    c = np.random.default_rng(0).uniform(0.01, 0.5, len(model.species))
    f = lambda x: model.N @ model.rates(x, T0)  # noqa: E731
    h = 1e-7
    J_fd = np.column_stack([(f(c + h * e) - f(c - h * e)) / (2 * h) for e in np.eye(len(c))])
    assert np.allclose(model.jacobian(c, T0), J_fd, atol=1e-6)


def test_fast_cycling_lowers_critical_tau(model):
    f = {HC: 1.0}
    steady = critical_tau(model, f, lambda t: T0, lo=1, hi=1e5)
    fast = critical_tau(averaged_model(model, square_wave(T0, 15, 1), 1), f, lambda t: T0,
                        lo=1, hi=1e5)
    assert fast < steady


def test_spark_ignites_only_above_linear_threshold(model):
    tc = critical_tau(model, {HC: 1.0}, lambda t: T0, lo=1, hi=1e5)
    const = square_wave(T0, 0, 0)
    below = sugar_yield(model, 0.8 * tc, HC, GA, 1e-6, const, 20000, 5.0)
    above = sugar_yield(model, 1.3 * tc, HC, GA, 1e-6, const, 20000, 5.0)
    assert below < 1e-3 < 1e-2 < above
