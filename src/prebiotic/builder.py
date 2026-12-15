"""Networks from any starting molecules: sugar, cyanide and nitrogen chemistry.

`rules.py` and `network.py` describe the formose study and stay as they are. This module adds rules
for the other classic routes (Strecker amino acids, HCN to adenine, pyrimidines, 2-aminooxazole).

It answers "what can form?", not "how fast": there are no rate constants here.
Simplifications: no stereochemistry, water is an explicit species, several textbook multi-step
transformations (ring closures) are written as one step. Every rule conserves all atoms (tested).
"""
from __future__ import annotations

import itertools
from collections import Counter
from dataclasses import dataclass

from rdkit import Chem

from .network import Network, Reaction, canon, n_carbons
from .rules import _ALDEHYDE, RULES, Rule

WATER = "O"
_ALD = _ALDEHYDE[:-1]

_SUGAR = [r for r in RULES if r.name != "cannizzaro"] + [
    # same as in rules.py, but with the water molecule written out, so that atoms balance
    Rule("cannizzaro", "[CH2:1]=[O:2].[CH2:3]=[O:4].[OH2:5]>>[CH3:1]-[OH1:2].[CH1:3](=[O:4])-[OH1:5]",
         "cannizzaro"),
]
_AMINO = [
    Rule("cyanohydrin", f"{_ALD}:1]=[O:2].[CH1:3]#[N:4]>>[O:2]-[C:1]-[C:3]#[N:4]", "addition"),
    Rule("imine", f"{_ALD}:1]=[O:2].[NH3:3]>>[C:1]=[N:3].[O:2]", "condensation"),
    Rule("strecker", "[CX3;H1,H2:1]=[NX2;H1:2].[CH1:3]#[N:4]>>[N:2]-[C:1]-[C:3]#[N:4]", "addition"),
    Rule("nitrile_hydration", "[C:1]#[N:2].[OH2:3]>>[C:1](=[O:3])-[N:2]", "hydrolysis"),
    Rule("amide_hydrolysis", "[CX3;!$(C(N)N):1](=[O:2])-[NH2:3].[OH2:4]>>[C:1](=[O:2])-[O:4].[N:3]", "hydrolysis"),
]
_PURINE = [
    Rule("hcn_dimerization", "[CH1:1]#[N:2].[CH1:3]#[N:4]>>[N:2]=[C:1]-[C:3]#[N:4]", "addition"),
    # aminomalononitrile (the HCN trimer) + HCN -> diaminomaleonitrile, the tetramer
    Rule("hcn_tetramer",
         "[CH1:1](-[NH2:2])(-[C:3]#[N:4])-[C:5]#[N:6].[CH1:7]#[N:8]"
         ">>[N:4]#[C:3]-[C:1](-[N:2])=[C:7](-[N:8])-[C:5]#[N:6]", "addition"),
    Rule("photoisomerization",
         "[N:4]#[C:3]-[C:1](-[NH2:2])=[C:7](-[NH2:8])-[C:5]#[N:6]"
         ">>[N:2]-[c:1]1:[nH:4]:[cH:3]:[n:8]:[c:7]:1-[C:5]#[N:6]", "photochemical"),
    Rule("purine_closure",
         "[NH2:1]-[c:2]1:[nH:3]:[cH:4]:[n:5]:[c:6]:1-[C:7]#[N:8].[CH1:9]#[N:10]"
         ">>[N:8]-[c:7]1:[n:10]:[cH:9]:[n:1]:[c:2]2:[nH:3]:[cH:4]:[n:5]:[c:6]:1:2", "ring closure"),
]
_PYRIMIDINE = [
    Rule("alkyne_hydration", "[CH1:1]#[C:2]-[C:3]#[N:4].[OH2:5]>>[O:5]=[C:1]-[C:2]-[C:3]#[N:4]", "hydrolysis"),
    Rule("pyrimidine_closure",
         "[O:5]=[CH1:1]-[CH2:2]-[C:3]#[N:4].[NH2:6]-[C:7](=[O:8])-[NH2:9]"
         ">>[N:4]-[c:3]1:[cH:2]:[cH:1]:[nH:6]:[c:7](=[O:8]):[n:9]:1.[O:5]", "ring closure"),
    Rule("deamination",
         "[NH2:4]-[c:3]1:[cH:2]:[cH:1]:[nH:6]:[c:7](=[O:8]):[n:9]:1.[OH2:5]"
         ">>[O:5]=[c:3]1:[cH:2]:[cH:1]:[nH:6]:[c:7](=[O:8]):[nH:9]:1.[N:4]", "hydrolysis"),
    Rule("aminooxazole_closure",
         "[OX2;H1:1]-[CH2:2]-[CH1:3]=[O:4].[NH2:5]-[C:6]#[N:7]"
         ">>[N:5]-[c:6]1:[n:7]:[cH:3]:[cH:2]:[o:1]:1.[O:4]", "ring closure"),
]
FAMILIES: dict[str, list[Rule]] = {
    "sugar": _SUGAR, "amino": _AMINO, "purine": _PURINE, "pyrimidine": _PYRIMIDINE,
}
ALL_RULES: dict[str, Rule] = {r.name: r for rules in FAMILIES.values() for r in rules}


@dataclass
class BuiltNetwork:
    net: Network
    truncated: bool  # the species limit was reached, so the network is incomplete


def build(food: list[str], seeds: list[str], rules: list[str], generations: int = 4,
          max_carbons: int = 6, max_species: int = 80) -> BuiltNetwork:
    """Breadth-first growth. `food` is supplied all the time, `seeds` are present only as a trace."""
    compiled = [(ALL_RULES[name], ALL_RULES[name].compile()) for name in rules]
    net = Network(food=frozenset(canon(s) for s in [*food, WATER]))
    for s in [*food, WATER, *seeds]:
        net.species.setdefault(canon(s), 0)
    mols = {s: Chem.MolFromSmiles(s) for s in net.species}
    seen: set[Reaction] = set()
    frontier, truncated = set(net.species), False

    for generation in range(1, generations + 1):
        current, new = list(net.species), []
        for rule, rxn in compiled:
            # only molecules that match the template are combined: far fewer products to try
            slots = [[s for s in current if mols[s].HasSubstructMatch(rxn.GetReactantTemplate(i))]
                     for i in range(rxn.GetNumReactantTemplates())]
            for combo in itertools.product(*slots):
                if not frontier.intersection(combo):
                    continue  # already explored in an earlier generation
                for products in _products(rxn, [mols[s] for s in combo], max_carbons):
                    reaction = Reaction(tuple(sorted(combo)), products, rule.name)
                    if reaction in seen or Counter(combo) == Counter(products):
                        continue
                    fresh = [p for p in dict.fromkeys(products) if p not in mols]
                    if len(mols) + len(fresh) > max_species:
                        truncated = True
                        continue
                    for p in fresh:
                        mols[p] = Chem.MolFromSmiles(p)
                        new.append(p)
                    seen.add(reaction)
                    net.reactions.append(reaction)
        net.species.update(dict.fromkeys(new, generation))
        frontier = set(new)
        if not frontier:
            break
    return BuiltNetwork(net, truncated)


def _products(rxn, reactants, max_carbons: int) -> list[tuple[str, ...]]:
    out = {}
    for outcome in rxn.RunReactants(reactants):
        try:
            for p in outcome:
                Chem.SanitizeMol(p)
            smiles = tuple(sorted(canon(Chem.MolToSmiles(p)) for p in outcome))
        except Exception:  # impossible valence: this match is not a real reaction
            continue
        if all(n_carbons(Chem.MolFromSmiles(s)) <= max_carbons for s in smiles):
            out[smiles] = None  # a dict keeps the order, so results are reproducible
    return list(out)
