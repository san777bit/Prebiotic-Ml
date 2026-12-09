"""Rule-based reaction network generation (breadth-first, by generations)."""
from __future__ import annotations

import itertools
from collections import Counter
from dataclasses import dataclass, field

import networkx as nx
from rdkit import Chem, RDLogger

from .rules import RULES, Rule, name_of

RDLogger.DisableLog("rdApp.*")


def canon(smiles: str) -> str:
    return Chem.MolToSmiles(Chem.MolFromSmiles(smiles))


def n_carbons(mol: Chem.Mol) -> int:
    return sum(1 for a in mol.GetAtoms() if a.GetSymbol() == "C")


@dataclass(frozen=True)
class Reaction:
    reactants: tuple[str, ...]  # sorted canonical SMILES (with repeats)
    products: tuple[str, ...]
    rule: str

    def __str__(self) -> str:
        lhs = " + ".join(name_of(s) for s in self.reactants)
        rhs = " + ".join(name_of(s) for s in self.products)
        return f"[{self.rule}] {lhs} -> {rhs}"


@dataclass
class Network:
    species: dict[str, int] = field(default_factory=dict)  # smiles -> generation
    reactions: list[Reaction] = field(default_factory=list)
    food: frozenset[str] = frozenset()

    def stoich(self) -> tuple[list[str], "list[Counter[str]]"]:
        """Net stoichiometry per reaction (products minus reactants)."""
        out = []
        for r in self.reactions:
            c: Counter[str] = Counter(r.products)
            c.subtract(r.reactants)
            out.append(c)
        return list(self.species), out

    def to_bipartite(self) -> nx.DiGraph:
        g = nx.DiGraph()
        for s, gen in self.species.items():
            g.add_node(s, kind="species", generation=gen, label=name_of(s),
                       food=s in self.food)
        for i, r in enumerate(self.reactions):
            rid = f"R{i}"
            g.add_node(rid, kind="reaction", rule=r.rule, label=r.rule)
            for s in r.reactants:
                g.add_edge(s, rid)
            for s in r.products:
                g.add_edge(rid, s)
        return g


def _apply(rule: Rule, rxn, reactants: tuple[str, ...], max_c: int) -> set[Reaction]:
    mols = [Chem.MolFromSmiles(s) for s in reactants]
    found: set[Reaction] = set()
    for outcome in rxn.RunReactants(mols):
        prods = []
        ok = True
        for p in outcome:
            try:
                Chem.SanitizeMol(p)
                smi = canon(Chem.MolToSmiles(p))
            except Exception:  # invalid valence etc.
                ok = False
                break
            if n_carbons(Chem.MolFromSmiles(smi)) > max_c:
                ok = False
                break
            prods.append(smi)
        if not ok:
            continue
        r = Reaction(tuple(sorted(reactants)), tuple(sorted(prods)), rule.name)
        if Counter(r.reactants) != Counter(r.products):  # skip identity
            found.add(r)
    return found


def generate(
    seeds: list[str],
    food: list[str],
    max_generations: int = 6,
    max_carbons: int = 6,
    rules: list[Rule] | None = None,
) -> Network:
    rules = rules or RULES
    compiled = [(r, r.compile()) for r in rules]
    net = Network(food=frozenset(canon(s) for s in food))
    for s in [*food, *seeds]:
        net.species.setdefault(canon(s), 0)
    seen: set[Reaction] = set()
    frontier = set(net.species)

    for gen in range(1, max_generations + 1):
        current = list(net.species)
        new_species: set[str] = set()
        for rule, rxn in compiled:
            n = rxn.GetNumReactantTemplates()
            for combo in itertools.product(current, repeat=n):
                # at least one reactant must be new, otherwise already explored
                if not frontier.intersection(combo):
                    continue
                for r in _apply(rule, rxn, combo, max_carbons):
                    if r in seen:
                        continue
                    seen.add(r)
                    net.reactions.append(r)
                    for p in r.products:
                        if p not in net.species:
                            new_species.add(p)
        for s in new_species:
            net.species[s] = gen
        frontier = new_species
        if not frontier:
            break
    return net
