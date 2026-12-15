import { forceCollide, forceLink, forceManyBody, forceSimulation, forceX, forceY } from 'd3-force'
import { useMemo, useState } from 'react'
import { LENGTH_COLORS } from '../lib/chemistry.js'
import { useI18n } from '../lib/i18n.jsx'

const WIDTH = 1000
const HEIGHT = 560
const columnX = (carbons) => 80 + (carbons - 1) * 168

/** Species become nodes, each reaction becomes links from its reactants to its products. */
function buildGraph({ species, reactions }) {
  const nodes = species.map((s) => ({ ...s }))
  const food = new Set(species.filter((s) => s.kind === 'food').map((s) => s.id))
  const links = new Map()
  for (const reaction of reactions) {
    const side = (role) => reaction.species.filter((s) => s.role === role).map((s) => s.species_id)
    for (const source of side('reactant')) {
      for (const target of side('product')) {
        // formaldehyde takes part in almost every step; its links would hide everything else
        const viaFood = food.has(source) || food.has(target)
        if ((viaFood && reaction.rule !== 'cannizzaro') || source === target) continue
        links.set(`${source}-${target}`, { source, target })
      }
    }
  }
  // x is fixed by chain length, d3-force only spreads the nodes vertically
  const list = [...links.values()]
  forceSimulation(nodes)
    .force('x', forceX((n) => columnX(n.carbons)).strength(1))
    .force('y', forceY(HEIGHT / 2).strength(0.05))
    .force('charge', forceManyBody().strength(-260))
    .force('collide', forceCollide(30))
    .force('link', forceLink(list.map((l) => ({ ...l }))).id((n) => n.id).strength(0.03))
    .stop()
    .tick(300)
  // keep the order found by the simulation, but space each column evenly so nothing overlaps
  for (const carbons of [1, 2, 3, 4, 5, 6]) {
    const column = nodes.filter((n) => n.carbons === carbons).sort((a, b) => a.y - b.y)
    const gap = Math.min(110, (HEIGHT - 110) / Math.max(1, column.length - 1))
    column.forEach((n, i) => {
      n.x = columnX(carbons)
      n.y = HEIGHT / 2 + 10 + (i - (column.length - 1) / 2) * gap
    })
  }
  return { nodes, links: list, byId: new Map(nodes.map((n) => [n.id, n])) }
}

/** Curved line that stops at the edge of the target circle, so the arrow stays visible. */
function linkPath(a, b, radius) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const bend = dx === 0 ? 0.28 : 0.1
  const cx = (a.x + b.x) / 2 - dy * bend
  const cy = (a.y + b.y) / 2 + dx * bend
  const length = Math.hypot(b.x - cx, b.y - cy) || 1
  const gap = radius + 5
  return `M${a.x},${a.y} Q${cx},${cy} ${b.x - ((b.x - cx) / length) * gap},${b.y - ((b.y - cy) / length) * gap}`
}

/**
 * cycle: ids of the species of a highlighted cycle, in order.
 * concentrations: { SMILES: mol/L }; when given, circle area shows the amount.
 */
export function NetworkGraph({ network, cycle = [], concentrations, selectedId, onSelect }) {
  const { t, number } = useI18n()
  const graph = useMemo(() => buildGraph(network), [network])
  const [hovered, setHovered] = useState(null)
  const focus = hovered ?? selectedId

  const inCycle = new Set(cycle)
  const next = new Map(cycle.map((id, i) => [id, cycle[(i + 1) % cycle.length]]))
  const sugars = network.species.filter((s) => s.carbons > 1)
  const max = concentrations ? Math.max(...sugars.map((s) => concentrations[s.smiles] ?? 0), 1e-9) : 1
  const radius = (n) =>
    concentrations ? 4 + 18 * Math.sqrt(Math.min(1, (concentrations[n.smiles] ?? 0) / max)) : 13
  const label = (n) => (n.name.includes(' (') ? n.name.split(' (')[0] : n.name)

  return (
    <div className="vessel">
      <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="group" aria-label={t('networkAria')}>
        <defs>
          {[['arrow', 'var(--edge)'], ['arrow-hot', 'var(--hot)']].map(([id, color]) => (
            <marker key={id} id={id} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="7" markerHeight="7"
              markerUnits="userSpaceOnUse" orient="auto"><path d="M0,0 8,4 0,8Z" fill={color} /></marker>
          ))}
        </defs>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <text key={n} x={columnX(n)} y="26" className="column">C{n}</text>
        ))}
        {graph.links.map(({ source, target }) => {
          const hot = next.get(source) === target
          const near = focus === source || focus === target
          const faded = (cycle.length > 0 && !hot) || (focus && !near && !hot)
          return (
            <path key={`${source}-${target}`} className={`link ${hot ? 'hot' : ''} ${near ? 'near' : ''} ${faded ? 'faded' : ''}`}
              d={linkPath(graph.byId.get(source), graph.byId.get(target), radius(graph.byId.get(target)))}
              markerEnd={`url(#${hot || near ? 'arrow-hot' : 'arrow'})`} />
          )
        })}
        {graph.nodes.map((n) => (
          <g key={n.id} transform={`translate(${n.x},${n.y})`} role="button" tabIndex={0}
            aria-label={n.name} aria-pressed={selectedId === n.id}
            className={`node ${cycle.length && !inCycle.has(n.id) ? 'faded' : ''}`}
            onMouseEnter={() => setHovered(n.id)} onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(n.id)} onBlur={() => setHovered(null)}
            onClick={() => onSelect?.(n.id)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter' && e.key !== ' ') return
              e.preventDefault()
              onSelect?.(n.id)
            }}>
            <circle r="24" fill="transparent" />
            <circle r={radius(n)} fill={n.kind === 'food' ? 'var(--paper)' : LENGTH_COLORS[`C${n.carbons}`]}
              className={selectedId === n.id ? 'selected' : ''} />
            {(focus === n.id || inCycle.has(n.id) || (!n.name.includes('branched') && !cycle.length)) && (
              <text y={radius(n) + 15} className={focus === n.id ? 'strong' : ''}>
                {label(n)}
                {concentrations && focus === n.id && `, ${number((concentrations[n.smiles] ?? 0) * 1000, 2)} mM`}
              </text>
            )}
          </g>
        ))}
      </svg>
    </div>
  )
}
