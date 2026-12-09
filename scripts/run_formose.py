"""Generate the formose network, find autocatalytic cycles, save a figure.

Usage: python scripts/run_formose.py [--gens 6] [--max-c 6]
"""
from __future__ import annotations

import argparse
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

import matplotlib.pyplot as plt  # noqa: E402
import networkx as nx  # noqa: E402

from prebiotic.autocat import find_autocatalytic_cycles, species_graph  # noqa: E402
from prebiotic.network import generate  # noqa: E402
from prebiotic.rules import name_of  # noqa: E402


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--gens", type=int, default=6)
    ap.add_argument("--max-c", type=int, default=6)
    ap.add_argument("--max-cycle", type=int, default=6)
    args = ap.parse_args()

    net = generate(["OCC=O"], ["C=O"], max_generations=args.gens, max_carbons=args.max_c)
    print(f"species: {len(net.species)}, reactions: {len(net.reactions)}")
    print("by rule:", dict(Counter(r.rule for r in net.reactions)))

    cycles = find_autocatalytic_cycles(net, max_len=args.max_cycle)
    # shortest cycles through glycolaldehyde first (Breslow cycle on top)
    ga = "O=CCO"
    cycles.sort(key=lambda c: (ga not in c.species, len(c.species)))
    print(f"\nminimal autocatalytic cycles: {len(cycles)}")
    for c in cycles:
        print(c.describe(), "\n")

    out = ROOT / "results"
    out.mkdir(exist_ok=True)
    nx.write_graphml(net.to_bipartite(), out / "formose_network.graphml")

    g = species_graph(net)
    highlight = set(cycles[0].species) if cycles else set()
    pos = nx.kamada_kawai_layout(g)
    fig, ax = plt.subplots(figsize=(12, 9))
    colors = ["#d62728" if n in highlight else "#9ecae1" for n in g]
    nx.draw_networkx_edges(g, pos, ax=ax, alpha=0.25, arrows=True, arrowsize=8)
    hl_edges = [(a, b) for a, b in g.edges if a in highlight and b in highlight]
    nx.draw_networkx_edges(g, pos, edgelist=hl_edges, ax=ax, edge_color="#d62728",
                           width=2.5, arrows=True, arrowsize=14)
    nx.draw_networkx_nodes(g, pos, node_color=colors, node_size=260, ax=ax)
    labels = {n: name_of(n) for n in g if name_of(n) != n}
    nx.draw_networkx_labels(g, pos, labels=labels, font_size=8, ax=ax)
    ax.set_title("Formose network (species graph). Red: autocatalytic cycle found by LP")
    ax.axis("off")
    fig.tight_layout()
    fig.savefig(out / "formose_network.png", dpi=150)
    print(f"saved: {out / 'formose_network.png'}, {out / 'formose_network.graphml'}")


if __name__ == "__main__":
    main()
