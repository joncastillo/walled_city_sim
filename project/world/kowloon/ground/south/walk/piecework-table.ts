import * as T from 'three'
import { random, rod } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'
import { honeyCarton } from '../../../../../components/props/honey-carton'
import { squareTin } from '../../../../../components/props/biscuit-tin'
import { markMaterial } from '../../kwong-ming/object-wear'
import { workTable } from './work-table'

// goods-9: the wrapping table. Sugared red pieces in an enamel tray, twisted into printed papers and bagged.
// The group stands on y = 0, faces +z and keeps within 0.34 m behind its middle, where the wall is.

type Put = (geometry: T.BufferGeometry, material: T.Material, x?: number, y?: number, z?: number) => T.Mesh
const putter = (g: T.Object3D): Put => (geometry, material, x = 0, y = 0, z = 0) => {
  const m = new T.Mesh(geometry, material)
  m.position.set(x, y, z)
  m.castShadow = m.receiveShadow = true
  g.add(m)
  return m
}

// A small printed or stained sheet: a base colour, blotches, then whatever is painted over.
function sheet(base: string, seed: number, stain: string, over?: (c: CanvasRenderingContext2D, r: () => number) => void) {
  return canvasMap(128, 128, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 90; i++) {
      c.fillStyle = `rgba(${stain},${.04 + r() * .12})`
      c.beginPath(); c.arc(r() * 128, r() * 128, 1 + r() ** 3 * 16, 0, 7); c.fill()
    }
    over?.(c, r)
  })
}

// Half a wrapper in mm, from the centre out. Each section gives length, thickness radius,
// fan radius and turn. Bunch the paper before opening the fan, so the neck stays narrow.
const sections = [
  [0, 8.6, 8, 0], [6, 8.3, 7.7, .04], [10, 7.2, 6.8, .15], [13, 5, 4.8, .43],
  [15, 2.7, 2.8, .78], [16.5, 2, 2.2, 1], [19, 1.6, 4.7, 1.26],
  [24, .95, 7.6, 1.44], [29, .46, 9.5, 1.57],
]

function twistShape() {
  const sides = 24, half = sections.length - 1
  const g = new T.CylinderGeometry(1, 1, 2, sides, half * 2, true)
  const p = g.attributes.position, uv = g.attributes.uv
  for (let row = -half; row <= half; row++) {
    const sign = Math.sign(row), [length, thin, wide, turn] = sections[Math.abs(row)]
    const flare = Math.max(0, (length - 16.5) / 12.5)
    const angle = sign * (turn - 1.57 * flare)
    for (let i = 0; i <= sides; i++) {
      const a = i * Math.PI * 2 / sides, across = Math.cos(a)
      // Both faces follow the same ripples. Keep a positive gap even at the cut edge.
      const pleat = Math.sin(7 * across + sign * .7 + flare * .5)
      const gather = 1 + (.035 + .09 * Math.sin(turn * 2)) * Math.sin(5 * a + sign * turn)
      const y = -thin * Math.sin(a) * gather + flare * (1.35 * pleat + .7 * across)
      const z = wide * across * (1 + (gather - 1) * (1 - flare))
      const x = sign * (length + flare ** 2 * (1.1 * across + .65 * pleat))
      const k = (half - row) * (sides + 1) + i
      p.setXYZ(k, x / 1000, (y * Math.cos(angle) - z * Math.sin(angle)) / 1000,
        (y * Math.sin(angle) + z * Math.cos(angle)) / 1000)
      uv.setY(k, .5 + x / 62)
    }
  }
  g.computeVertexNormals()
  const n = g.attributes.normal, seam = new T.Vector3(), other = new T.Vector3()
  for (let k = 0; k < p.count; k += sides + 1) {
    seam.fromBufferAttribute(n, k).add(other.fromBufferAttribute(n, k + sides)).normalize()
    for (const i of [k, k + sides]) n.setXYZ(i, seam.x, seam.y, seam.z)
  }
  return g
}

// A dried plum: a squashed ball drawn into wrinkles. Smooth normals, so it reads as skin and not as cut stone.
function plumShape(size: number, seed: number) {
  const g = new T.SphereGeometry(size, 11, 8), at = g.attributes.position, p = new T.Vector3(), r = random(seed)
  const a = r() * 6, b = r() * 6
  for (let i = 0; i < at.count; i++) {
    p.fromBufferAttribute(at, i)
    const n = p.clone().normalize()
    p.multiplyScalar(1 + .13 * Math.sin(n.x * 5 + a) * Math.sin(n.y * 6 + b) + .09 * Math.sin((n.z - n.x) * 11 + b) * Math.sin(n.y * 8 + a))
    at.setXYZ(i, p.x * 1.18, p.y * .72, p.z * .92)
  }
  g.computeVertexNormals()
  return g
}

function scattered(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, count: number, tints: string[], r: () => number, place: (at: T.Object3D, i: number) => void) {
  const m = new T.InstancedMesh(geometry, material, count), at = new T.Object3D(), tint = new T.Color()
  for (let i = 0; i < count; i++) {
    at.rotation.set(0, 0, 0); at.scale.setScalar(1)
    place(at, i)
    at.updateMatrix()
    m.setMatrixAt(i, at.matrix)
    m.setColorAt(i, tint.set(tints[Math.floor(r() * tints.length)]))
  }
  m.castShadow = m.receiveShadow = true
  m.computeBoundingSphere()
  g.add(m)
  return m
}

// The outline of a rounded rectangle, w by d, going round once.
function outline(w: number, d: number, corner: number) {
  const points: [number, number][] = []
  for (let q = 0; q < 4; q++) {
    const cx = (q === 0 || q === 3 ? 1 : -1) * (w / 2 - corner), cz = (q < 2 ? 1 : -1) * (d / 2 - corner)
    for (let i = 0; i <= 6; i++) {
      const a = (q + i / 6) * Math.PI / 2
      points.push([cx + Math.cos(a) * corner, cz + Math.sin(a) * corner])
    }
  }
  return points
}

// A pressed tray in one skin: foot, flared side, rolled lip and floor. Its floor lies 5 mm up.
function pressedTray(put: Put, w: number, d: number, finish: T.Material, lip: T.Material, x: number, y: number, z: number, turn: number) {
  const profile = [[.016, 0], [.01, .002], [.001, .028], [-.003, .032], [0, .035], [.005, .033], [.013, .009], [.02, .005]]
  const rings = profile.map(([inset, up]) => outline(w - inset * 2, d - inset * 2, Math.max(.006, .028 - inset)).map(([px, pz]) => [px, up, pz]))
  const points: number[] = [], uv: number[] = [], index: number[] = [], n = rings[0].length
  for (const ring of rings) for (const [px, py, pz] of ring) { points.push(px, py, pz); uv.push(px / w + .5 + py * 2, pz / d + .5) }
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++) {
    const a = k * n + i, b = k * n + (i + 1) % n
    index.push(a, a + n, b, b, a + n, b + n)
  }
  // Close the floor and the underside.
  for (const [ring, up, flip] of [[rings.length - 1, .005, false], [0, 0, true]] as const) {
    const middle = points.length / 3
    points.push(0, up, 0); uv.push(.5, .5)
    for (let i = 0; i < n; i++) {
      const a = ring * n + i, b = ring * n + (i + 1) % n
      index.push(middle, ...(flip ? [a, b] : [b, a]))
    }
  }
  const skin = new T.BufferGeometry()
  skin.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  skin.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  skin.setIndex(index)
  skin.computeVertexNormals()
  const tray = put(skin, finish, x, y, z)
  tray.rotation.y = turn
  const edge = new T.CatmullRomCurve3(rings[4].map(([px, py, pz]) => new T.Vector3(px, py, pz)), true)
  put(new T.TubeGeometry(edge, 120, .0024, 6, true), lip, x, y, z).rotation.y = turn
}

// Loose clear film: a rounded form pulled into sharp little folds.
function crease(geometry: T.BufferGeometry, depth: number, seed: number) {
  const p = geometry.attributes.position, v = new T.Vector3(), r = random(seed), a = r() * 6
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const turn = Math.atan2(v.z, v.x)
    const fold = 1 + depth * (Math.sin(turn * 7 + v.y * 90 + a) * Math.sin(turn * 3 - v.y * 140) + .5 * Math.sin(turn * 13 + v.y * 60 + a))
    p.setXYZ(i, v.x * fold, v.y, v.z * fold)
  }
  geometry.computeVertexNormals()
  return geometry
}

function scissors(put: Put, x: number, y: number, z: number, turn: number) {
  const steel = new T.MeshStandardMaterial({ color: '#8f918a', roughness: .34, metalness: .85 })
  const japan = new T.MeshStandardMaterial({ color: '#221d19', roughness: .42, metalness: .4 })
  const g = new T.Group()
  g.position.set(x, y, z)
  g.rotation.y = turn
  const part = putter(g)
  // Each half: a tapered blade ahead of the screw, a shank behind it and an oval finger bow. One lies on the other.
  for (const s of [-1, 1]) {
    const blade = new T.Shape([new T.Vector2(-.008, -.0055), new T.Vector2(.085, -.0006), new T.Vector2(.088, .0012), new T.Vector2(-.006, .0062)])
    const flat = new T.ExtrudeGeometry(blade, { depth: .0022, bevelEnabled: true, bevelSize: .0007, bevelThickness: .0006, bevelSegments: 1 }).rotateX(-Math.PI / 2)
    const lift = s < 0 ? .0008 : .0044
    part(flat, steel, 0, lift, 0).rotation.y = s * .15
    const bend = new T.CatmullRomCurve3([[0, lift + .001, 0], [-.026, lift + .001, s * .006], [-.043, .004, s * .019]].map(p => new T.Vector3(...p)))
    part(new T.TubeGeometry(bend, 10, .0036, 7), japan)
    const bow = part(new T.TorusGeometry(.015, .0042, 8, 24).rotateX(Math.PI / 2).scale(1.35, 1, 1), japan, -.061, .0042, s * .023)
    bow.rotation.y = s * .2
  }
  part(new T.CylinderGeometry(.0042, .0042, .0032, 12), steel, 0, .0076, 0)
  put(new T.BoxGeometry(.0058, .0004, .001), japan, x, y + .0096, z).rotation.y = turn + .5
  g.updateMatrixWorld(true)
  for (const m of [...g.children] as T.Mesh[]) {
    const placed = put(m.geometry, m.material as T.Material)
    m.matrixWorld.decompose(placed.position, placed.quaternion, placed.scale)
  }
}

// An enamel mug: white, blue at the lip, hollow, with tea standing in it and a chip through to the iron.
function mug(put: Put, x: number, y: number, z: number) {
  const white = new T.MeshStandardMaterial({ map: sheet('#dedbcc', 811, '110,82,40', c => {
    c.fillStyle = '#1a130f'
    for (const [px, py, s] of [[30, 108, 5], [34, 113, 3], [92, 8, 4]]) { c.beginPath(); c.ellipse(px, py, s, s * .7, .5, 0, 7); c.fill() }
  }), roughness: .2 })
  const lathe = (profile: number[][]) => new T.LatheGeometry(profile.map(p => new T.Vector2(p[0], p[1])), 40)
  put(lathe([[0, 0], [.033, 0], [.036, .004], [.036, .084], [.0372, .087], [.036, .0885], [.0335, .087], [.0332, .008], [.029, .0055], [0, .0055]]), white, x, y, z)
  put(new T.TorusGeometry(.0358, .0019, 8, 44), new T.MeshStandardMaterial({ color: '#1f3560', roughness: .22 }), x, y + .0875, z).rotation.x = Math.PI / 2
  put(new T.CircleGeometry(.0333, 32), new T.MeshStandardMaterial({ color: '#3b1d0a', roughness: .06 }), x, y + .066, z).rotation.x = -Math.PI / 2
  const ear = new T.CatmullRomCurve3([[-.035, .072], [-.055, .068], [-.061, .048], [-.053, .028], [-.035, .022]].map(([px, py]) => new T.Vector3(px, py, 0)))
  put(new T.TubeGeometry(ear, 24, .0045, 8), white, x, y, z)
}

export function pieceTable() {
  const g = new T.Group(), put = putter(g), r = random(209), h = .66
  g.add(workTable(.96, .52, h))

  const paper = new T.MeshStandardMaterial({ map: sheet('#f1ebdd', 801, '130,104,60', c => {
    // A red band and a green sprig, printed a little out of register.
    c.fillStyle = 'rgba(166,44,32,.8)'; c.fillRect(0, 52, 128, 7); c.fillRect(0, 70, 128, 3)
    c.fillStyle = 'rgba(52,104,62,.75)'
    for (let x = 6; x < 128; x += 22) { c.beginPath(); c.ellipse(x, 64, 6, 3, .6, 0, 7); c.fill() }
  }), roughness: .68, side: T.DoubleSide })
  const papers = ['#ffffff', '#f6e9d8', '#eed8dc', '#dccfe6', '#e8e4d2']
  const twist = twistShape()
  // Stagger the rows as each layer narrows. Leave room for the flared ends and a slight skew.
  const pack = (into: T.Object3D, x: number, y: number, z: number, layers: number[], columns = 1) => {
    const slots: T.Vector3[] = []
    layers.forEach((rows, layer) => {
      for (let col = 0; col < columns; col++) for (let row = 0; row < rows; row++) {
        slots.push(new T.Vector3(x + (col - (columns - 1) / 2) * .056, y + .0079 + layer * .0158,
          z + (row - (rows - 1) / 2) * .0195))
      }
    })
    scattered(into, twist, paper, slots.length, papers, r, (at, i) => {
      at.position.copy(slots[i])
      at.position.x += (r() - .5) * .002
      at.rotation.set(0, (r() - .5) * .09 + (r() < .5 ? Math.PI : 0), 0)
      at.scale.set(.82 + r() * .045, .885, .82 + r() * .045)
    })
  }

  // The HONEY carton, stood at an angle, with the finished bags on top of it.
  const honey = new T.Group()
  honey.position.set(.227, h + .001, -.041)
  honey.rotation.y = -1.02
  g.add(honey)
  const carton = honeyCarton(.44, .24, .2)
  carton.position.y = .12
  honey.add(carton)

  const film = new T.MeshStandardMaterial({ color: '#e4ebe8', roughness: .05, metalness: .25, envMapIntensity: 2.4, transparent: true, opacity: .3, depthWrite: false, side: T.DoubleSide })
  const band = new T.MeshStandardMaterial({ color: '#a4342a', roughness: .5 })
  // One bag stands gathered and tied at the neck.
  const onBag = putter(honey), top = .241
  const sack = [[0, .001], [.045, .001], [.062, .012], [.066, .045], [.058, .082], [.036, .11], [.011, .124], [.01, .13], [.022, .145], [.034, .164]]
  const skin = new T.LatheGeometry(new T.SplineCurve(sack.map(p => new T.Vector2(p[0], p[1]))).getPoints(48), 56)
  onBag(crease(skin, .085, 71), film, -.115, top, 0).renderOrder = 2
  onBag(new T.TorusGeometry(.0115, .0022, 7, 24), band, -.115, top + .127, 0).rotation.x = Math.PI / 2
  pack(honey, -.115, top + .0015, 0, [4, 5, 5, 4, 4, 2])
  // The other lies on its side, its mouth folded flat.
  const pillow = new T.SphereGeometry(1, 56, 32)
  const at = pillow.attributes.position
  // The film rests flat under the bottom row and rounds over the shoulders of the upper one.
  for (let i = 0; i < at.count; i++) {
    const y = at.getY(i), spread = Math.sqrt(1 + y * y)
    at.setXYZ(i, at.getX(i) * .082 * spread, y < 0 ? -.0176 * Math.min(1, -y * 1.8) : y * .036,
      at.getZ(i) * .066 * spread)
  }
  pillow.computeVertexNormals()
  onBag(crease(pillow, .085, 72), film, .105, top + .019, 0).renderOrder = 2
  const mouth = new T.PlaneGeometry(.04, .07, 6, 10), m = mouth.attributes.position
  for (let i = 0; i < m.count; i++) m.setXYZ(i, m.getX(i), .004 * Math.sin(m.getY(i) * 260) * (m.getX(i) + .02) * 25, -m.getY(i) * (.5 + (m.getX(i) + .02) * 15))
  mouth.computeVertexNormals()
  onBag(mouth, film, .2, top + .012, 0).renderOrder = 2
  pack(honey, .105, top + .005, 0, [3, 3], 2)

  // White enamel tray of sugared red pieces, and an aluminium one of darker stock behind.
  const enamel = new T.MeshStandardMaterial({ map: sheet('#dcdacd', 802, '120,86,46', (c, q) => {
    c.fillStyle = '#241a12'
    for (let i = 0; i < 9; i++) { c.beginPath(); c.arc(q() * 128, q() < .5 ? q() * 10 : 118 + q() * 10, .5 + q() * 1.1, 0, 7); c.fill() }
  }), roughness: .18, side: T.DoubleSide })
  const blue = new T.MeshStandardMaterial({ color: '#27406a', roughness: .22 })
  const tin = new T.MeshStandardMaterial({ color: '#8d8c84', roughness: .42, metalness: .75, side: T.DoubleSide })
  pressedTray(put, .34, .25, enamel, blue, -.16, h, .09, .16)
  pressedTray(put, .25, .19, tin, tin, -.14, h, -.166, -.04)
  // Pale specks of dried sugar on the skins.
  const sugar = new T.MeshStandardMaterial({ map: sheet('#d6c8c0', 803, '60,20,10', (c, q) => {
    for (let i = 0; i < 260; i++) { c.fillStyle = `rgba(255,244,230,${.25 + q() * .6})`; c.fillRect(q() * 128, q() * 128, 1 + q() * 1.6, 1 + q() * 1.6) }
  }), roughness: .36 })
  // Drop fruit into low spots. In coordinates stretched vertically by 1 / squash,
  // each wrinkled skin fits inside a sphere, even when turned about the vertical.
  const heap = (count: number, size: number, seed: number, x: number, z: number, turn: number,
    wide: number, deep: number, tints: string[]) => {
    const squash = .74, shape = plumShape(size, seed), p = shape.attributes.position
    const v = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i)
      v.y /= squash
      v.clampLength(0, size)
      p.setXYZ(i, v.x, v.y * squash, v.z)
    }
    shape.computeVertexNormals()
    const settled: T.Sphere[] = []
    scattered(g, shape, sugar, count, tints, r, at => {
      const radius = size * (.84 + .27 * r())
      const best = new T.Sphere(new T.Vector3(0, Infinity, 0), radius)
      for (let trial = 0; trial < 6; trial++) {
        const u = (r() - .5) * wide, v = (r() - .5) * deep
        let up = radius
        for (const other of settled) {
          const gap = (radius + other.radius) ** 2 - (u - other.center.x) ** 2 - (v - other.center.z) ** 2
          if (gap > 0) up = Math.max(up, other.center.y + Math.sqrt(gap))
        }
        if (up < best.center.y) best.center.set(u, up, v)
      }
      settled.push(best)
      const { x: u, y: up, z: v } = best.center
      at.position.set(x + u * Math.cos(turn) + v * Math.sin(turn), h + .0051 + up * squash, z - u * Math.sin(turn) + v * Math.cos(turn))
      at.rotation.y = r() * Math.PI * 2
      at.scale.setScalar(radius / size)
    })
  }
  heap(230, .0125, 661, -.16, .09, .16, .27, .18, ['#8c2414', '#a23a1a', '#6c160e', '#933018', '#7a2010'])
  heap(110, .0115, 662, -.14, -.166, -.04, .18, .123, ['#4e1a0c', '#66240f', '#3a1208', '#5a1c10'])

  // Wrapped pieces heaped between the tray and the carton, where the hands drop them.
  pack(g, .064, h, .084, [9, 8, 7, 5])
  pack(g, .121, h, .123, [5, 4, 3])
  // A stack of cut papers ready to hand, fanned a little, and two strays.
  const square = new T.BoxGeometry(.078, .0007, .06)
  for (let i = 0; i < 9; i++) put(square, paper, .115 + (r() - .5) * .006, h + .001 + i * .0009, .217 + (r() - .5) * .004).rotation.y = .12 + (r() - .5) * .14
  for (const [x, z, turn] of [[-.405, .221, .12], [.206, .218, .08]]) {
    put(square, paper, x, h + .0012, z).rotation.y = turn
  }

  // The tally slip: a ruled page of strokes counted in fives, which is how piece pay is reckoned.
  const slip = new T.MeshStandardMaterial({ map: canvasMap(128, 192, c => {
    const q = random(64)
    c.fillStyle = '#e3d8b6'; c.fillRect(0, 0, 128, 192)
    c.strokeStyle = 'rgba(62,104,140,.5)'; c.lineWidth = 1
    for (let y = 24; y < 192; y += 21) { c.beginPath(); c.moveTo(0, y); c.lineTo(128, y); c.stroke() }
    c.strokeStyle = '#222430'; c.lineWidth = 2
    for (let row = 0; row < 7; row++) for (let five = 0; five < (row < 6 ? 4 : 2); five++) {
      const x = 8 + five * 29, y = 42 + row * 21
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(x + i * 5 + q() * 2, y - 14); c.lineTo(x + i * 5 - q() * 2, y - 2); c.stroke() }
      c.beginPath(); c.moveTo(x - 3, y - 4 - q() * 3); c.lineTo(x + 19, y - 12 + q() * 3); c.stroke()
    }
  }), roughness: .85 })
  put(new T.BoxGeometry(.084, .0012, .118), slip, -.412, h + .0014, .035).rotation.y = .2
  rod(g, [-.44, h + .0058, .082], [-.372, h + .0058, .034], .0037, new T.MeshStandardMaterial({ color: '#b98a1e', roughness: .45 }), 6)

  scissors(put, .365, h + .002, .218, .13)
  mug(put, -.405, h + .0002, .14)

  // A square biscuit tin of wrappers waiting at the back.
  const stock = squareTin()
  stock.position.set(-.38, h + .104, -.17); stock.rotation.y = .12
  g.add(stock)
  return g
}

let shade: T.MeshBasicMaterial
// What the work drops: cut ends, spoiled papers and lost pieces, thickest at the front where the worker sits,
// and the contact shade under each foot. Add it after the table is merged, so it stays out of the light bake.
export function pieceLitter() {
  const g = new T.Group(), r = random(2091)
  shade ??= new T.MeshBasicMaterial({ map: canvasMap(128, 128, c => {
    const fade = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    fade.addColorStop(0, 'rgba(0,0,0,.34)'); fade.addColorStop(.55, 'rgba(0,0,0,.2)'); fade.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = fade; c.fillRect(0, 0, 128, 128)
  }), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const flat = (material: T.Material, x: number, y: number, z: number, w: number, d: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), material)
    m.position.set(x, y, z)
    m.userData.excludeFromBake = true
    g.add(m)
  }
  flat(shade, 0, .0045, -.02, 1.2, .66)
  for (const x of [-.425, .425]) for (const z of [-.205, .205]) flat(markMaterial('floor'), x, .0055, z, .1, .1)

  // Curled strips of trimmed paper.
  const strip = new T.PlaneGeometry(.05, .008, 8, 1).rotateX(-Math.PI / 2), p = strip.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, 9 * p.getX(i) ** 2)
  strip.computeVertexNormals()
  // A torn and trodden square.
  const scrap = new T.PlaneGeometry(.05, .042, 5, 4).rotateX(-Math.PI / 2), s = scrap.attributes.position
  for (let i = 0; i < s.count; i++) s.setXYZ(i, s.getX(i) * (.7 + r() * .6), r() * .006, s.getZ(i) * (.7 + r() * .6))
  scrap.computeVertexNormals()
  const trodden = new T.MeshStandardMaterial({ map: sheet('#aca38e', 804, '50,38,22'), roughness: .8, side: T.DoubleSide })
  const drop = (lift: number) => (at: T.Object3D) => {
    // Gathered under the front edge, thinning outwards.
    const a = r() * 6.3, d = r() ** .9
    at.position.set(Math.cos(a) * d * .58, lift, .07 + Math.sin(a) * d * .34)
    // Nothing lies inside a foot: push it clear toward the middle.
    if (Math.abs(Math.abs(at.position.x) - .425) < .06 && Math.abs(Math.abs(at.position.z) - .205) < .06) at.position.x *= .78
    at.rotation.y = r() * 6.3
    at.scale.setScalar(.6 + r() * .6)
  }
  const tints = ['#ffffff', '#e2d6c0', '#d8bcc0', '#c4b6d0', '#b4a890']
  for (const m of [
    scattered(g, strip, trodden, 70, tints, r, drop(.0075)),
    scattered(g, scrap, trodden, 26, tints, r, drop(.0065)),
    scattered(g, twistShape(), trodden, 7, tints, r, drop(.0125)),
    scattered(g, plumShape(.011, 663), new T.MeshStandardMaterial({ roughness: .6 }), 5, ['#4a160c', '#38140a'], r, drop(.0125)),
  ]) m.userData.excludeFromBake = true
  return g
}
