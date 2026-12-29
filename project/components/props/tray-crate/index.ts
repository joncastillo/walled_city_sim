import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'

// A shallow nailed softwood market tray: gapped floor and wall slats, corner blocks and a stencil.
// Metres. Origin at the middle of the floor's top face, so produce is heaped from y 0. The stencil faces -Z.
let woods: T.MeshStandardMaterial[] | undefined
function softwood() {
  return woods ??= [0, 1, 2].map(tone => {
    const r = random(71 + tone * 19)
    const map = canvasMap(512, 64, c => {
      c.fillStyle = ['#a88a62', '#977b58', '#8b7a62'][tone]
      c.fillRect(0, 0, 512, 64)
      const knots = Array.from({ length: 3 }, () => ({ x: 36 + r() * 440, y: 9 + r() * 46, radius: 3 + r() * 5 }))
      for (let i = 0; i < 70; i++) {
        const y = r() * 64, sway = r() * 6
        c.strokeStyle = i % 3 ? 'rgba(78,52,28,.42)' : 'rgba(224,200,158,.35)'
        c.lineWidth = .5 + r() * 1.6
        c.beginPath()
        for (let x = 0; x <= 512; x += 4) {
          let line = y + Math.sin(x / 90 + sway) * 2.2
          for (const knot of knots) {
            const dy = line - knot.y, dx = (x - knot.x) / knot.radius
            line += Math.sign(dy) * knot.radius * .85 * Math.exp(-dx * dx / 9 - dy * dy / 100)
          }
          c.lineTo(x, line)
        }
        c.stroke()
      }
      // Knots, sap stains, rubbed edges and the black that handling leaves.
      for (const { x, y, radius } of knots) {
        c.fillStyle = 'rgba(58,35,18,.75)'
        c.beginPath(); c.ellipse(x, y, radius, radius * .55, 0, 0, 7); c.fill()
      }
      for (let i = 0; i < 22; i++) {
        const x = r() * 512, y = r() * 64, size = 8 + r() * 36
        const blot = c.createRadialGradient(x, y, 0, x, y, size)
        blot.addColorStop(0, i % 4 ? 'rgba(48,34,20,.38)' : 'rgba(168,160,140,.45)')
        blot.addColorStop(1, 'rgba(60,44,28,0)')
        c.fillStyle = blot
        c.fillRect(x - size, y - size, size * 2, size * 2)
      }
      for (let i = 0; i < 900; i++) {
        c.fillStyle = i % 2 ? 'rgba(40,26,14,.3)' : 'rgba(236,218,180,.28)'
        c.fillRect(r() * 512, r() * 64, 1 + r() * 3, 1)
      }
    })
    return new T.MeshStandardMaterial({ color: '#d3c8b8', map, bumpMap: map, bumpScale: .6, roughness: .88, vertexColors: true })
  })
}

// A rough-sawn piece: edges that wander, one corner broken off now and then, dirt where hands take the ends and
// towards the foot, and a top edge rubbed pale. It only ever takes wood away, so nothing grows into a neighbour,
// and the underside stays flat on what carries it.
function sawn(parent: T.Object3D, at: [number, number, number], size: [number, number, number], material: T.Material, r: () => number) {
  const [w, h, d] = size
  const [long, broad, thin] = [0, 1, 2].sort((a, b) => size[b] - size[a])
  const parts = size.map((length, axis) => axis === long ? Math.max(3, Math.round(length / .022)) : 4)
  const geometry = new T.BoxGeometry(w, h, d, ...parts)
  const { position: p, normal, uv } = geometry.attributes
  const colour = new Float32Array(p.count * 3)
  const phase = r() * 6.3, chip = r() < .35 ? (r() < .5 ? -1 : 1) : 0
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], along = v[long]
    const end = T.MathUtils.smoothstep(Math.abs(along), size[long] / 2 - .045, size[long] / 2)
    // Leave a narrow bevel on the four long edges. Worn corners catch a strip of light.
    const bevel = .0009 + .00035 * Math.sin(phase + along * 57)
    const corner = Math.abs(v[broad]) > .49 * size[broad] && Math.abs(v[thin]) > .49 * size[thin]
    for (const axis of [broad, thin]) {
      const half = size[axis] / 2
      const inset = corner ? bevel * .6 : Math.abs(v[axis]) < half * .99 ? bevel * 2 : 0
      v[axis] = Math.sign(v[axis]) * (half - inset)
    }
    const across = v[broad] / size[broad]
    if (!(broad === 1 && across < 0)) {
      const wave = Math.sin(along * 83 + phase + Math.sign(across) * 1.5) * Math.sin(along * 37 + phase * 2)
      const broken = chip && across > 0 && along * chip > size[long] / 2 - .024
      v[broad] -= across * 2 * (.0017 * Math.max(0, wave) + (broken ? .0045 : 0))
    }
    p.setXYZ(i, v[0], v[1], v[2])
    // Keep the fibres lengthwise on narrow edges and uprights too.
    const face = [normal.getX(i), normal.getY(i), normal.getZ(i)].findIndex(n => Math.abs(n) > .5)
    const u = face === long ? broad : long, t = face === thin ? broad : thin
    uv.setXY(i, v[u] / .42 + phase, v[t] / .055 + phase * .7)
    const up = v[1] / h
    const wear = corner && up > 0 ? 1.22 : up < -.4 ? .82 : up > .4 ? 1.1 : 1
    const shade = (1 - .26 * end) * wear * (1 + .09 * Math.sin(along * 29 + phase) * Math.sin(v[1] * 140 + phase))
    colour.set([shade, shade * .99, shade * .97], i * 3)
  }
  geometry.setAttribute('color', new T.BufferAttribute(colour, 3))
  geometry.computeVertexNormals()
  const mesh = new T.Mesh(geometry, material)
  mesh.position.set(...at)
  parent.add(mesh)
  return mesh
}

const stencils = new Map<number, T.Material>()
function stencil(seed: number) {
  let made = stencils.get(seed % 3)
  if (made) return made
  const r = random(seed % 3 + 5)
  const map = canvasMap(256, 40, c => {
    c.fillStyle = ['#7a1e12f4', '#123624f4', '#1a1816ec'][seed % 3]
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = 'bold 28px "SignBrush","Noto Sans CJK TC",sans-serif'
    c.fillText(['\u65b0\u754c\u679c\u83dc', '\u5609\u5229\u679c\u6b04', '\u9999\u6e2f\u83dc\u7ad9'][seed % 3] + '  ' + (seed * 7 % 40 + 10), 128, 21)
    c.globalCompositeOperation = 'destination-out'
    for (let i = 0; i < 380; i++) c.fillRect(r() * 256, r() * 40, 1 + r() * 4, 1 + r() * 2)
  })
  stencils.set(seed % 3, made = new T.MeshLambertMaterial({ map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  return made
}

// Optional loose packing sits on the centre of the lower front slat, at its outer edge.
export function trayCrate(width: number, depth: number, seed: number, packing?: T.Object3D) {
  const g = new T.Group(), r = random(seed * 331 + 7), wood = softwood(), iron = aged('#4a3a2c')
  const pick = () => wood[Math.floor(r() * wood.length)]
  const slat = .011, post = .024, floor = .012
  // Floor slats run front to back, with gaps a finger wide.
  const gap = .007, boards = 5, across = (width - 2 * slat - .001 + gap) / boards
  for (let i = 0; i < boards; i++) {
    const x = (i - (boards - 1) / 2) * across
    sawn(g, [x, -floor / 2, (r() - .5) * .001], [across - gap, floor, depth - 2 * slat - .002], pick(), r)
  }
  const cornerX = width / 2 - slat - post / 2 - .0004, cornerZ = depth / 2 - slat - post / 2 - .0004
  for (const x of [-1, 1]) for (const z of [-1, 1])
    sawn(g, [x * cornerX, .0592, z * cornerZ], [post, .118, post], pick(), r)
  const nail = (x: number, y: number, z: number, dx: number, dz: number) =>
    rod(g, [x + dx * .0001, y, z + dz * .0001], [x + dx * .0022, y, z + dz * .0022], .0036, iron, 7)
  for (const [row, y] of [.014, .092].entries()) {
    for (const s of [-1, 1]) {
      // One front top slat in three has sprung at an end.
      const sprung = row === 1 && s === -1 && seed % 3 === 1
      const offset = (r() - .5) * .002, height = .04 + r() * .004
      const long = sawn(g, [offset, y - (sprung ? .006 : 0), s * (depth / 2 - slat / 2)], [width, height, slat], pick(), r)
      long.rotation.z = sprung ? -.04 : (r() - .5) * .018
      if (packing && !row && s === -1) {
        packing.position.set(0, height / 2, -slat / 2).applyQuaternion(long.quaternion).add(long.position)
        packing.rotation.z = long.rotation.z
        g.add(packing)
      }
      const endSize: [number, number, number] = [depth - 2 * slat - .0008, .04, slat]
      const end = sawn(g, [s * (width / 2 - slat / 2), y + (r() - .5) * .004, 0], endSize, pick(), r)
      end.rotation.y = Math.PI / 2
      for (const e of [-1, 1]) {
        const x = e * cornerX
        if (!(sprung && e === 1)) for (const dy of [-.009, .009]) nail(x, y + dy, s * (depth / 2), 0, s)
        nail(s * (width / 2), y, e * cornerZ, s, 0)
      }
    }
  }
  const mark = new T.Mesh(new T.PlaneGeometry(width * .68, .034), stencil(seed))
  mark.position.set(0, .014, -depth / 2 - .0008)
  mark.rotation.y = Math.PI
  g.add(mark)
  return g
}
