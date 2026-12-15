"""Build one reaction network: JSON parameters on stdin, JSON result on stdout (called by the API).

Input: {"food": [SMILES], "seeds": [SMILES], "rules": [name], "generations": 4, "max_carbons": 6}
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "src"))

from molecule3d import formula, geometry  # noqa: E402
from prebiotic.autocat import find_autocatalytic_cycles  # noqa: E402
from prebiotic.builder import WATER, build  # noqa: E402
from prebiotic.network import canon, n_carbons  # noqa: E402
from rdkit import Chem  # noqa: E402

MAX_CYCLES = 2000  # candidates to test; large networks have very many loops


def run(params: dict) -> dict:
    built = build(params["food"], params["seeds"], params["rules"],
                  params["generations"], params["max_carbons"])
    net = built.net
    seeds = {canon(s) for s in params["seeds"]}

    def role(smiles: str) -> str:
        if smiles == WATER:
            return "water"
        if smiles in net.food:
            return "food"
        return "seed" if smiles in seeds else "product"

    return {
        "species": [
            {"smiles": s, "formula": formula(s), "carbons": n_carbons(Chem.MolFromSmiles(s)),
             "generation": generation, "role": role(s), **geometry(s)}
            for s, generation in net.species.items()
        ],
        "reactions": [{"rule": r.rule, "reactants": r.reactants, "products": r.products} for r in net.reactions],
        "cycles": [c.species for c in find_autocatalytic_cycles(net, max_candidates=MAX_CYCLES)],
        "truncated": built.truncated,
    }


if __name__ == "__main__":
    json.dump(run(json.load(sys.stdin)), sys.stdout)
