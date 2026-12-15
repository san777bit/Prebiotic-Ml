"""Detection of autocatalytic cycles in a reaction network.

MVP heuristic, a simplified form of stoichiometric autocatalysis
(Blokhuis, Lacoste, Nghe, PNAS 2020):
1. build a species graph (A -> B if some reaction consumes A and produces B,
   food species are dropped);
2. enumerate simple cycles up to a length bound;
3. for each cycle take the reactions that realize its edges and solve an LP:
   is there a flux v >= 0 with net production > 0 of every cycle species,
   while every other non-food species is not consumed on net?
If yes, the cycle is autocatalytic: it multiplies itself fed only by food.
"""
from __future__ import annotations

from dataclasses import dataclass
from itertools import islice

import networkx as nx
import numpy as np
from scipy.optimize import linprog

from .network import Network, Reaction
from .rules import name_of


@dataclass
class AutocatalyticCycle:
    species: list[str]
    reactions: list[Reaction]
    flux: np.ndarray

    def describe(self) -> str:
        names = " -> ".join(name_of(s) for s in self.species)
        lines = [f"cycle: {names}"]
        for r, v in zip(self.reactions, self.flux):
            if v > 1e-9:
                lines.append(f"  {v:5.2f} x {r}")
        return "\n".join(lines)


def species_graph(net: Network) -> nx.DiGraph:
    g = nx.DiGraph()
    for i, r in enumerate(net.reactions):
        for a in set(r.reactants) - net.food:
            for b in set(r.products) - net.food:
                if a != b:
                    g.add_edge(a, b)
                    g.edges[a, b].setdefault("rxns", set()).add(i)
    return g


def _is_autocatalytic(net: Network, cycle: list[str], rxn_ids: list[int]):
    rxns = [net.reactions[i] for i in rxn_ids]
    involved = sorted({s for r in rxns for s in (*r.reactants, *r.products)} - net.food)
    idx = {s: k for k, s in enumerate(involved)}
    S = np.zeros((len(involved), len(rxns)))
    for j, r in enumerate(rxns):
        for s in r.reactants:
            if s in idx:
                S[idx[s], j] -= 1
        for s in r.products:
            if s in idx:
                S[idx[s], j] += 1
    in_cycle = np.array([s in set(cycle) for s in involved])
    # S_cycle v >= 1 ; S_other v >= 0  ->  -S v <= -b
    b = np.where(in_cycle, 1.0, 0.0)
    res = linprog(
        c=np.ones(len(rxns)),  # minimal total flux
        A_ub=-S, b_ub=-b,
        bounds=[(0, 100)] * len(rxns),
        method="highs",
    )
    return res.x if res.status == 0 else None


def find_autocatalytic_cycles(net: Network, max_len: int = 6,
                              max_candidates: int | None = None) -> list[AutocatalyticCycle]:
    """max_candidates bounds the work on large networks; None checks every loop."""
    g = species_graph(net)
    found: dict[frozenset[str], AutocatalyticCycle] = {}
    for cycle in islice(nx.simple_cycles(g, length_bound=max_len), max_candidates):
        key = frozenset(cycle)
        if key in found:
            continue
        edges = list(zip(cycle, cycle[1:] + cycle[:1]))
        rxn_ids = sorted({i for a, b in edges for i in g.edges[a, b]["rxns"]})
        flux = _is_autocatalytic(net, cycle, rxn_ids)
        if flux is not None:
            found[key] = AutocatalyticCycle(cycle, [net.reactions[i] for i in rxn_ids], flux)
    # keep minimal cycles: drop those that strictly contain another found one
    keys = sorted(found, key=len)
    minimal = [k for k in keys if not any(o < k for o in keys)]
    return [found[k] for k in minimal]
