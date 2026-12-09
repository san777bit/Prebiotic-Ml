import numpy as np
import pytest

from prebiotic.invasion import averaged_model, critical_tau, invasion_rate
from prebiotic.kinetics import KineticModel, square_wave
from prebiotic.network import canon, generate

HC, GA = canon("C=O"), canon("OCC=O")
T0 = 333.15


@pytest.fixture(scope="module")
def model():
    return KineticModel.from_classes(generate(["OCC=O"], ["C=O"], 6, 6))


def test_jacobian_matches_finite_difference(model):
    rng = np.random.default_rng(0)
    c = rng.uniform(0.01, 0.5, len(model.species))
    J = model.jacobian(c, T0)
    f = lambda x: model.N @ model.rates(x, T0)  # noqa: E731
    h = 1e-7
    J_fd = np.column_stack([(f(c + h * e) - f(c - h * e)) / (2 * h) for e in np.eye(len(c))])
    assert np.allclose(J, J_fd, atol=1e-6)


def test_carbon_is_conserved_in_closed_system(model):
    # tau -> infinity, no feed: total carbon must stay constant
    from rdkit import Chem
    nc = np.array([sum(a.GetSymbol() == "C" for a in Chem.MolFromSmiles(s).GetAtoms())
                   for s in model.species])
    tr = model.simulate(500, 1e12, lambda t: {}, square_wave(T0, 0, 0),
                        c0={HC: 1.0, GA: 0.05})
    total = nc @ tr.c
    assert np.allclose(total, total[0], rtol=1e-4)


def test_bistability_seeded_vs_unseeded(model):
    seeded = lambda t: {HC: 1.0, GA: 0.02} if t < 200 else {HC: 1.0}  # noqa: E731
    a = model.simulate(8000, 1000, seeded, square_wave(T0, 0, 0), max_step=5)
    b = model.simulate(8000, 1000, lambda t: {HC: 1.0}, square_wave(T0, 0, 0), max_step=5)
    assert a.conc(GA)[-1] > 1e-3
    assert b.conc(GA)[-1] < 1e-9


def test_invasion_sign_matches_simulation(model):
    f = {HC: 1.0}
    assert invasion_rate(model, 300, f, lambda t: T0) < 0
    assert invasion_rate(model, 1000, f, lambda t: T0) > 0


def test_fast_cycling_limit_matches_floquet(model):
    f = {HC: 1.0}
    wave = square_wave(T0, 15, 5)
    floquet = invasion_rate(model, 500, f, wave, period=5)
    averaged = invasion_rate(averaged_model(model, wave, 5), 500, f, lambda t: T0)
    assert averaged == pytest.approx(floquet, rel=1e-2)


def test_fast_cycling_lowers_critical_tau(model):
    f = {HC: 1.0}
    steady = critical_tau(model, f, lambda t: T0)
    fast = critical_tau(averaged_model(model, square_wave(T0, 15, 1), 1), f, lambda t: T0)
    assert fast < steady
