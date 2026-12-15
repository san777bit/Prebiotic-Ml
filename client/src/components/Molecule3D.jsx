import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import {
  animateWhileVisible, ballsAndSticks, fitDistance, paint, prefersStill, reachOf, rotatable, scene, withoutHydrogens,
} from '../lib/scene3d.js'
import { useTheme } from '../lib/theme.jsx'

const FOV = 32
const ZERO = new THREE.Vector3()

/**
 * One molecule as balls and sticks.
 * live: it turns slowly and can be dragged; otherwise it is a still picture.
 * assemble: the parts fly in once, as [[atom indices], ...].
 */
export function Molecule3D({ geometry, label, live = false, hydrogens = true, assemble, className = '' }) {
  const ref = useRef(null)
  const { theme } = useTheme()
  const [failed, setFailed] = useState(false)
  const shape = useMemo(() => (hydrogens ? geometry : withoutHydrogens(geometry)), [geometry, hydrogens])

  useEffect(() => {
    const canvas = ref.current
    const model = ballsAndSticks([shape], theme)
    const world = scene(model.group)
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 400)
    const radius = reachOf(shape)
    const turn = { x: 0.35, y: -0.45, held: false }
    const still = prefersStill()
    const parts = assemble && !still ? flight(assemble) : null
    let time = 0

    const draw = () => {
      model.group.rotation.set(turn.x, turn.y, 0)
      camera.position.z = fitDistance(radius, canvas, FOV)
      if (!paint(canvas, world, camera)) setFailed(true)
    }
    model.update(() => ({ offset: ZERO, scale: 1 }))
    draw()

    const stops = [() => model.dispose()]
    const resize = new ResizeObserver(draw)
    resize.observe(canvas)
    stops.push(() => resize.disconnect())
    if (live) {
      stops.push(rotatable(canvas, turn, still ? draw : undefined))
      if (!still) {
        stops.push(animateWhileVisible(canvas, (seconds) => {
          if (parts && time <= parts.duration) {
            time += seconds
            model.update((_, atom) => ({ offset: parts.offset(atom, time), scale: 1 }))
          }
          if (!turn.held) turn.y += seconds * 0.35
          draw()
        }))
      }
    }
    return () => stops.forEach((stop) => stop())
  }, [shape, theme, live, assemble])

  if (failed) return <p className={`molecule-fallback ${className}`}>{label}</p>
  return <canvas ref={ref} className={`molecule ${live ? 'live' : ''} ${className}`} role="img" aria-label={label} tabIndex={live ? 0 : undefined} />
}

/** Parts arrive one after another from different sides and slow down as they dock. */
function flight(parts) {
  const GAP = 0.45
  const LENGTH = 1.5
  const unit = new Map(parts.flatMap((atoms, k) => atoms.map((atom) => [atom, k])))
  const out = new THREE.Vector3()
  return {
    duration: GAP * parts.length + LENGTH,
    offset(atom, time) {
      const k = unit.get(atom) ?? 0
      const left = (1 - Math.min(1, Math.max(0, (time - GAP * k) / LENGTH))) ** 3
      const angle = 1.7 + k * 2.5
      return out.set(Math.cos(angle) * 14, Math.sin(angle) * 10, -30).multiplyScalar(left).clone()
    },
  }
}

/** Splits a sugar into its CH2O units: every carbon takes one oxygen. */
export function formaldehydeUnits({ atoms, bonds }) {
  const neighbours = (i) => bonds.filter(([a, b]) => a === i || b === i).map(([a, b]) => (a === i ? b : a))
  const oxygens = atoms.flatMap(([element], i) => (element === 'O' ? [i] : []))
  const units = new Map()
  // hydroxyl oxygens first: they have one carbon; the ring oxygen goes to the carbon that is left
  for (const o of oxygens.sort((a, b) => neighbours(a).length - neighbours(b).length)) {
    units.set(neighbours(o).find((c) => !units.has(c)), o)
  }
  return [...units].map(([c, o]) => [c, o])
}
