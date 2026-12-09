from prebiotic.autocat import find_autocatalytic_cycles
from prebiotic.network import canon, generate

GA = canon("OCC=O")
BRESLOW = {canon(s) for s in [
    "OCC=O",            # glycolaldehyde
    "OCC(O)C=O",        # glyceraldehyde
    "OCC(=O)CO",        # dihydroxyacetone
    "OCC(=O)C(O)CO",    # erythrulose
    "OCC(O)C(O)C=O",    # aldotetrose
]}


def _net():
    return generate(["OCC=O"], ["C=O"], max_generations=6, max_carbons=6)


def test_generator_finds_core_sugars():
    net = _net()
    for s in BRESLOW | {canon("OCC(O)C(O)C(O)C=O")}:  # + aldopentose
        assert s in net.species


def test_breslow_cycle_is_found_without_hints():
    cycles = find_autocatalytic_cycles(_net(), max_len=6)
    assert any(set(c.species) == BRESLOW for c in cycles)


def test_no_autocatalysis_without_retro_aldol():
    from prebiotic.rules import RULES
    rules = [r for r in RULES if r.name != "retro_aldol"]
    net = generate(["OCC=O"], ["C=O"], max_generations=6, max_carbons=6, rules=rules)
    assert find_autocatalytic_cycles(net) == []
