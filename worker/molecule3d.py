"""3D coordinates of a molecule for the browser: RDKit distance geometry + MMFF94 relaxation."""
from __future__ import annotations

import numpy as np
from rdkit import Chem
from rdkit.Chem import AllChem
from rdkit.Chem.rdMolDescriptors import CalcMolFormula


def formula(smiles: str) -> str:
    return CalcMolFormula(Chem.MolFromSmiles(smiles))


def geometry(smiles: str) -> dict:
    """{'atoms': [[element, x, y, z]], 'bonds': [[i, j, order]]}, in angstroms, flat side to the viewer."""
    mol = Chem.AddHs(Chem.MolFromSmiles(smiles))
    if AllChem.EmbedMolecule(mol, randomSeed=7) != 0:
        raise ValueError(f"no 3D structure for {smiles}")
    if AllChem.MMFFHasAllMoleculeParams(mol):
        AllChem.MMFFOptimizeMolecule(mol, maxIters=1000)
    xyz = mol.GetConformer().GetPositions()
    xyz -= xyz.mean(0)
    if len(xyz) > 2:
        axes = np.linalg.svd(xyz)[2]  # principal axes: longest along x, thinnest along z
        axes[2] *= np.sign(np.linalg.det(axes))  # a rotation, not a mirror image (chirality!)
        xyz = xyz @ axes.T
    Chem.Kekulize(mol, clearAromaticFlags=True)
    return {
        "atoms": [[a.GetSymbol(), *(round(float(v), 2) for v in p)] for a, p in zip(mol.GetAtoms(), xyz)],
        "bonds": [[b.GetBeginAtomIdx(), b.GetEndAtomIdx(), int(b.GetBondTypeAsDouble())] for b in mol.GetBonds()],
    }
