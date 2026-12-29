import * as T from 'three'
import { scatterPeelings } from './ginger-peelings'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import type { restingPlace } from './resting'

let finishes: ReturnType<typeof paintFinishes> | undefined
function paintFinishes() {
  const r = random(5501)
  // Buff papery skin: ring scars across the root, peeled patches and earth caught in them.
  const skin = canvasMap(256, 256, c => {
    c.fillStyle = '#c6a266'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 3 ? '#a9804648' : '#ead29a60'
      c.beginPath(); c.ellipse(r() * 256, r() * 256, 3 + r() * 24, 2 + r() * 10, 0, 0, 7); c.fill()
    }
    for (let y = 18; y < 256; y += 34 + r() * 22) {
      c.strokeStyle = '#6e4a24c0'; c.lineWidth = 1 + r() * 2.5
      c.beginPath()
      for (let x = 0; x <= 256; x += 16) c.lineTo(x, y + (r() - .5) * 7)
      c.stroke()
      c.strokeStyle = '#efdcae90'; c.lineWidth = 1.2
      c.beginPath()
      for (let x = 0; x <= 256; x += 16) c.lineTo(x, y + 3 + (r() - .5) * 6)
      c.stroke()
    }
    for (let i = 0; i < 1500; i++) {
      c.fillStyle = `rgba(78,52,28,${.2 + r() * .5})`
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2.5, 1 + r() * 1.5)
    }
  })
  // The broken face: moist pale flesh, the ring of the core, fibre ends and a browning skin edge.
  const flesh = canvasMap(128, 128, c => {
    c.fillStyle = '#d9c067'
    c.fillRect(0, 0, 128, 128)
    const pale = c.createRadialGradient(60, 66, 4, 64, 64, 62)
    pale.addColorStop(0, '#ecdc92'); pale.addColorStop(.7, '#e2cb74'); pale.addColorStop(1, '#b7974c')
    c.fillStyle = pale
    c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill()
    c.strokeStyle = '#a98a3cb0'; c.lineWidth = 3
    c.beginPath(); c.ellipse(62, 66, 38, 33, .4, 0, 7); c.stroke()
    for (let i = 0; i < 520; i++) {
      const a = r() * 6.3, d = Math.sqrt(r()) * 58
      c.fillStyle = i % 3 ? '#9a7c3480' : '#fbf1bd90'
      c.fillRect(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 1 + r() * 2, 1 + r() * 2)
    }
    c.strokeStyle = '#86602cd0'; c.lineWidth = 5
    c.beginPath(); c.arc(64, 64, 62, 0, 7); c.stroke()
  })
  const wood = canvasMap(128, 32, c => {
    c.fillStyle = '#6b4526'
    c.fillRect(0, 0, 128, 32)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = i % 3 ? '#32200f80' : '#a8784660'
      c.fillRect(r() * 128, r() * 32, 10 + r() * 50, .7 + r())
    }
  })
  const steel = canvasMap(128, 64, c => {
    c.fillStyle = '#8f9290'
    c.fillRect(0, 0, 128, 64)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 2 ? '#d8dad430' : '#40423e40'
      c.fillRect(r() * 128, r() * 64, 4 + r() * 30, .6)
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(96,54,28,${.2 + r() * .5})`
      c.beginPath(); c.arc(r() * 128, r() * r() * 64, .5 + r() * 2.5, 0, 7); c.fill()
    }
  })
  return {
    skin: new T.MeshStandardMaterial({ map: skin, bumpMap: skin, bumpScale: 1.4, roughness: .82 }),
    flesh: new T.MeshStandardMaterial({ map: flesh, bumpMap: flesh, bumpScale: .5, roughness: .45 }),
    wood: new T.MeshStandardMaterial({ map: wood, bumpMap: wood, bumpScale: .5, roughness: .6 }),
    steel: new T.MeshStandardMaterial({ map: steel, roughness: .38, metalness: .75 }),
    earth: new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
    flake: new T.MeshStandardMaterial({ map: skin, vertexColors: true, roughness: .9, side: T.DoubleSide }),
  }
}

// A broken-off thumb of ginger lying on its side, the break towards +x and tipped up to show.
function knob(seed: number) {
  const r = random(seed), rows = 20, sides = 28, long = .03 + r() * .008, thick = .0105 + r() * .002
  const phase = r() * 6.3
  const ring = (t: number, a: number) => {
    // Swollen between the ring scars, blunt at the growing tip.
    const full = t < .65 ? 1 : Math.sqrt(Math.max(0, 1 - ((t - .65) / .35) ** 2))
    const lumps = 1 + .13 * Math.sin(a * 2 + t * 7 + phase) + .09 * Math.sin(a * 3 - t * 11) - .08 * Math.max(0, Math.sin(t * 17 + phase)) ** 6
    // A side bud.
    const bud = .65 * Math.exp(-((t - .55) ** 2) / .012 - (1 - Math.cos(a - .5)) / .12)
    const wide = thick * full * (lumps + bud)
    // A torn lip and a slight crook through the length of the root.
    const lip = .00055 * Math.sin(5 * a + phase) + .0003 * Math.cos(9 * a)
    const crook = .002 * Math.sin(t * Math.PI)
    return new T.Vector3((.5 - t) * long + lip * (1 - t) ** 8, Math.sin(a) * wide * .82, Math.cos(a) * wide + crook)
  }
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= sides; i++) {
    position.push(...ring(j / rows, i / sides * Math.PI * 2).toArray())
    uv.push(i / sides, j / rows * .55 + phase / 7)
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < sides; i++) {
    const a = j * (sides + 1) + i, b = a + sides + 1
    index.push(a, a + 1, b)
    if (j < rows - 1) index.push(a + 1, b + 1, b)
  }
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.setIndex(index)
  body.computeVertexNormals()
  // The UV seam and the single growing tip share normals across their duplicate vertices.
  const normals = body.attributes.normal
  for (let j = 0; j < rows; j++) {
    const start = j * (sides + 1), end = start + sides
    const n = new T.Vector3().fromBufferAttribute(normals, start)
    n.add(new T.Vector3().fromBufferAttribute(normals, end)).normalize()
    for (const k of [start, end]) normals.setXYZ(k, n.x, n.y, n.z)
  }
  for (let k = rows * (sides + 1); k < normals.count; k++) normals.setXYZ(k, -1, 0, 0)

  // The softer core sits slightly below the ragged outer fibres. Share the exact rim with the skin.
  const face: number[] = [long / 2 - .0006, 0, 0], faceUv: number[] = [.5, .5], faceIndex: number[] = []
  for (const scale of [.32, .64, .89, 1]) {
    const start = face.length / 3
    for (let i = 0; i < sides; i++) {
      const a = i / sides * Math.PI * 2, edge = ring(0, a)
      const depth = scale === 1 ? 0 : (1 - scale) * .0006 + (r() - .5) * .00055
      face.push(edge.x - depth, edge.y * scale, edge.z * scale)
      faceUv.push(.5 + Math.cos(a) * .49 * scale, .5 + Math.sin(a) * .49 * scale)
      const k = start + i, next = start + (i + 1) % sides
      if (start === 1) faceIndex.push(0, next, k)
      else faceIndex.push(k - sides, next - sides, k, k, next - sides, next)
    }
  }
  const cut = new T.BufferGeometry()
  cut.setAttribute('position', new T.Float32BufferAttribute(face, 3))
  cut.setAttribute('uv', new T.Float32BufferAttribute(faceUv, 2))
  cut.setIndex(faceIndex)
  cut.computeVertexNormals()
  return { body, cut }
}

// A small kitchen knife lying flat: handle towards -x, a single-edged blade with its point towards +x.
function knife() {
  const { wood, steel } = finishes!, g = new T.Group()
  const slab = (outline: [number, number][], depth: number, bevel: number, material: T.Material) => {
    const shape = new T.Shape(outline.map(([u, v]) => new T.Vector2(u, v)))
    const made = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2 })
    made.rotateX(-Math.PI / 2)
    const p = made.attributes.position, uv = made.attributes.uv
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / .045, p.getZ(i) / .016)
    const mesh = new T.Mesh(made, material)
    g.add(mesh)
    return mesh
  }
  slab([[-.04, -.0045], [-.036, -.0062], [-.004, -.0052], [0, -.0046], [0, .0046], [-.004, .0054], [-.036, .0052], [-.04, .003]], .005, .0012, wood)
  slab([[.00155, -.0052], [.03, -.0058], [.044, -.0015], [.046, .0036], [.00155, .0042]], .0007, .00025, steel).position.y = .0024
  for (const x of [-.029, -.012]) {
    const rivet = new T.Mesh(new T.CylinderGeometry(.0016, .0016, .0006, 10), steel)
    rivet.position.set(x, .00655, 0)
    g.add(rivet)
  }
  return g
}

// Three knobs broken off to sell small and the paring knife. `at` is the middle of
// the sieve's underside, `floor` the top of its weave above that and `bed` what keeps each piece on top of it.
export function cutGinger(g: T.Group, at: T.Vector3, floor: number, bed: ReturnType<typeof restingPlace>) {
  const { skin, flesh } = finishes ??= paintFinishes()
  const blade = knife()
  blade.position.set(at.x - .012, at.y, at.z - .068)
  blade.rotation.y = -.2
  g.add(blade)
  bed.lay(blade)
  // Turned so each break faces the walker, at -z.
  for (const [dx, dz, turn, seed] of [[.058, -.036, 2.45, 41], [.07, .006, 3.05, 87], [.011, -.031, 1.95, 133]]) {
    const { body, cut } = knob(seed), piece = new T.Group()
    piece.add(new T.Mesh(body, skin), new T.Mesh(cut, flesh))
    piece.position.set(at.x + dx, at.y, at.z + dz)
    piece.rotation.set(0, turn, .4, 'YZX')
    g.add(piece)
    bed.lay(piece)
  }
}

// Dried earth and flakes of shed skin, only where the weave is bare. Call once everything has been laid.
export function gingerLitter(g: T.Group, at: T.Vector3, floor: number, bed: ReturnType<typeof restingPlace>) {
  scatterPeelings(g, at, floor, bed, finishes ??= paintFinishes())
}
