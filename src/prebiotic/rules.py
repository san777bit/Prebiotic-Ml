"""Reaction rules for formose chemistry as RDKit reaction SMARTS.

Simplifications (MVP):
- open-chain carbonyl forms only (no cyclic hemiacetals, no enol species);
- no stereochemistry (erythrose and threose collapse into one species);
- electrophile in aldol is an aldehyde only (ketones are weaker electrophiles).
"""
from __future__ import annotations

from dataclasses import dataclass

from rdkit import Chem
from rdkit.Chem import rdChemReactions


@dataclass(frozen=True)
class Rule:
    name: str
    smarts: str
    # class label used later to sample or predict rate constants
    kind: str

    def compile(self) -> rdChemReactions.ChemicalReaction:
        rxn = rdChemReactions.ReactionFromSmarts(self.smarts)
        rxn.Initialize()
        return rxn


# carbonyl carbon that is not an acid / ester
_CARBONYL = "[CX3;!$(C-[OX2]);!$(C-[NX3])]"
# aldehyde carbon (formaldehyde included)
_ALDEHYDE = "[CX3;H1,H2;!$(C-[OX2]);!$(C-[NX3])]"

RULES: list[Rule] = [
    # enolizable carbonyl (alpha C-H) adds to an aldehyde: C-C bond formation
    Rule(
        "aldol",
        f"[CX4;!H0:1]-{_CARBONYL[:-1]}:2]=[O:3].{_ALDEHYDE[:-1]}:4]=[O:5]"
        ">>[O:5]-[C:4]-[C:1]-[C:2]=[O:3]",
        "aldol",
    ),
    # reverse of aldol: beta-hydroxy carbonyl splits into two carbonyls
    Rule(
        "retro_aldol",
        f"[OX2;H1:5]-[CX4:4]-[CX4:1]-{_CARBONYL[:-1]}:2]=[O:3]"
        ">>[C:4]=[O:5].[C:1]-[C:2]=[O:3]",
        "retro_aldol",
    ),
    # Lobry de Bruyn - van Ekenstein: alpha-hydroxy carbonyl isomerization via
    # enediol, works in both directions (aldose <-> ketose)
    Rule(
        "isomerization",
        f"[OX2;H1:4]-[CX4;!H0:1]-{_CARBONYL[:-1]}:2]=[O:3]"
        ">>[O:4]=[C:1]-[C:2]-[O:3]",
        "isomerization",
    ),
    # crossed Cannizzaro with formaldehyde as hydride donor: a sink for HCHO
    Rule(
        "cannizzaro",
        "[CH2:1]=[O:2].[CH2:3]=[O:4]>>[CH3:1]-[OH1:2].[CH1:3](=[O:4])-[OH1]",
        "cannizzaro",
    ),
]

KNOWN_NAMES: dict[str, str] = {}


def _register(smiles: str, name: str) -> None:
    KNOWN_NAMES[Chem.MolToSmiles(Chem.MolFromSmiles(smiles))] = name


for _smi, _name in [
    ("C=O", "formaldehyde"),
    ("OCC=O", "glycolaldehyde"),
    ("OCC(O)C=O", "glyceraldehyde"),
    ("OCC(=O)CO", "dihydroxyacetone"),
    ("OCC(O)C(O)C=O", "aldotetrose"),
    ("OCC(=O)C(O)CO", "erythrulose"),
    ("OCC(O)C(O)C(O)C=O", "aldopentose (ribose etc.)"),
    ("OCC(=O)C(O)C(O)CO", "ketopentose (ribulose etc.)"),
    ("OCC(O)C(O)C(O)C(O)C=O", "aldohexose (glucose etc.)"),
    ("OCC(=O)C(O)C(O)C(O)CO", "ketohexose (fructose etc.)"),
    ("CO", "methanol"),
    ("O=CO", "formic acid"),
]:
    _register(_smi, _name)


def name_of(smiles: str) -> str:
    return KNOWN_NAMES.get(smiles, smiles)
