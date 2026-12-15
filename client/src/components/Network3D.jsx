import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { useI18n } from '../lib/i18n.jsx'
import { layout } from '../lib/layout3d.js'
import { animateWhileVisible, ballsAndSticks, paint, prefersStill, reachOf, rotatable, scene } from '../lib/scene3d.js'
import { useTheme } from '../lib/theme.jsx'

const FOV = 35
const LINES = {
  light: { line: '#afb8c1', hot: '#cf222e', near: '#1f2328' },
  dark: { line: '#3d444d', hot: '#ff7b72', near: '#f0f6fc' },
}

/**
 * Network whose nodes are the molecules themselves. Left to right: the step at which they appear.
 * names: Map SMILES -> text. cycle: SMILES in order.
 */
export function Network3D({ result, names, cycle = null, selected = null, onSelect, className = '' }) {
  const { t } = useI18n()
  const { theme } = useTheme()
  const canvasRef = useRef(null)
  const labelsRef = useRef(null)
  const [zoom, setZoom] = useState(1)
  const graph = useMemo(() => layout(result), [result])
  // the drawing loop reads the newest values from here, so React does not rebuild the scene for them
  const state = useRef({})
  state.current = { cycle, selected, zoom, onSelect, redraw: state.current.redraw }

  useEffect(() => {
    const canvas = canvasRef.current
    const { nodes, links, across, up: high } = graph
    const model = ballsAndSticks(nodes.map((n) => n.species), theme, 16)
    const offsets = nodes.map((n) => new THREE.Vector3(...n.at))
    // larger molecules are drawn a little smaller, so that they do not cover their neighbours
    const scales = nodes.map((n) => Math.min(1, 2.4 / reachOf(n.species)))
    model.update((owner) => ({ offset: offsets[owner], scale: scales[owner] }))
    const world = scene(model.group)

    const colors = LINES[theme]
    const lineMesh = (pairs, color) => {
      const points = pairs.flatMap(([a, b]) => [offsets[a], offsets[b]])
      return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color }))
    }
    model.group.add(lineMesh(links, colors.line))
    let marks = new THREE.Group()
    model.group.add(marks)
    let marked = ''
    /** Arrows for the chosen cycle, or for every link of the chosen molecule. */
    function mark() {
      const now = state.current
      const key = `${now.cycle?.join()}|${now.selected}`
      if (key === marked) return
      marked = key
      marks.traverse((o) => (o.geometry?.dispose(), o.material?.dispose()))
      model.group.remove(marks)
      marks = new THREE.Group()
      const at = (smiles) => nodes.findIndex((n) => n.species.smiles === smiles)
      const pairs = now.cycle
        ? now.cycle.map((s, i) => [at(s), at(now.cycle[(i + 1) % now.cycle.length])])
        : links.filter((pair) => pair.includes(at(now.selected)))
      for (const [a, b] of pairs) {
        const way = offsets[b].clone().sub(offsets[a])
        const length = way.length()
        way.normalize()
        marks.add(new THREE.ArrowHelper(way, offsets[a].clone().addScaledVector(way, 1.3), Math.max(0.5, length - 2.6),
          now.cycle ? colors.hot : colors.near, 0.9, 0.5))
      }
      model.group.add(marks)
    }

    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 2000)
    const turn = { x: 0.2, y: 0, held: false }
    const still = prefersStill()
    let touched = false
    let time = 0
    const point = new THREE.Vector3()
    const onScreen = (i) => {
      point.copy(offsets[i]).applyMatrix4(model.group.matrixWorld)
      const depth = point.distanceTo(camera.position)
      point.project(camera)
      return { x: ((point.x + 1) / 2) * canvas.clientWidth, y: ((1 - point.y) / 2) * canvas.clientHeight, depth }
    }
    function draw() {
      mark()
      const sway = still || touched ? 0 : Math.sin(time * 0.35) * 0.35
      model.group.rotation.set(turn.x, turn.y + sway, 0)
      const tangent = Math.tan(((FOV / 2) * Math.PI) / 180)
      const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight)
      camera.position.z = (Math.max(high / tangent, across / (tangent * aspect)) + across * 0.25) / state.current.zoom
      paint(canvas, world, camera)
      const { cycle: ring, selected: chosen } = state.current
      for (const [i, label] of [...labelsRef.current.children].entries()) {
        const { species } = nodes[i]
        const shown = species.smiles === chosen || (ring ? ring.includes(species.smiles) : species.role !== 'product' || nodes.length <= 18)
        label.hidden = !shown
        if (!shown) continue
        const { x, y } = onScreen(i)
        label.style.transform = `translate(${x}px, ${y + 18}px) translateX(-50%)`
        label.className = species.smiles === chosen ? 'strong' : ''
      }
    }
    draw()
    state.current.redraw = draw

    let pressed = null
    const down = (e) => (pressed = [e.clientX, e.clientY])
    const up = (e) => {
      if (!pressed || Math.hypot(e.clientX - pressed[0], e.clientY - pressed[1]) > 5) return // it was a drag
      const box = canvas.getBoundingClientRect()
      const hits = nodes
        .map((n, i) => ({ n, ...onScreen(i) }))
        .filter((h) => Math.hypot(h.x - (e.clientX - box.left), h.y - (e.clientY - box.top)) < 26)
        .sort((a, b) => a.depth - b.depth)
      state.current.onSelect?.(hits[0]?.n.species.smiles ?? null)
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointerup', up)
    const resize = new ResizeObserver(draw)
    resize.observe(canvas)
    const stops = [
      rotatable(canvas, turn, () => {
        touched = true
        if (still) draw()
      }),
      () => resize.disconnect(),
      () => canvas.removeEventListener('pointerdown', down),
      () => canvas.removeEventListener('pointerup', up),
      () => model.dispose(),
    ]
    if (!still) {
      stops.push(animateWhileVisible(canvas, (seconds) => {
        time += seconds
        draw()
      }))
    }
    return () => stops.forEach((stop) => stop())
  }, [graph, theme])

  useEffect(() => {
    state.current.redraw?.()
  }, [cycle, selected, zoom, names])

  return (
    <div className={`network3d ${className}`}>
      <canvas ref={canvasRef} tabIndex={0} role="img" aria-label={t('network3dAria')} />
      <div className="network3d-labels" ref={labelsRef} aria-hidden="true">
        {graph.nodes.map((n) => <span key={n.species.smiles} hidden>{names.get(n.species.smiles)}</span>)}
      </div>
      <div className="network3d-zoom">
        <button type="button" aria-label={t('zoomIn')} onClick={() => setZoom((z) => Math.min(4, z * 1.3))}>+</button>
        <button type="button" aria-label={t('zoomOut')} onClick={() => setZoom((z) => Math.max(0.5, z / 1.3))}>−</button>
      </div>
    </div>
  )
}
