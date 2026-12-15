"""Thermodynamically consistent rate constants for the formose network.

Every reversible pair (aldol / retro-aldol, aldose <-> ketose isomerization) gets
k_reverse(T) = k_forward(T) / K(T), K(T) = exp(-(dH - T dS) / RT), 1 M standard state.
With constant dH, dS this is again Arrhenius form: Ea_reverse = Ea_forward - dH.

Reaction free energies come from a group-additive species free energy, which makes
K consistent around every cycle of the network (Wegscheider conditions hold by construction):
    G(s) = n_CC * g_cc + [s is HCHO] * g_hcho + n_ketone * g_ket
so that
    aldol, HCHO electrophile:     dG = g_cc - g_hcho
    aldol, aldehyde electrophile: dG = g_cc
    aldol, ketone electrophile:   dG = g_cc - g_ket
    aldose -> ketose:             dG = g_ket
The three free energies are fitted to Kua & Tripoli 2024 (DFT + implicit water, 298 K, see
KUA_2024). Enthalpies are not given there; we split dG = dH - T dS with an assumed
association entropy of the bimolecular aldol step (ds_assoc) and ds_iso = 0. These two
entropies are PLACEHOLDERS; forward kinetics partly from experiment (see KineticParams).

Cannizzaro (HCHO -> methanol + formic acid, dG = -19.6 kcal/mol) is kept irreversible.
"""
from __future__ import annotations

from dataclasses import dataclass, replace

import numpy as np
from rdkit import Chem

from .kinetics import R_KJ, T_REF, KineticModel
from .network import Network, Reaction, canon

KCAL = 4.184
T298 = 298.15

# Kua & Tripoli, Life 2024, 14, 933, doi:10.3390/life14080933, kcal/mol, 298 K, no
# concentration correction. Values quoted in DISCUSSION.md. (reaction, dG, group equation)
KUA_2024: list[tuple[str, float, str]] = [
    ("HCHO + glycolaldehyde -> glyceraldehyde", -9.4, "aldol_hcho"),
    ("glyceraldehyde -> dihydroxyacetone", -3.5, "iso"),
    ("dihydroxyacetone + HCHO -> erythrulose", -13.1, "aldol_hcho"),
    ("erythrose -> erythrulose", -4.2, "iso"),
    ("threose -> erythrulose", -3.5, "iso"),
    # Fig. 10: erythrose -> 2 GA +2.2, threose -> 2 GA +2.9 (water-only barriers 31.5, 33.6).
    # No stereochemistry in our network, both map onto the same aldotetrose species.
    ("2 glycolaldehyde -> erythrose", -2.2, "aldol_ald"),
    ("2 glycolaldehyde -> threose", -2.9, "aldol_ald"),
]


def fit_group_energies() -> tuple[dict[str, float], dict[str, float]]:
    """Least-squares group free energies (kJ/mol) from KUA_2024 and residuals (kcal/mol)."""
    rows = {"aldol_hcho": [1, -1, 0], "aldol_ald": [1, 0, 0], "iso": [0, 0, 1]}
    A = np.array([rows[k] for _, _, k in KUA_2024], float)
    b = np.array([v for _, v, _ in KUA_2024])
    x, *_ = np.linalg.lstsq(A, b, rcond=None)
    res = {name: float(A[i] @ x - b[i]) for i, (name, _, _) in enumerate(KUA_2024)}
    return dict(zip(["g_cc", "g_hcho", "g_ket"], (x * KCAL).tolist())), res


_G_FIT, _ = fit_group_energies()


@dataclass(frozen=True)
class ThermoParams:
    """Group free energies at 298 K [kJ/mol] and entropies [J/(mol K)]."""
    g_cc: float = _G_FIT["g_cc"]
    g_hcho: float = _G_FIT["g_hcho"]
    g_ket: float = _G_FIT["g_ket"]
    ds_assoc: float = -120.0  # PLACEHOLDER: entropy of bimolecular association in water
    ds_iso: float = 0.0

    def groups(self) -> tuple[np.ndarray, np.ndarray]:
        """(H, S) per group [n_CC, is_HCHO, n_ketone], kJ/mol and kJ/(mol K)."""
        S = np.array([self.ds_assoc, 0.0, self.ds_iso]) * 1e-3
        G = np.array([self.g_cc, self.g_hcho, self.g_ket])
        return G + T298 * S, S


@dataclass(frozen=True)
class KineticParams:
    """Forward (bond-forming / downhill) rate constants: k_ref at T_REF and Ea [kJ/mol].

    Sources (apparent values, i.e. per TOTAL formaldehyde / sugar incl. hydrates, which is what
    the model tracks; hydration equilibria are folded into them):
    - ea_aldol 64: apparent Ea of glycolaldehyde consumption with HCHO, pH 10.4 (MgO), 30-70 C,
      Delidovich et al., Kinet. Catal. 2009, 50, 297 (quoted in Hashidzume 2025 review, original
      not read). At pH 7.3 the same work gives 109 kJ/mol.
    - k_iso, ea_iso: glyceraldehyde -> dihydroxyacetone, Ca(OH)2 0.6 mM, pH 10:
      k = 0.30 h^-1 at 40 C, Ea = 35.4 kJ/mol (0/40/80 C, hydride shift with tunnelling),
      Cheng, Doubleday, Breslow, PNAS 2015, 112, 4218; k_ref = value at 60 C from that Arrhenius fit.
    PLACEHOLDERS: k_aldol (no absolute rate found), ketone factor, Cannizzaro k and Ea.
    """
    k_aldol: float = 0.05  # M^-1 min^-1, PLACEHOLDER
    ea_aldol: float = 64.0
    ketone_electrophile_factor: float = 0.1  # PLACEHOLDER: ketones are weaker electrophiles
    k_iso: float = 0.0113  # min^-1 at 60 C, aldose -> ketose
    ea_iso: float = 35.4
    k_cannizzaro: float = 0.002  # PLACEHOLDER
    ea_cannizzaro: float = 90.0  # PLACEHOLDER


def species_groups(smiles: str) -> np.ndarray:
    mol = Chem.MolFromSmiles(smiles)
    n_cc = sum(1 for b in mol.GetBonds()
               if b.GetBeginAtom().GetSymbol() == "C" and b.GetEndAtom().GetSymbol() == "C")
    n_ket = 0
    for a in mol.GetAtoms():
        if a.GetSymbol() != "C":
            continue
        dbl_o = any(b.GetBondTypeAsDouble() == 2 and b.GetOtherAtom(a).GetSymbol() == "O"
                    for b in a.GetBonds())
        if dbl_o and sum(1 for n in a.GetNeighbors() if n.GetSymbol() == "C") == 2:
            n_ket += 1
    return np.array([n_cc, float(smiles == canon("C=O")), n_ket], float)


def complete_reverses(net: Network) -> Network:
    """Add the missing reverse of every non-Cannizzaro reaction (microscopic reversibility).

    The aldol rule only allows aldehyde electrophiles, so retro-aldols that release a ketone
    have no partner; their reverse is added under the rule name 'aldol_ketone'.
    """
    keys = {(r.reactants, r.products) for r in net.reactions}
    extra = []
    for r in net.reactions:
        if r.rule == "cannizzaro" or (r.products, r.reactants) in keys:
            continue
        rule = {"retro_aldol": "aldol_ketone", "aldol": "retro_aldol"}.get(r.rule, r.rule)
        extra.append(Reaction(r.products, r.reactants, rule))
        keys.add((r.products, r.reactants))
    return Network(dict(net.species), [*net.reactions, *extra], net.food)


def reaction_thermo(net: Network, th: ThermoParams) -> tuple[np.ndarray, np.ndarray]:
    """dH [kJ/mol] and dS [kJ/(mol K)] per reaction (nan for Cannizzaro)."""
    H, S = th.groups()
    grp = {s: species_groups(s) for s in net.species}
    dH, dS = np.full(len(net.reactions), np.nan), np.full(len(net.reactions), np.nan)
    for j, r in enumerate(net.reactions):
        if r.rule == "cannizzaro":
            continue
        d = sum(grp[s] for s in r.products) - sum(grp[s] for s in r.reactants)
        dH[j], dS[j] = d @ H, d @ S
    return dH, dS


def consistent_model(net: Network, kin: KineticParams | None = None,
                     th: ThermoParams | None = None) -> KineticModel:
    """KineticModel with k_reverse = k_forward / K(T) for every reversible pair."""
    kin, th = kin or KineticParams(), th or ThermoParams()
    net = complete_reverses(net)
    dH, dS = reaction_thermo(net, th)
    idx = {(r.reactants, r.products): j for j, r in enumerate(net.reactions)}
    n = len(net.reactions)
    k, ea = np.full(n, np.nan), np.full(n, np.nan)
    for j, r in enumerate(net.reactions):
        if r.rule == "cannizzaro":
            k[j], ea[j] = kin.k_cannizzaro, kin.ea_cannizzaro
            continue
        if not np.isnan(k[j]):
            continue
        jr = idx[(r.products, r.reactants)]
        # forward = bond-forming direction for aldol pairs, downhill (dG<=0) for isomerization
        if r.rule in ("aldol", "aldol_ketone"):
            f, b = j, jr
        elif r.rule == "retro_aldol":
            f, b = jr, j
        else:
            dg = dH[j] - T_REF * dS[j]
            f, b = (j, jr) if dg <= 0 else (jr, j)
        rule_f = net.reactions[f].rule
        if rule_f == "aldol":
            k[f], ea[f] = kin.k_aldol, kin.ea_aldol
        elif rule_f == "aldol_ketone":
            k[f], ea[f] = kin.k_aldol * kin.ketone_electrophile_factor, kin.ea_aldol
        else:
            k[f], ea[f] = kin.k_iso, kin.ea_iso
        K_ref = np.exp(-(dH[f] - T_REF * dS[f]) / (R_KJ * T_REF))
        k[b], ea[b] = k[f] / K_ref, ea[f] - dH[f]
    assert not np.isnan(k).any()
    return KineticModel(net, k, ea)


def equilibrium_constant(model: KineticModel, j_forward: int, j_reverse: int, T: float) -> float:
    kk = model.k_at(T)
    return float(kk[j_forward] / kk[j_reverse])


def perturbed(kin: KineticParams, th: ThermoParams, rng: np.random.Generator,
              sigma_log_k: float = 0.5, sigma_g: float = 1.0 * KCAL,
              ) -> tuple[KineticParams, ThermoParams]:
    """One ensemble member: barriers, prefactors, group energies and entropies all vary.

    Ranges: log-normal k (sigma 0.5), Ea uniform +-25 kJ/mol around the class value,
    group free energies normal with sd ~1 kcal/mol (Kua: systematic errors 2-3 kcal/mol on
    barriers, 0.5 on relative free energies; the group model adds its own error),
    ds_assoc uniform in [-200, -40] J/(mol K), ds_iso uniform in [-20, 20].
    """
    u = lambda a, b: float(rng.uniform(a, b))  # noqa: E731
    ln = lambda: float(rng.lognormal(0.0, sigma_log_k))  # noqa: E731
    kin2 = replace(kin, k_aldol=kin.k_aldol * ln(), ea_aldol=kin.ea_aldol + u(-25, 25),
                   k_iso=kin.k_iso * ln(), ea_iso=kin.ea_iso + u(-25, 25),
                   k_cannizzaro=kin.k_cannizzaro * ln(),
                   ea_cannizzaro=kin.ea_cannizzaro + u(-25, 25))
    th2 = replace(th, g_cc=th.g_cc + rng.normal(0, sigma_g),
                  g_hcho=th.g_hcho + rng.normal(0, sigma_g),
                  g_ket=th.g_ket + rng.normal(0, sigma_g),
                  ds_assoc=u(-200, -40), ds_iso=u(-20, 20))
    return kin2, th2
