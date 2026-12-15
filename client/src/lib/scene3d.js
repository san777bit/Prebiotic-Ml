// Everything that touches WebGL. Browsers allow only a few WebGL contexts per page, so one hidden
// renderer draws every molecule and the picture is copied into ordinary 2D canvases.
import * as THREE from 'three'

export const COLORS = {
  light: { C: '#4a525b', O: '#cf222e', N: '#0969da', S: '#d4a72c', P: '#e16f24', H: '#d8dee4', bond: '#8c959f' },
  dark: { C: '#c9d1d9', O: '#ff7b72', N: '#58a6ff', S: '#e3b341', P: '#f0883e', H: '#6e7681', bond: '#8b949e' },
}
const RADIUS = { H: 0.24, C: 0.4 }
const radiusOf = (element) => RADIUS[element] ?? 0.46
const UP = new THREE.Vector3(0, 1, 0)

export const scene = (group) => {
  const out = new THREE.Scene()
  const sun = new THREE.DirectionalLight(0xffffff, 2.6)
  sun.position.set(-4, 5, 6)
  out.add(group, new THREE.HemisphereLight(0xffffff, 0x444c56, 1.1), sun)
  return out
}

let renderer // created on first use; null when the browser has no WebGL
function getRenderer() {
  if (renderer === undefined) {
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true })
    } catch {
      renderer = null
    }
  }
  return renderer
}

/** Draws the scene into a 2D canvas of any size. Returns false without WebGL. */
export function paint(canvas, what, camera) {
  const gl = getRenderer()
  if (!gl) return false
  const ratio = Math.min(devicePixelRatio, 2)
  const width = Math.round(canvas.clientWidth * ratio)
  const height = Math.round(canvas.clientHeight * ratio)
  if (!width || !height) return true
  if (canvas.width !== width || canvas.height !== height) Object.assign(canvas, { width, height })
  const { width: w, height: h } = gl.domElement
  if (w < width || h < height) gl.setSize(Math.max(w, width), Math.max(h, height), false) // only ever grows
  const total = gl.domElement.height
  gl.setViewport(0, 0, width, height)
  gl.setScissor(0, 0, width, height)
  gl.setScissorTest(true)
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  gl.render(what, camera)
  const pen = canvas.getContext('2d')
  pen.clearRect(0, 0, width, height)
  pen.drawImage(gl.domElement, 0, total - height, width, height, 0, 0, width, height)
  return true
}

/** Camera distance at which a ball of this radius fits into the canvas. */
export function fitDistance(radius, canvas, fov) {
  const narrow = Math.max(1, canvas.clientHeight / Math.max(1, canvas.clientWidth))
  return (radius / Math.sin(((fov / 2) * Math.PI) / 180)) * narrow
}

/**
 * Balls and sticks for a list of molecules as three instanced meshes, so hundreds of atoms are cheap.
 * Returns { group, place(i, position, scale), radius } ; positions can change every frame.
 */
export function ballsAndSticks(molecules, theme, detail = 32) {
  const colors = COLORS[theme]
  const atoms = []
  const sticks = []
  molecules.forEach(({ atoms: list, bonds }, owner) => {
    const at = list.map(([, x, y, z]) => new THREE.Vector3(x, y, z))
    list.forEach(([element], i) => atoms.push({ owner, unit: i, at: at[i], element }))
    for (const [a, b, order] of bonds) {
      const along = at[b].clone().sub(at[a])
      const side = along.clone().cross(new THREE.Vector3(0, 0, 1))
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0)
      side.normalize().multiplyScalar(0.16)
      const shifts = { 1: [0], 2: [-0.7, 0.7], 3: [-1.2, 0, 1.2] }[order]
      for (const s of shifts) sticks.push({ owner, a, b, from: at[a], to: at[b], shift: side.clone().multiplyScalar(s), thick: order === 1 ? 0.13 : 0.075 })
    }
  })
  const material = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.05 })
  const balls = new THREE.InstancedMesh(new THREE.SphereGeometry(1, detail, Math.round(detail * 0.7)), material, Math.max(1, atoms.length))
  const rods = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 1, Math.round(detail / 2)), material, Math.max(1, sticks.length))
  balls.count = atoms.length
  rods.count = sticks.length
  balls.frustumCulled = rods.frustumCulled = false
  atoms.forEach((a, i) => balls.setColorAt(i, new THREE.Color(colors[a.element] ?? colors.C)))
  sticks.forEach((_, i) => rods.setColorAt(i, new THREE.Color(colors.bond)))

  const matrix = new THREE.Matrix4()
  const turn = new THREE.Quaternion()
  const size = new THREE.Vector3()
  const [p, q, d] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()]
  /** place(owner, atomUnit) -> { offset: Vector3, scale } */
  function update(place) {
    atoms.forEach((a, i) => {
      const { offset, scale } = place(a.owner, a.unit)
      p.copy(a.at).multiplyScalar(scale).add(offset)
      balls.setMatrixAt(i, matrix.compose(p, turn.identity(), size.setScalar(radiusOf(a.element) * scale)))
    })
    sticks.forEach((s, i) => {
      const one = place(s.owner, s.a)
      const two = place(s.owner, s.b)
      p.copy(s.from).add(s.shift).multiplyScalar(one.scale).add(one.offset)
      q.copy(s.to).add(s.shift).multiplyScalar(two.scale).add(two.offset)
      d.copy(q).sub(p)
      const length = d.length()
      // a bond longer than any real one joins parts that have not met yet
      const thick = length > 2.6 * one.scale ? 0 : s.thick * one.scale
      rods.setMatrixAt(i, matrix.compose(p.add(q).multiplyScalar(0.5), turn.setFromUnitVectors(UP, d.normalize()), size.set(thick, length, thick)))
    })
    balls.instanceMatrix.needsUpdate = rods.instanceMatrix.needsUpdate = true
  }
  const group = new THREE.Group()
  group.add(balls, rods)
  const dispose = () => {
    for (const mesh of [balls, rods]) {
      mesh.geometry.dispose()
      mesh.dispose()
    }
    material.dispose()
  }
  return { group, update, dispose }
}

export const reachOf = (geometry) =>
  Math.max(...geometry.atoms.map(([element, x, y, z]) => Math.hypot(x, y, z) + radiusOf(element)))

export function withoutHydrogens({ atoms, bonds }) {
  const index = new Map()
  atoms.forEach(([element], i) => element !== 'H' && index.set(i, index.size))
  return {
    atoms: atoms.filter(([element]) => element !== 'H'),
    bonds: bonds.filter(([a, b]) => index.has(a) && index.has(b)).map(([a, b, order]) => [index.get(a), index.get(b), order]),
  }
}

export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Runs draw(seconds) every frame, but only while the element is on the screen. Returns a stop function. */
export function animateWhileVisible(element, draw) {
  let frame = 0
  let before = 0
  const tick = (now) => {
    draw(before ? Math.min(0.1, (now - before) / 1000) : 0)
    before = now
    frame = requestAnimationFrame(tick)
  }
  const observer = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame)
    before = 0
    if (entry.isIntersecting) frame = requestAnimationFrame(tick)
  })
  observer.observe(element)
  return () => {
    observer.disconnect()
    cancelAnimationFrame(frame)
  }
}

/** Drag with a mouse or a finger, or use the arrow keys. turn = { x, y, held } is changed in place. */
export function rotatable(canvas, turn, onTurn = () => {}) {
  let last = null
  const move = (dx, dy) => {
    turn.y += dx * 0.01
    turn.x = Math.max(-1.5, Math.min(1.5, turn.x + dy * 0.01))
    onTurn()
  }
  const handlers = {
    pointerdown: (e) => {
      last = [e.clientX, e.clientY]
      turn.held = true
      canvas.setPointerCapture(e.pointerId)
    },
    pointermove: (e) => {
      if (!last) return
      move(e.clientX - last[0], e.clientY - last[1])
      last = [e.clientX, e.clientY]
    },
    pointerup: () => {
      last = null
      turn.held = false
    },
    keydown: (e) => {
      const step = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[e.key]
      if (!step) return
      e.preventDefault()
      move(...step)
    },
  }
  handlers.pointercancel = handlers.pointerup
  for (const [name, handler] of Object.entries(handlers)) canvas.addEventListener(name, handler)
  return () => {
    for (const [name, handler] of Object.entries(handlers)) canvas.removeEventListener(name, handler)
  }
}
