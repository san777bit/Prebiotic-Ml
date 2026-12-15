"""The network builder: known prebiotic routes must appear, and atoms must never appear or vanish."""
from collections import Counter

import pytest
from rdkit import Chem

from prebiotic.autocat import find_autocatalytic_cycles
from prebiotic.builder import ALL_RULES, FAMILIES, build
from prebiotic.network import canon

HCHO, HCN, NH3, GLYCOLALDEHYDE = "C=O", "C#N", "N", "OCC=O"


def names(family):
    return [r.name for r in FAMILIES[family]]


def atoms(side):
    total = Counter()
    for smiles in side:
        for atom in Chem.AddHs(Chem.MolFromSmiles(smiles)).GetAtoms():
            total[atom.GetSymbol()] += 1
    return total


def test_every_rule_fires_and_conserves_atoms():
    built = build([HCHO, HCN, NH3, "C#CC#N", "NC#N"], [GLYCOLALDEHYDE], list(ALL_RULES), generations=2,
                  max_carbons=5, max_species=300)
    used = {r.rule for r in built.net.reactions}
    for reaction in built.net.reactions:
        assert atoms(reaction.reactants) == atoms(reaction.products), str(reaction)
    # these need products of later generations; their routes are tested below
    assert set(ALL_RULES) - used <= {"hcn_tetramer", "photoisomerization", "purine_closure", "deamination"}


@pytest.mark.parametrize("food, family, generations, target", [
    ([HCHO, HCN, NH3], "amino", 4, "NCC(=O)O"),            # glycine
    (["CC=O", HCN, NH3], "amino", 4, "CC(N)C(=O)O"),       # alanine
    ([HCN], "purine", 5, "Nc1ncnc2[nH]cnc12"),             # adenine, from HCN alone
    (["C#CC#N", "NC(N)=O"], "pyrimidine", 3, "O=c1cc[nH]c(=O)[nH]1"),  # uracil
    ([GLYCOLALDEHYDE, "NC#N"], "pyrimidine", 1, "Nc1ncco1"),           # 2-aminooxazole
])
def test_known_products(food, family, generations, target):
    rules = names(family) + (["strecker"] if family == "purine" else [])
    built = build(food, [], rules, generations=generations)
    assert canon(target) in built.net.species
    for reaction in built.net.reactions:
        assert atoms(reaction.reactants) == atoms(reaction.products), str(reaction)


def test_formose_needs_a_trace_of_sugar_and_then_amplifies_itself():
    empty = build([HCHO], [], names("sugar"))
    assert set(empty.net.species) == {HCHO, "O", "CO", "O=CO"}  # only the Cannizzaro sink works
    built = build([HCHO], [GLYCOLALDEHYDE], names("sugar"), generations=5, max_carbons=4)
    cycles = find_autocatalytic_cycles(built.net)
    assert any(GLYCOLALDEHYDE in {canon(s) for s in c.species} or canon(GLYCOLALDEHYDE) in c.species for c in cycles)


def test_strecker_chemistry_has_no_self_amplifying_cycle():
    built = build([HCHO, HCN, NH3], [], names("amino"), generations=4)
    assert find_autocatalytic_cycles(built.net) == []


def test_species_limit_is_reported():
    built = build([HCHO, HCN, NH3], [GLYCOLALDEHYDE], list(ALL_RULES), generations=4, max_species=30)
    assert built.truncated and len(built.net.species) <= 30
