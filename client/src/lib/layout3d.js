const STEP = 11 // distance between generations
const ROUNDS = 260

/**
 * Positions for the 3D network. x follows the generation; molecules push each other away and linked
 * ones pull together. Deterministic: the same network always looks the same.
 * Water is left out: it takes part in so many steps that its links would hide the rest.
 */
export function layout({ species, reactions }) {
  const nodes = species.filter((s) => s.role !== 'water').map((s) => ({ species: s }))
  const index = new Map(nodes.map((n, i) => [n.species.smiles, i]))
  const pairs = new Map()
  for (const { reactants, products } of reactions) {
    for (const a of reactants) {
      for (const b of products) {
        if (a !== b && index.has(a) && index.has(b)) pairs.set(`${a}>${b}`, [index.get(a), index.get(b)])
      }
    }
  }
  const links = [...pairs.values()]
  const last = Math.max(...nodes.map((n) => n.species.generation))
  const goal = nodes.map((n) => (n.species.generation - last / 2) * STEP)
  // start on a spiral: even, without random numbers
  const at = nodes.map((_, i) => {
    const angle = i * 2.4
    const away = 2 + Math.sqrt(i) * 2
    return [goal[i], Math.cos(angle) * away, Math.sin(angle) * away]
  })

  for (let round = 0; round < ROUNDS; round++) {
    const heat = 0.9 * (1 - round / ROUNDS)
    const push = at.map(([x, y, z], i) => [(goal[i] - x) * 0.3, -y * 0.03, -z * 0.03])
    const act = (i, j, strength) => {
      for (let k = 0; k < 3; k++) {
        const f = (at[j][k] - at[i][k]) * strength
        push[i][k] += f
        push[j][k] -= f
      }
    }
    for (let i = 0; i < at.length; i++) {
      for (let j = i + 1; j < at.length; j++) {
        const far = Math.hypot(at[i][0] - at[j][0], at[i][1] - at[j][1], at[i][2] - at[j][2]) + 0.01
        act(i, j, -Math.min(0.5, 14 / far ** 3))
      }
    }
    for (const [i, j] of links) act(i, j, 0.012)
    at.forEach((p, i) => p.forEach((_, k) => (p[k] += push[i][k] * heat)))
  }
  const centre = [0, 1, 2].map((k) => at.reduce((sum, p) => sum + p[k], 0) / at.length)
  nodes.forEach((n, i) => (n.at = at[i].map((v, k) => v - centre[k])))
  // half sizes of the drawing: across (it may be turned around the vertical axis) and up
  const across = Math.max(4, ...nodes.map((n) => Math.hypot(n.at[0], n.at[2]))) + 2.5
  const up = Math.max(4, ...nodes.map((n) => Math.hypot(n.at[1], n.at[2] * 0.3))) + 3
  return { nodes, links, across, up }
}
