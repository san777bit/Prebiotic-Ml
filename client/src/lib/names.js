const SUBSCRIPT = '₀₁₂₃₄₅₆₇₈₉'
export const prettyFormula = (formula) => formula.replace(/\d/g, (d) => SUBSCRIPT[d])

/** Map SMILES -> name. Molecules that are not in the atlas get their formula and a letter. */
export function nameMap(species, molecules, lang) {
  const known = new Map(molecules.map((m) => [m.smiles, m[`name_${lang}`]]))
  const unnamed = species.filter((s) => !known.has(s.smiles))
  const total = group(unnamed)
  const names = new Map()
  for (const s of species) {
    const twins = total.get(s.formula)
    const letter = twins?.length > 1 ? ` ${String.fromCharCode(97 + (twins.indexOf(s) % 26))}${twins.indexOf(s) > 25 ? Math.floor(twins.indexOf(s) / 26) : ''}` : ''
    names.set(s.smiles, known.get(s.smiles) ?? prettyFormula(s.formula) + letter)
  }
  return names
}

function group(list) {
  const out = new Map()
  for (const s of list) out.set(s.formula, [...(out.get(s.formula) ?? []), s])
  return out
}
