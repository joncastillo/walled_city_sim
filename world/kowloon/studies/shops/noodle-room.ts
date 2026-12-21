import { sections } from '../../kwong-ming/workshop/said'
import { T, box, rod, random, light, wire, place, canvasMap, bag as tied } from './kit'
import { grimy, floured } from './flour-wear'
import { bag } from './crumple'
import { artMaterial } from './art'

// The room of the noodle workshop: floor, walls, stacks and fittings, laid out from P29 (study-8).
type Point = [number, number, number]

// A pixel of the 1020 x 669 photograph, cast from the study camera onto the plane at this depth.
const eye = new T.PerspectiveCamera(57, 1500 / 997)
eye.position.set(.2, 1.3, .25)
eye.rotation.set(-.2, .08, 0, 'YXZ')
eye.updateMatrixWorld()
eye.updateProjectionMatrix()
function at(u: number, v: number, z: number): Point {
  const ray = new T.Vector3(u / 510 - 1, 1 - v / 334.5, .5).unproject(eye).sub(eye.position)
  const p = ray.multiplyScalar((z - eye.position.z) / ray.z).add(eye.position)
  return [p.x, p.y, p.z]
}

// One painted surface from art/, tiled and tinted.
const painted = new Map<string, T.MeshStandardMaterial>()
function art(name: string, tint = '#ffffff', rx = 1, ry = 1, roughness = .8) {
  const key = [name, tint, rx, ry, roughness].join()
  if (!painted.has(key)) {
    const made = artMaterial(name).clone(), map = made.map!.clone()
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(rx, ry)
    map.needsUpdate = true
    made.map = map
    made.color.set(tint)
    made.roughness = roughness
    painted.set(key, made)
  }
  return painted.get(key)!
}

// Old yellow enamel: brown-black rust eating in from the edges, runs and floury scuffs.
function enamel(seed: number) {
  const map = canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = '#c4a64e'
    c.fillRect(0, 0, 256, 256)
    const blot = (color: string, x: number, y: number, rx: number, ry: number) => {
      c.fillStyle = color
      c.beginPath()
      c.ellipse(x, y, rx, ry, r() * 3, 0, Math.PI * 2)
      c.fill()
    }
    const middle = c.createRadialGradient(140, 118, 0, 140, 118, 130)
    middle.addColorStop(0, '#dcc06468')
    middle.addColorStop(1, '#e8cc6c00')
    c.fillStyle = middle
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 500; i++) blot(['#d8c06a22', '#6a4a1822', '#8a6a2030'][i % 3], r() * 256, r() * 256, 4 + r() * 22, 3 + r() * 18)
    // Clusters of rust, thickest along the four edges.
    // Irregular flaked patches: ragged polygons joined into larger scabs, thick on the edges and lower left.
    const scab = (x: number, y: number, size: number) => {
      for (let k = 0; k < 26; k++) {
        const dx = (r() + r() - 1) * size * 1.5, dy = (r() + r() - 1) * size, grain = size * (.12 + r() * r() * .5)
        blot(['#4a2e0c90', '#2a1a08c0', '#140c05d0'][k % 3], x + dx, y + dy, grain, grain * (.4 + r() * .7))
      }
    }
    for (let i = 0; i < 170; i++) {
      const side = i % 4, along = r() * 256, inward = r() ** 2 * 26
      if (r() < .75) scab(side === 0 ? inward : side === 1 ? 256 - inward : along, side === 2 ? inward : side === 3 ? 256 - inward : along, 1 + r() ** 3 * 27)
    }
    for (let i = 0; i < 46; i++) scab(r() * 256, 256 - r() ** 2.2 * 90, 3 + r() * 14)
    for (let i = 0; i < 16; i++) scab(r() * 256, r() * 200, 1 + r() ** 2 * 10)
    for (let i = 0; i < 40; i++) {
      const x = r() * 256, y = r() * 256
      c.strokeStyle = i % 3 ? '#f6ecc070' : '#3a280870'
      c.lineWidth = .6 + r() * .8
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() * 30 - 8, y + r() * 70 - 20)
      c.stroke()
    }
    for (let i = 0; i < 60; i++) blot('#4a2e0c28', r() * 256, r() * 256, 1 + r() * 3, 10 + r() * 30)
    for (let i = 0; i < 130; i++) {
      const x = r() * 256, y = r() * 256
      c.strokeStyle = i % 3 ? '#f0e4b060' : '#4a340c60'
      c.lineWidth = .5 + r()
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + r() * 36 - 18, y + r() * 24 - 8)
      c.stroke()
    }
    for (let i = 0; i < 22; i++) scab(40 + r() * 216, 140 + r() * 110, 3 + r() ** 2 * 13)
    for (let i = 0; i < 9; i++) scab(200 + r() * 56, r() * 256, 4 + r() * 12)
    // Small chips and short scratches all over, thickest down the right side.
    for (let i = 0; i < 420; i++) blot(i % 4 ? '#3a240890' : '#f4e6b880', i % 3 ? r() * 256 : 256 - r() ** 2 * 60, r() * 256, .5 + r() * r() * 3.5, .4 + r() * 1.8)
    for (let i = 0; i < 900; i++) blot('#e8e0c428', r() * 256, 256 - r() ** 3 * 120, 1 + r() * 3, 1 + r() * 2)
  })
  return new T.MeshStandardMaterial({ map, roughness: .6 })
}

// A lump of rubble or a broken concrete slab: a ragged outline with thickness.
function broken(g: T.Object3D, corners: Point[], thick: number, seed: number, material: T.Material) {
  const r = random(seed), top: T.Vector3[] = []
  for (let i = 0; i < corners.length; i++) {
    const a = new T.Vector3(...corners[i]), b = new T.Vector3(...corners[(i + 1) % corners.length])
    for (let k = 0; k < 9; k++) top.push(a.clone().lerp(b, k / 9).add(new T.Vector3((r() - .5) * .036 * (k % 2 ? 1.5 : .5), 0, (r() - .5) * .036 * (k % 2 ? 1.5 : .5))))
  }
  const middle = top.reduce((sum, p) => sum.add(p), new T.Vector3()).divideScalar(top.length)
  const position: number[] = [], uv: number[] = []
  const tri = (...p: T.Vector3[]) => {
    for (const q of p) {
      position.push(q.x, q.y, q.z)
      uv.push(q.x * 2.6 + q.y * 3.1, q.z * 2.6 + q.y * 2.3)
    }
  }
  const low = top.map(p => p.clone().lerp(middle, -.08 * r() + .02).setY(p.y - thick * (.7 + r() * .5)))
  for (let i = 0; i < top.length; i++) {
    const j = (i + 1) % top.length
    let a = top[i], b = top[j], c = low[i], d = low[j]
    // Wind every face outwards whichever way the outline runs.
    if (a.clone().sub(middle).cross(b.clone().sub(middle)).y < 0) [a, b, c, d] = [b, a, d, c]
    tri(middle, a, b)
    tri(a, c, d)
    tri(a, d, b)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex([...Array(position.length / 3).keys()])
  geo.computeVertexNormals()
  g.add(new T.Mesh(geo, material))
}

// A plastic bag of goods: a crumpled, faceted skin that sags on its base, gathered into a knot.
function sackBag(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, color: string, seed: number) {
  const r = random(seed * 41 + 9), geo = new T.SphereGeometry(1, 48, 32), p = geo.attributes.position
  const phase = [r() * 6, r() * 6, r() * 6]
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i)
    const lump = 1 + .13 * Math.sin(a * 4 + phase[0]) * Math.sin(c * 5 + phase[1]) + .05 * Math.sin(b * 9 + a * 7 + phase[2]) + .022 * Math.sin(c * 19 - a * 15 + seed) + .014 * Math.sin(b * 31 + c * 23)
      + (b > .25 ? .07 * b * Math.sin(Math.atan2(c, a) * 11 + phase[0]) : 0)
      + .09 * (Math.abs(Math.sin(a * 8 + b * 5 + c * 3 + phase[1])) - .6) * Math.abs(Math.sin(c * 7 - b * 9 + a * 2 + phase[2]))
    p.setXYZ(i, a * radius * lump * (b > .4 ? 1.35 - b : 1), Math.max(-.62, b) * height * .58 * lump, c * radius * lump * (b > .4 ? 1.35 - b : 1))
  }
  geo.computeVertexNormals()
  const creases = canvasMap(256, 128, c => {
    const k = random(seed + 300)
    c.fillStyle = color
    c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 150; i++) {
      const u = k() * 256, v = k() * 128, turn = k() * 6.3, long = 6 + k() * 34
      c.strokeStyle = ['#ffffffa0', '#3a302848', '#ffffff60', '#5a483030'][i % 4]
      c.lineWidth = .6 + k() * 2.4
      c.beginPath()
      c.moveTo(u, v)
      c.lineTo(u + Math.cos(turn) * long * .5 + k() * 8, v + Math.sin(turn) * long * .3)
      c.lineTo(u + Math.cos(turn) * long, v + Math.sin(turn) * long * .6)
      c.stroke()
    }
    for (let i = 0; i < 40; i++) {
      c.fillStyle = '#4a382018'
      c.fillRect(k() * 256, 60 + k() * 68, 4 + k() * 30, 3 + k() * 14)
    }
  })
  const film = new T.MeshStandardMaterial({ map: creases, roughness: .08, metalness: .12, transparent: true, depthWrite: false, opacity: seed === 7 ? .8 : .56, emissive: '#ffffff', emissiveMap: creases, emissiveIntensity: .07 })
  // What is packed inside shows through as darker shapes.
  for (let i = 0; i < 11; i++) place(g, new T.Mesh(new T.DodecahedronGeometry(radius * (.18 + r() * .14)), new T.MeshStandardMaterial({ color: ['#d8a838', '#b83c28', '#e8e0c8', '#3c7a58', '#c86a30'][(i + seed) % 5], roughness: .7 })),
    x + (r() - .5) * radius * 1.3, y + height * (.1 + r() * .42), z + (r() - .5) * radius * .8).rotation.set(r() * 3, r() * 3, r() * 3)
  const body = place(g, new T.Mesh(geo, film), x, y + height * .34, z, r() * 6)
  if (seed !== 7) for (const side of [-1, 1]) {
    const ear = place(body, new T.Mesh(new T.ConeGeometry(radius * .16, height * .28, 5), film), side * radius * .1, height * .52, 0)
    ear.rotation.z = -side * (.5 + r() * .4)
  }
  const knot = place(body, new T.Mesh(new T.TorusGeometry(radius * .15, radius * .085, 6, 12), film), 0, height * .46, 0)
  knot.rotation.x = 1.3
  place(body, new T.Mesh(new T.CylinderGeometry(radius * .2, radius * .1, height * .2, 9, 1, true), film), 0, height * .36, 0)
  return body
}

// A slab with four corners (in order round the face) given thickness by the offset.
function slab(g: T.Object3D, corners: Point[], offset: Point, material: T.Material, tile = .6) {
  const top = corners.map(p => new T.Vector3(...p)), low = top.map(p => p.clone().add(new T.Vector3(...offset)))
  const position: number[] = [], uv: number[] = []
  const face = (a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) => {
    const along = b.clone().sub(a), normal = along.clone().cross(d.clone().sub(a)).normalize(), across = normal.cross(along.normalize())
    for (const p of [a, b, c, a, c, d]) {
      position.push(p.x, p.y, p.z)
      const q = p.clone().sub(a)
      uv.push(q.dot(along) / tile, q.dot(across) / tile)
    }
  }
  const middle = [...top, ...low].reduce((s, p) => s.add(p), new T.Vector3()).divideScalar(8)
  const out = (q: T.Vector3[]) => {
    const n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]))
    const centre = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(.25)
    if (n.dot(centre.sub(middle)) < 0) q.reverse()
    face(q[0], q[1], q[2], q[3])
  }
  out([...top])
  out([...low])
  for (let i = 0; i < 4; i++) out([top[i], top[(i + 1) % 4], low[(i + 1) % 4], low[i]])
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex([...Array(position.length / 3).keys()])
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, material)
  g.add(mesh)
  return mesh
}

// A square timber running from one point to another.
function beam(g: T.Object3D, a: Point, b: Point, w: number, h: number, material: T.Material) {
  const from = new T.Vector3(...a), to = new T.Vector3(...b), length = from.distanceTo(to)
  const mesh = box(g, [0, 0, 0], [w, h, length], material)
  mesh.position.copy(from).add(to).multiplyScalar(.5)
  mesh.lookAt(to.clone().add(g.getWorldPosition(new T.Vector3())))
  return mesh
}

const soft = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p

// A filled cloth sack lying flat: full in the middle, pinched into a sewn flange at each end, creased.
function sack(g: T.Object3D, w: number, h: number, d: number, seed: number, cloth: T.Material) {
  const r = random(seed * 53 + 3), geo = new T.SphereGeometry(1, 44, 24), p = geo.attributes.position, uv = geo.attributes.uv
  const sag = .012 + r() * .014, lean = r() < .5 ? -1 : 1
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i), b = p.getY(i), c = p.getZ(i), x = soft(a, .4), end = Math.abs(x)
    const full = 1 - .72 * end ** 5 + .06 * Math.sin(a * 3 + seed), ear = end ** 8 * Math.abs(c) ** 2
    const z = soft(c, .5) * d / 2 * (1 - .16 * end ** 2 + .24 * ear)
    const crease = .009 * Math.sin(x * 19 + z * 23 + seed) * end + .006 * Math.sin(x * 7 - z * 31 + seed * 2) + .004 * Math.sin(x * 41 + seed) * end * end
    const y = soft(b, .55) * h / 2 * full + crease * 1.5 - sag * x * x * (x * lean > 0 ? 1.6 : .5)
    p.setXYZ(i, x * w / 2 * (1 + .09 * ear), y, z)
    uv.setXY(i, x * w * .35 + seed * .37, (y + z) * .45 + seed * .53)
  }
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, cloth)
  g.add(mesh)
  for (const s of [-1, 1]) {
    const seam = box(mesh, [s * w * .495, -sag * (s * lean > 0 ? 1.6 : .5) - .004, 0], [.028, .016, d * .74], cloth)
    seam.rotation.set((r() - .5) * .3, (r() - .5) * .12, -s * (.1 + r() * .5))
  }
  return mesh
}

// A carton with taped flaps; a painted print, if any, lies on its front.
function carton(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, card: T.Material, print?: T.Material, yaw = 0) {
  const c = place(g, new T.Group(), x, y, z, yaw)
  box(c, [0, h / 2, 0], [w, h, d], card)
  if (print) place(c, new T.Mesh(new T.PlaneGeometry(w - .012, h - .012), print), 0, h / 2, d / 2 + .002)
  for (const s of [-1, 1]) box(c, [s * w / 4, h + .004, 0], [w / 2 - .008, .008, d + .006], card).rotation.z = s * .025
  box(c, [0, h + .01, 0], [.05, .003, d + .012], art('noodle-kraft', '#b89a68'))
  return c
}

// A sheet of flattened sacking or old cardboard, rumpled and drooping at its edges.
function rag(g: T.Object3D, x: number, y: number, z: number, w: number, d: number, seed: number, material: T.Material) {
  const r = random(seed * 29 + 1), geo = new T.PlaneGeometry(w, d, 10, 7), p = geo.attributes.position
  const droop = .05 + r() * .12, phase = r() * 6
  for (let i = 0; i < p.count; i++) {
    const a = p.getX(i) / w * 2, b = p.getY(i) / d * 2
    p.setXYZ(i, p.getX(i) * (1 + .1 * Math.sin(b * 4 + phase)), -droop * a ** 4 - .04 * b * b + .022 * Math.sin(a * 6 + b * 3 + phase) + .012 * Math.sin(b * 9 - a * 5),
      -p.getY(i) * (1 + .12 * Math.sin(a * 3 + phase)))
  }
  geo.computeVertexNormals()
  const mesh = place(g, new T.Mesh(geo, material), x, y, z, (r() - .5) * .7)
  mesh.rotation.z = (r() - .5) * .35
  return mesh
}

// Many small loose pieces on the floor in one instanced draw.
function litter(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, count: number, seed: number, tones: string[], put: (r: () => number, o: T.Object3D) => void) {
  const r = random(seed), mesh = new T.InstancedMesh(geometry, material, count), o = new T.Object3D(), tone = new T.Color()
  for (let i = 0; i < count; i++) {
    put(r, o)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
    mesh.setColorAt(i, tone.set(tones[Math.floor(r() * tones.length)]))
  }
  mesh.userData.live = true
  g.add(mesh)
}

export function room(g: T.Group, W: number, D: number) {
  const r = random(808)
  const said = sections(g)
  const iron = art('noodle-iron', '#6a665c'), wood = art('noodle-iron', '#8a6a48', 1.5, 1), timber = art('noodle-iron', '#2c2418', 2, .4)
  const card = grimy('#8c704a', 78, { carton: true, flour: .35, dirt: .9 }), card2 = grimy('#6e5636', 79, { carton: true, flour: .2, dirt: 1 }), dark = art('noodle-iron', '#34322c')
  const cloth = art('noodle-sack', '#dedad2', 1, 1, .92)

  // Dark trodden floor.
  const floor = place(g, new T.Mesh(new T.PlaneGeometry(W, D), art('noodle-floor', '#6a5e4a', W / 1.4, D / 1.4, .9)), 0, .002, -D / 2)
  floor.rotation.x = -Math.PI / 2
  // Stained plaster: the left wall, and a partition closing the back of the working room.
  place(g, new T.Mesh(new T.PlaneGeometry(D, 2.7), art('noodle-wall', '#b4bca6', 3.6, 1.9, .95)), -W / 2 + .002, 1.35, -D / 2, Math.PI / 2)
  place(g, new T.Mesh(new T.PlaneGeometry(W, 2.7), art('noodle-wall', '#59625a', 2, 1.2, .95)), 0, 1.35, -3.66)

  // The broken raised slab in the aisle, a second broken layer under it, and the rubbish trodden round both.
  const concrete = new T.MeshLambertMaterial({ map: canvasMap(256, 256, c => {
    const s = random(23)
    c.fillStyle = '#6e6b60'
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 40; i++) {
      const x = s() * 256, y = s() * 256, reach = 10 + s() * 40, stain = c.createRadialGradient(x, y, 0, x, y, reach)
      stain.addColorStop(0, '#1a140c48')
      stain.addColorStop(1, '#1a140c00')
      c.fillStyle = stain
      c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
    }
    for (let i = 0; i < 300; i++) {
      const x = s() * 256, y = s() * 256, size = 1.5 + s() * s() * 4
      c.fillStyle = '#15120c90'
      c.beginPath()
      c.ellipse(x, y, size, size * (.5 + s() * .5), s() * 3, 0, 6.3)
      c.fill()
      c.fillStyle = '#d8d2c070'
      c.fillRect(x - size * .5, y - size - 1, size, 1.4)
    }
    for (let i = 0; i < 12000; i++) {
      c.fillStyle = ['#c8c2b030', '#201c1448', '#6a624e38', '#e0dac818'][i % 4]
      c.fillRect(s() * 256, s() * 256, 1 + s(), 1 + s())
    }
  }) })
  concrete.map!.wrapS = concrete.map!.wrapT = T.RepeatWrapping
  const on = (u: number, v: number, y: number): Point => {
    const far = at(u, v, -2), k = (y - eye.position.y) / (far[1] - eye.position.y)
    return [eye.position.x + (far[0] - eye.position.x) * k, y, eye.position.z + (far[2] - eye.position.z) * k]
  }
  const rubble = concrete
  broken(g, [on(264, 534, .085), on(322, 517, .085), on(394, 540, .085), on(336, 567, .08)], .045, 11, concrete)
  broken(g, [on(250, 548, .045), on(296, 528, .045), on(386, 553, .045), on(332, 588, .04)], .045, 12, rubble)
  broken(g, [on(226, 566, .016), on(262, 547, .02), on(318, 590, .016), on(276, 612, .012)], .016, 13, rubble)
  broken(g, [on(330, 580, .058), on(372, 554, .06), on(394, 562, .055), on(354, 594, .05)], .05, 14, concrete)
  // Black trodden grease over the floor in front.
  const grease = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .6, map: canvasMap(256, 256, c => {
    const s = random(19)
    for (let i = 0; i < 700; i++) {
      const a = s() * Math.PI * 2, d = s() * s() * 115
      c.fillStyle = '#0c0a0738'
      c.beginPath()
      c.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2 + s() * 12, 0, Math.PI * 2)
      c.fill()
    }
  }) })
  for (const [u, v, w, i] of [[345, 625, .5, 0], [250, 640, .4, 1], [300, 585, .34, 2], [390, 600, .5, 3]]) {
    const p = on(u, v, .006 + i * .0004), stain = place(g, new T.Mesh(new T.PlaneGeometry(w, w * .8), grease), ...p)
    stain.rotation.set(-Math.PI / 2, 0, i * 1.7)
  }
  const lump = new T.DodecahedronGeometry(1, 0), grit = new T.MeshStandardMaterial({ roughness: 1 })
  const edge = new T.Vector3(...on(315, 565, 0))
  litter(g, lump, grit, 260, 31, ['#8a867a', '#5c574c', '#a8a294', '#4a3c28', '#6a6458'], (s, o) => {
    const a = s() * Math.PI * 2, far = s() * s()
    const size = .004 + s() ** 3 * .022
    o.position.set(edge.x + Math.cos(a) * far * .55, size * .4, edge.z + Math.sin(a) * far * .8 + .05)
    o.scale.set(size, size * (.35 + s() * .4), size * (.6 + s() * .6))
    o.rotation.set(s() * .5, s() * 6, s() * .5)
  })
  // Crumbled mortar banked against the left and front edges of the slab, and bright scraps among it.
  litter(g, new T.TetrahedronGeometry(1, 1), grit, 260, 41, ['#8a8474', '#6e685a', '#9a9482', '#57503f', '#746850'], (s, o) => {
    const t = s(), p = on(246 + t * 70 + (s() - .5) * 46, 528 + t * 68 + (s() - .5) * 34, .02)
    const size = .004 + s() ** 2.4 * .026
    o.position.set(p[0], size * (.3 + s() * .9), p[2])
    o.scale.set(size * (.7 + s()), size * (.35 + s() * .45), size * (.7 + s() * .8))
    o.rotation.set(s() * 6, s() * 6, s() * 6)
  })
  const flake = new T.CircleGeometry(1, 5).rotateX(-Math.PI / 2)
  litter(g, flake, grit, 220, 42, ['#6a5838', '#56281e', '#44555e', '#807a6a', '#26382e', '#5c5034', '#3c3628', '#948e7c'], (s, o) => {
    const p = on(230 + s() * 190, 540 + s() * 120, .012)
    o.position.set(p[0], .006 + s() * .03 * s(), p[2])
    o.scale.set(.004 + s() ** 2 * .022, 1, .002 + s() ** 2 * .016)
    o.rotation.set((s() - .5) * .7, s() * 6, (s() - .5) * .7)
  })
  const brink: [number, number][] = [[264, 534], [322, 517], [394, 540], [336, 567], [332, 588], [250, 548], [318, 590], [262, 547]]
  litter(g, new T.DodecahedronGeometry(1, 0), concrete, 240, 46, ['#ffffff', '#d8d0c0', '#b0a898'], (s, o) => {
    const i = Math.floor(s() * 4), a = brink[[0, 3, 5, 7][i]], b = brink[[3, 2, 6, 1][i]], t = s()
    const p = on(a[0] + (b[0] - a[0]) * t + (s() - .5) * 12, a[1] + (b[1] - a[1]) * t + (s() - .3) * 14, .02)
    const size = .004 + s() ** 3 * .018
    o.position.set(p[0], size * .6 + s() * .022 * s(), p[2])
    o.scale.set(size * (.8 + s()), size * .6, size * (.8 + s()))
    o.rotation.set(s() * 6, s() * 6, s() * 6)
  })
  litter(g, new T.BoxGeometry(1, 1, 1), grit, 14, 47, ['#8a7a5a', '#9a9488', '#6a5a3c', '#7a4a38', '#5c6a70'], (s, o) => {
    const p = on(236 + s() * 175, 560 + s() * 80, .014)
    o.position.set(p[0], .012 + s() * .006, p[2])
    o.scale.set(.04 + s() * .045, .0025, .025 + s() * .035)
    o.rotation.set((s() - .5) * .3, s() * 6, (s() - .5) * .3)
  })
  // Torn packets and labels, larger than the grit they lie in.
  litter(g, new T.BoxGeometry(1, 1, 1), grit, 70, 44, ['#7a6238', '#602a20', '#56707c', '#8a826a', '#7a6238'], (s, o) => {
    const p = on(232 + s() * 185, 545 + s() * 100, .012)
    o.position.set(p[0], .009 + s() * .012, p[2])
    o.scale.set(.007 + s() ** 2 * .024, .002, .005 + s() ** 2 * .015)
    o.rotation.set((s() - .5) * .4, s() * 6, (s() - .5) * .4)
  })
  litter(g, new T.TetrahedronGeometry(1, 0), grit, 500, 45, ['#8a8474', '#3c372c', '#a29c8a', '#5a5038'], (s, o) => {
    const p = on(225 + s() * 205, 535 + s() * 125, .008)
    o.position.set(p[0], .005, p[2])
    o.scale.setScalar(.003 + s() * .006)
    o.rotation.set(s() * 6, s() * 6, s() * 6)
  })
  litter(g, new T.TetrahedronGeometry(1, 0), grit, 90, 33, ['#8a8474', '#5a5038', '#9a968a', '#3a1c18', '#2c3a32', '#4a4028'], (s, o) => {
    o.position.set(edge.x - .15 + (s() - .5) * .7, .012 + s() * .02, edge.z + .15 + (s() - .5) * .8)
    o.scale.set(.006 + s() ** 2 * .03, .002 + s() * .006, .004 + s() * .018)
    o.rotation.set((s() - .5) * .8, s() * 6, (s() - .5) * .8)
  })
  litter(g, new T.BoxGeometry(1, 1, 1), grit, 150, 32, ['#b8b2a0', '#8a7a56', '#d0ccc0', '#5a2a22', '#40584c'], (s, o) => {
    o.position.set(-.95 + s() * 1.1, .006 + s() * .004, -1.0 - s() * 2.1)
    o.scale.set(.006 + s() * .035, .002, .004 + s() * .016)
    o.rotation.set((s() - .5) * .3, s() * 6, (s() - .5) * .3)
  })
  said('shop-noodle-workroom')

  // Flour sacks, five high, each placed by its outline in the photograph, on a crate stand.
  const front = -2.85, deep = .46
  for (const [i, [u0, v0, u1, v1, yaw]] of ([[150, 308, 262, 342, .06], [147, 275, 272, 312, -.05], [146, 242, 303, 280, .04], [147, 210, 297, 246, -.03], [140, 173, 290, 213, .02]] as const).entries()) {
    const a = at(u0, v0, front), b = at(u1, v1, front)
    sack(g, b[0] - a[0], (a[1] - b[1]) * 1.1, deep, i + 4, cloth).position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, front - deep * .35)
    g.children[g.children.length - 1].rotation.y = yaw
  }
  const seat = at(150, 340, front)[1]
  box(g, [-1.52, seat - .03, -3.03], [.82, .06, .5], wood)
  for (const x of [-1.86, -1.18]) for (const z of [-3.22, -2.84]) box(g, [x, (seat - .06) / 2, z], [.06, seat - .06, .06], dark)
  carton(g, -1.52, 0, -3.04, .56, seat - .14, .4, card2)
  said('shop-flour-sacks')

  // The floured board tipped on the left, its wooden lip, and the pale sheet leaning on the wall behind it.
  const lip: Point[] = [at(-40, 333, -1.86), at(176, 310, -1.9)], rear: Point[] = [at(118, 259, -2.27), at(-40, 260, -2.22)]
  const dusted = floured(75)
  dusted.color.set('#bcbfb4')
  slab(g, [lip[0], lip[1], rear[0], rear[1]], [0, -.03, 0], dusted, .8)
  beam(g, [lip[0][0], lip[0][1] - .035, lip[0][2] + .01], [lip[1][0], lip[1][1] - .035, lip[1][2] + .01], .03, .075, wood)
  beam(g, lip[1], rear[0], .028, .045, wood)
  for (const p of [lip[1], rear[0]]) box(g, [p[0] - .12, (p[1] - .12) / 2, p[2]], [.06, p[1] - .12, .06], dark)
  box(g, [-1.68, .8, -2.1], [.58, .16, .4], art('noodle-iron', '#55534a'))
  box(g, [-1.68, .36, -2.1], [.5, .72, .34], dark)
  slab(g, [at(68, 262, -2.7), at(150, 292, -2.7), at(153, 204, -2.82), at(82, 180, -2.82)], [0, 0, -.015], art('noodle-sack', '#a9aaa2'), .5)
  said('shop-noodle-workroom')

  // The helper's work bench: an old floury chest with a board on top and a square tin propped behind.
  const chest = art('noodle-iron', '#75705c', 1, 1)
  box(g, [-1.14, .3, -2.43], [.52, .6, .34], chest)
  for (const x of [-1.39, -.89]) box(g, [x, .34, -2.25], [.035, .68, .03], dark)
  box(g, [-1.14, .625, -2.4], [.56, .035, .42], wood)
  slab(g, [[-1.34, .648, -2.22], [-.92, .648, -2.24], [-.95, .648, -2.5], [-1.36, .648, -2.48]], [0, -.008, 0], dusted, .5)
  box(g, [-1.16, .74, -2.6], [.5, .22, .03], chest)
  const lid = at(261, 282, -2.45), tin = place(g, new T.Group(), lid[0], lid[1], lid[2])
  tin.rotation.z = .12
  const pewter = art('noodle-iron', '#a4aa96')
  box(tin, [0, 0, 0], [.19, .2, .07], pewter)
  for (const s of [-1, 1]) {
    box(tin, [0, s * .093, .038], [.19, .014, .012], pewter)
    box(tin, [s * .088, 0, .038], [.014, .2, .012], pewter)
    box(tin, [0, 0, .04], [.012, .22, .008], iron).rotation.z = s * .74
  }
  box(g, [lid[0], (lid[1] - .1) / 2 + .32, -2.5], [.05, lid[1] - .74, .05], dark)
  said('shop-dough-trough')

  // The old yellow cabinet, rusted, on a stand of boxes.
  const yellow = enamel(52), face = new T.MeshLambertMaterial({ map: enamel(51).map }), rim = art('noodle-cupboard', '#4a3e22', .2, 1)
  box(g, [-.11, .915, -3.2], [.68, .69, .38], yellow)
  place(g, new T.Mesh(new T.PlaneGeometry(.66, .67), face), -.11, .915, -3.008)
  box(g, [-.11, 1.268, -3.19], [.71, .026, .42], rim)
  for (const x of [-.442, .13, .224]) box(g, [x, .915, -3.004], [.016, .69, .012], rim)
  place(g, new T.Mesh(new T.PlaneGeometry(.085, .66), new T.MeshLambertMaterial({ map: enamel(57).map })), .178, .915, -2.997)
  for (const y of [.585, 1.235]) box(g, [-.11, y, -3.004], [.68, .022, .012], rim)
  for (const y of [.74, 1.1]) rod(g, [-.425, y - .04, -2.996], [-.425, y + .04, -2.996], .008, iron, 8)
  drum(g, -.2, 1.281, -3.12, .035, .09, art('noodle-sack', '#9aa49a'))
  drum(g, -.02, 1.281, -3.16, .045, .065, dark)
  drum(g, .13, 1.281, -3.1, .028, .11, art('noodle-iron', '#a0a09a'))
  bag(g, -.34, 1.281, -3.14, .06, .065, '#b9bcb4', 17)
  carton(g, -.28, 0, -3.2, .42, .55, .36, card2)
  carton(g, .14, 0, -3.22, .34, .55, .34, card)
  said('shop-noodle-stock')

  // The stack of cartons behind the child: two below, a printed one above, a tray lid and bags on top.
  const low = carton(g, -.36, 0, -2.37, .42, .47, .34, card, undefined, .05)
  for (const [x, y] of [[.08, .31], [.14, .2], [-.08, .26]]) place(low, new T.Mesh(new T.CircleGeometry(.012, 8), dark), x, y, .172)
  slab(low, [[-.21, .47, .17], [.02, .47, .17], [.04, .56, .2], [-.2, .57, .21]], [0, 0, -.008], card, .3)
  carton(g, .0, 0, -2.39, .28, .46, .3, card2)
  // The lower carton's lid flap stands open towards the aisle.
  const buff = new T.MeshLambertMaterial({ map: canvasMap(64, 64, c => { c.fillStyle = '#a88c5c'; c.fillRect(0, 0, 64, 64); c.fillStyle = '#6a502c30'; for (let i = 0; i < 64; i += 4) c.fillRect(i, 0, 1, 64) }), side: T.DoubleSide })
  slab(g, [[-.57, .465, -2.17], [-.57, .465, -2.53], [-.7, .72, -2.52], [-.7, .7, -2.16]], [.01, .006, 0], buff, .3)
  slab(g, [[-.56, .02, -2.17], [-.24, .02, -2.17], [-.24, .465, -2.17], [-.56, .465, -2.17]], [0, 0, -.008], buff, .4)
  slab(g, [[-.56, .465, -2.165], [-.3, .465, -2.165], [-.31, .57, -2.06], [-.57, .59, -2.07]], [0, -.007, .005], buff, .3)
  const stain = new T.MeshLambertMaterial({ transparent: true, depthWrite: false, map: canvasMap(128, 128, c => {
    const k = random(55)
    for (let i = 0; i < 60; i++) {
      c.fillStyle = '#2c1c0a30'
      c.beginPath()
      c.ellipse(k() * 128, 40 + k() * 88, 3 + k() * 18, 2 + k() * 10, k() * 3, 0, 6.3)
      c.fill()
    }
    for (let i = 0; i < 24; i++) {
      c.strokeStyle = i % 2 ? '#3a281090' : '#f0dcaa80'
      c.lineWidth = 1 + k()
      const x = k() * 128, y = k() * 128
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + k() * 44 - 22, y + k() * 24 - 12)
      c.stroke()
    }
  }) })
  place(g, new T.Mesh(new T.PlaneGeometry(.31, .44), stain), -.4, .235, -2.155)
  place(g, new T.Mesh(new T.PlaneGeometry(.58, .33), stain), -.205, .65, -2.189)
  for (const [x, y] of [[-.33, .3], [-.3, .2], [-.45, .27]]) place(g, new T.Mesh(new T.CircleGeometry(.014, 8), dark), x, y, -2.167)
  const printed = new T.MeshLambertMaterial({ map: canvasMap(512, 300, c => {
    const k = random(88)
    c.fillStyle = '#b49a6c'
    c.fillRect(0, 0, 512, 300)
    for (let i = 0; i < 400; i++) {
      c.fillStyle = i % 2 ? '#5a40201a' : '#f0dcb018'
      c.fillRect(k() * 512, k() * 300, 4 + k() * 40, 2 + k() * 12)
    }
    for (let i = 0; i < 26; i++) {
      const x = k() * 512, y = k() * 300, dx = k() * 120 - 60, dy = k() * 70 - 35
      for (const [shift, ink] of [[0, '#4a321670'], [3, '#f2dca860']] as const) {
        c.strokeStyle = ink
        c.lineWidth = 1 + k() * 2
        c.beginPath()
        c.moveTo(x, y + shift)
        c.lineTo(x + dx, y + dy + shift)
        c.stroke()
      }
    }
    const grime = c.createLinearGradient(0, 160, 0, 300)
    grime.addColorStop(0, '#2a1c0c00')
    grime.addColorStop(1, '#2a1c0c80')
    c.fillStyle = grime
    c.fillRect(0, 160, 512, 140)
    c.strokeStyle = '#8a2a1c'
    c.fillStyle = '#8a2a1c'
    c.lineWidth = 7
    c.strokeRect(22, 20, 468, 258)
    // Fragile glass, a lamp, the maker's name and two characters read downwards.
    for (const [x, y] of [[80, 92], [80, 212]]) {
      c.beginPath()
      c.ellipse(x, y - 22, 26, 34, 0, 0, 6.3)
      c.stroke()
      c.fillRect(x - 4, y + 10, 8, 34)
      c.fillRect(x - 20, y + 42, 40, 7)
    }
    c.font = 'bold 74px "KaiTi","Microsoft JhengHei",serif'
    c.fillText(String.fromCharCode(0x5148), 392, 130)
    c.fillText(String.fromCharCode(0x65bd), 392, 222)
    c.font = 'bold 54px Arial'
    c.fillText('FRAGILE', 140, 66)
  }) })
  carton(g, -.205, .475, -2.36, .6, .35, .32, card, printed)
  box(g, [-.185, .845, -2.35], [.66, .022, .38], dark)
  for (const z of [-2.165, -2.535]) box(g, [-.185, .862, z], [.66, .03, .014], dark)
// Tied plastic bags heaped on the tray, one pink.
  for (const [u, v, z, radius, height, color, seed, sx] of [[424, 334, -2.2, .105, .16, '#e8788a', 7, 1.25], [466, 336, -2.19, .085, .085, '#d8c4a0', 9, 1.7],
    [505, 328, -2.36, .12, .2, '#f0e4d0', 12, 1.15], [462, 322, -2.46, .095, .16, '#c8bc9c', 5, 1.2]] as const) sackBag(g, ...at(u, v, z), radius, height, color, seed).scale.x = sx
  const neck = at(424, 301, -2.18), pink = new T.MeshStandardMaterial({ color: '#d8687c', roughness: .2 })
  place(g, new T.Mesh(new T.SphereGeometry(.024, 12, 8), pink), ...neck)
  const twist = new T.CylinderGeometry(.03, .012, .06, 14, 6, true), tp = twist.attributes.position
  for (let i = 0; i < tp.count; i++) {
    const x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), a = Math.atan2(z, x), wide = Math.hypot(x, z) * (1 + .35 * Math.sin(a * 5 + y * 90))
    tp.setXYZ(i, Math.cos(a + y * 14) * wide, y + (y > .02 ? .012 * Math.sin(a * 4) : 0), Math.sin(a + y * 14) * wide)
  }
  twist.computeVertexNormals()
  place(g, new T.Mesh(twist, pink), neck[0] + .01, neck[1] - .004, neck[2]).rotation.z = -.7
  const tape = new T.MeshLambertMaterial({ map: canvasMap(16, 16, c => { c.fillStyle = '#8a6a34'; c.fillRect(0, 0, 16, 16); c.fillStyle = '#f0dca050'; c.fillRect(0, 5, 16, 2) }) })
  box(g, [-.245, .65, -2.195], [.052, .35, .004], tape)
  box(g, [-.205, .815, -2.194], [.6, .045, .004], tape)
  box(g, [-.4, .24, -2.158], [.3, .05, .003], tape)
  for (const [x, y, turn] of [[-.44, .39, .5], [-.33, .11, -.3], [.02, .55, .9]]) box(g, [x, y, -2.156], [.11, .004, .003], dark).rotation.z = turn
  const gadget = at(470, 310, -2.22)
  box(g, gadget, [.09, .055, .05], new T.MeshStandardMaterial({ color: '#1f5a3c', roughness: .5 })).rotation.z = .2
  for (const [dx, c] of [[-.02, '#c8c4b0'], [.02, '#8a2a20']] as const) box(g, [gadget[0] + dx, gadget[1] + .036, gadget[2]], [.022, .02, .03], new T.MeshStandardMaterial({ color: c }))
  wire(g, [[gadget[0], gadget[1], -2.19], [gadget[0] + .09, gadget[1] + .03, -2.18], [gadget[0] + .11, gadget[1] - .05, -2.17], [gadget[0] + .03, .87, -2.17]], .004, '#0e0d0c')
  said('shop-noodle-cartons')

  // The carton further back and the heap of flattened sacking and cardboard above it.
  const c0 = at(366, 307, -3.2), c1 = at(437, 250, -3.2)
  carton(g, (c0[0] + c1[0]) / 2, c0[1], -3.35, c1[0] - c0[0], c1[1] - c0[1], .3, card, art('noodle-carton', '#8a7a60'))
  carton(g, -.74, 0, -3.36, .46, c0[1], .36, card2)
  carton(g, -1.15, 0, -3.4, .34, .72, .34, card)
  box(g, [-.78, c1[1] + .02, -3.35], [.76, .035, .42], dark)
  const rags = [art('noodle-kraft', '#6a5c46'), art('noodle-iron', '#56503e'), art('noodle-sack', '#5c5a4c'), art('noodle-kraft', '#4a4234')]
  for (let i = 0; i < 15; i++) {
    const t = i / 14
    rag(g, -.76 + (r() - .5) * .2 - t * .12, c1[1] + .05 + t * .36 + r() * .025, -3.34 + (r() - .5) * .12, .74 - t * .34 + r() * .14, .34, i, rags[i % 4])
  }
  said('shop-noodle-cartons')

  // The timber loft over the left: its open edge runs back and to the right, with joists, boards and cartons on it.
  const deck = art('noodle-iron', '#3a2f20', 2, 2)
  const nose: Point = [-.8, 1.98, -1.72], tail: Point = [-.13, 1.98, -3.64]
  const weathered = new T.MeshLambertMaterial({ map: grimy('#2a2216', 91, { flour: .3, dirt: 1.4, grain: true }).map })
  slab(g, [[-2, 2.08, -1.72], [nose[0], 2.08, nose[2]], [tail[0], 2.08, tail[2]], [-2, 2.08, -3.64]], [0, .035, 0], deck, .7)
  beam(g, nose, tail, .11, .14, weathered)
  const soot = new T.MeshLambertMaterial({ map: canvasMap(16, 16, c => { c.fillStyle = '#0e0b07'; c.fillRect(0, 0, 16, 16) }) })
  for (const y of [2.055, 1.93]) beam(g, [nose[0] + .056, y, nose[2]], [tail[0] + .056, y, tail[2]], .012, .022, soot)
  beam(g, [nose[0] - .03, 2.1, nose[2]], [tail[0] - .03, 2.1, tail[2]], .05, .05, wood)
  for (const [z, x] of [[-1.9, -.79], [-2.75, -.49], [-3.55, -.2]]) beam(g, [-2, 2.04, z], [x, 2.04, z], .09, .09, timber)
  beam(g, at(88, 95, -2.95), at(276, 22, -2.2), .09, .085, weathered)
  beam(g, [nose[0] + .045, 1.906, nose[2]], [tail[0] + .045, 1.906, tail[2]], .024, .012, art('noodle-kraft', '#a08c62'))
  const hung = ['#48432f', '#565040', '#3a3628'].map((tone, i) => new T.MeshLambertMaterial({ side: T.DoubleSide, map: canvasMap(64, 64, c => {
    const k = random(90 + i)
    c.fillStyle = tone
    c.fillRect(0, 0, 64, 64)
    for (let j = 0; j < 120; j++) {
      c.fillStyle = k() < .5 ? '#00000024' : '#d0c8a818'
      c.fillRect(k() * 64, k() * 64, 1 + k() * 12, 1 + k() * 3)
    }
  }) }))
  // Each rag is caught at its top and hangs in loose folds to a ragged hem.
  for (const [n, [u, v, z, w, h]] of ([[484, 80, -2.9, .18, .13], [500, 100, -3.1, .14, .17], [384, 28, -2.28, .17, .11], [466, 72, -2.7, .12, .09], [508, 108, -3.2, .09, .14]] as const).entries()) {
    const geo = new T.PlaneGeometry(w, h, 16, 10), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) / w, y = p.getY(i) / h + .5
      p.setXYZ(i, x * w * (.45 + .55 * Math.max(0, 1 - y) ** .6), (y - 1) * h * (1 + .22 * Math.sin(x * 9 + n)) - .02 * x * x, .022 * Math.sin(x * 17 + n * 2) * (1 - y * .6) + .008 * Math.sin(y * 9 + x * 5))
    }
    geo.computeVertexNormals()
    const cloth = place(g, new T.Mesh(geo, hung[n % 3]), ...at(u, v, z), .2)
    for (let i = 0; i < 7; i++) {
      const x = w * (-.45 + i * .15), y = -h * (.8 + .25 * Math.sin(i * 5 + n))
      wire(cloth, [[x, y, .01], [x + .012 * Math.sin(i * 3), y - .03, .012], [x + .006, y - .05 - (i % 3) * .018, .008]], .0012, hung[(n + 1) % 3])
    }
  }
  for (const [u, v] of [[480, 96], [460, 80]]) rag(g, ...at(u, v, -3.1), .14, .06, u, hung[0]).rotation.z = 1.2
  rod(g, at(120, 128, -2.9), at(400, 62, -2.45), .011, new T.MeshLambertMaterial({ map: canvasMap(32, 8, c => { c.fillStyle = '#242724'; c.fillRect(0, 0, 32, 8); c.fillStyle = '#6a706830'; for (let i = 0; i < 32; i += 7) c.fillRect(i, 0, 3, 8) }) }), 8)
  for (const [u, v, turn] of [[480, 96, 1.3], [460, 80, 1.1]]) rag(g, ...at(u, v, -3.05), .17, .08, u, art('noodle-sack', '#b4ae98')).rotation.z = turn
  carton(g, -.72, 2.11, -2.62, .36, .25, .3, card, art('noodle-carton', '#c9b896'), .28)
  carton(g, -.93, 2.11, -2.2, .34, .18, .3, card2, undefined, .2)
  carton(g, -.5, 2.11, -3.12, .3, .2, .3, card2, art('noodle-carton', '#8a7a60'), .3)
  carton(g, -1.45, 2.115, -2.4, .5, .3, .4, card2, undefined, -.1)
  bag(g, ...at(487, 24, -2.6), .06, .1, '#c8c8bc', 21)
  // Old wiring and torn paper hanging off the edge.
  const edgeAt = (t: number, drop = 0): Point => [nose[0] + (tail[0] - nose[0]) * t + .06, 1.98 - drop, nose[2] + (tail[2] - nose[2]) * t]
  for (const [a, b, sag, c] of [[0, .42, .09, '#8a7c4c'], [.2, .75, .13, '#15120f'], [.4, .8, .08, '#8a8260'], [.55, .86, .16, '#4a4020']] as const)
    wire(g, [edgeAt(a), edgeAt((a * 2 + b) / 3, sag), edgeAt((a + b * 2) / 3, sag * .8), edgeAt(b, .02)], .004, c)
  for (const [t, s] of [[.3, .02], [.72, .032], [.9, .042]]) {
    const scrap = rag(g, ...edgeAt(t, .05), s * 2, s * 1.6, Math.round(t * 40), art('noodle-sack', '#746c5a'))
    scrap.rotation.z = 1.1
  }
  said('shop-noodle-cartons')

  // The wire wall fan on its post, with its flex.
  const fan = place(g, new T.Group(), ...at(544, 143, -3.36), -.92)
  fan.scale.setScalar(1.12)
  const steel = new T.MeshLambertMaterial({ map: canvasMap(8, 8, c => { c.fillStyle = '#3c4c40'; c.fillRect(0, 0, 8, 8); c.fillStyle = '#26281e'; c.fillRect(0, 0, 3, 3); c.fillRect(4, 5, 4, 2) }) })
  const green = new T.MeshLambertMaterial({ map: canvasMap(8, 8, c => { c.fillStyle = '#1c2a24'; c.fillRect(0, 0, 8, 8) }), side: T.DoubleSide })
  const hoop = (radius: number, gauge: number, z: number) => place(fan, new T.Mesh(new T.TorusGeometry(radius, gauge, 5, 40), steel), 0, 0, z)
  for (const [radius, z, gauge] of [[.175, -.035, .008], [.175, .035, .008], [.11, .098, .0025], [.045, .112, .007], [.12, -.085, .003]]) hoop(radius, gauge, z)
  for (let i = 0; i < 34; i++) {
    const a = i / 34 * Math.PI * 2, x = Math.cos(a), y = Math.sin(a)
    wire(fan, [[x * .045, y * .045, .112], [x * .11, y * .11, .098], [x * .16, y * .16, .064], [x * .17, y * .17, .035], [x * .17, y * .17, -.035], [x * .13, y * .13, -.08], [x * .06, y * .06, -.1]], .0019, steel)
  }
  for (let i = 0; i < 4; i++) {
    const blade = place(fan, new T.Mesh(new T.SphereGeometry(1, 14, 8), green), Math.cos(i * 1.57 + .4) * .082, Math.sin(i * 1.57 + .4) * .082, .045)
    blade.scale.set(.092, .066, .009)
    blade.rotation.set(.4, 0, i * 1.57 + .75, 'ZXY')
  }
  rod(fan, [0, 0, -.19], [0, 0, .03], .052, green, 18)
  rod(fan, [0, 0, .02], [0, 0, .118], .028, steel, 14)
  rod(fan, [0, -.02, -.15], [0, -.2, -.17], .022, green, 8)
  box(fan, [0, -.23, -.18], [.1, .09, .06], green)
  // Cords and grey lint knotted round the cage and bracket.
  for (const [a, b, c] of [[[-.12, .12, 0], [-.2, .02, .06], [-.14, -.22, 0]], [[.02, .18, -.03], [-.1, .24, 0], [-.19, .1, -.05]], [[-.1, -.14, 0], [-.04, -.3, .03], [.02, -.24, -.14]], [[.1, .15, 0], [.2, .2, -.1], [.14, .34, -.15]]] as Point[][])
    wire(fan, [a, b, c], .0045, '#181a16')
  for (const [a, b, c, d] of [[[-.17, .03, .02], [-.25, -.04, .05], [-.22, -.2, .02], [-.28, -.33, 0]], [[-.12, .12, .03], [-.23, .16, .02], [-.27, .02, .01], [-.2, -.14, 0]], [[-.1, -.14, .04], [-.17, -.24, .05], [-.1, -.3, .02], [-.14, -.42, 0]]] as Point[][])
    wire(fan, [a, b, c, d], .0065, '#22261e')
  const grey = new T.MeshLambertMaterial({ color: '#8c9084', transparent: true, opacity: .5, depthWrite: false }), m = random(81)
  for (let i = 0; i < 54; i++) {
    const [u, v] = [[506, 112], [508, 165], [514, 185]][i % 3]
    const clump = place(g, new T.Mesh(new T.IcosahedronGeometry(1, 0), grey), ...at(u + (m() - .5) * 11, v + (m() - .5) * 20, -3.18))
    clump.scale.set(.003 + m() * .012, .002 + m() * .007, .003)
    clump.rotation.z = m() * 3
  }
  for (const path of [[[506, 130], [496, 160], [502, 205], [490, 240]], [[508, 175], [498, 190], [503, 215], [515, 200], [508, 175]]])
    wire(g, path.map(([u, v]) => at(u, v, -3.16)), .0036, '#2c3228')
  // Cobweb and lint caught across the lower left of the cage.
  const web = new T.MeshLambertMaterial({ color: '#8a8c80', transparent: true, opacity: .4, depthWrite: false })
  const k = random(77)
  for (let i = 0; i < 26; i++) {
    const a = 3.0 + k() * 1.9, far = .09 + k() * .09
    const tuft = place(fan, new T.Mesh(new T.IcosahedronGeometry(1, 0), web), Math.cos(a) * far, Math.sin(a) * far, .03 + k() * .06)
    tuft.scale.set(.006 + k() * .018, .004 + k() * .01, .004)
    tuft.rotation.z = k() * 3
    wire(fan, [[Math.cos(a) * .175, Math.sin(a) * .175, .035], [Math.cos(a) * far - .02, Math.sin(a) * far - .02, .05 + k() * .04], [Math.cos(a + .5) * .17, Math.sin(a + .5) * .17, .03]], .0009, '#7a7c70')
  }
  box(g, [.08, 1.35, -3.64], [.07, 2.7, .04], timber)
  for (const [u, c] of [[497, '#15120f'], [510, '#3a3024']] as const)
    wire(g, [at(u, 60, -3.45), at(u + 6, 150, -3.42), at(u - 4, 215, -3.45), at(u + 2, 262, -3.55)], .006, c)
  // The upright pipe right of the maker, the red paper slip and rags hung on the back wall.
  rod(g, at(820, -20, -2.9), at(818, 270, -2.9), .022, dark, 8)
  const slip = at(598, 148, -3.64)
  box(g, [slip[0], slip[1], -3.652], [.14, .17, .006], new T.MeshStandardMaterial({ color: '#7a241a', roughness: .9 }))
  for (const [u, v, c, s] of [[713, 148, '#2c3a4c', 1], [726, 155, '#8a8a84', .7], [737, 146, '#3c4a5a', .85]] as const)
    rag(g, ...at(u, v, -3.6), .09, .28 * s, u, art('noodle-sack', c)).rotation.x = Math.PI / 2
  for (let i = 0; i < 5; i++) wire(g, [at(560 + i * 60, -30, -3.6), at(600 + i * 52, 60 + (i % 3) * 30, -3.55), at(640 + i * 40, 100 + (i % 2) * 70, -3.62)], .007, i % 2 ? '#1a1612' : '#3a2e1c')
  said('shop-noodle-workroom')

  // The lane stands its mixer and cutter at .9 m behind the table: give them a bench.
  box(g, [1.3, .87, -3.33], [1.2, .05, .46], wood)
  for (const x of [.73, 1.87]) for (const z of [-3.52, -3.14]) box(g, [x, .43, z], [.05, .86, .05], dark)
  carton(g, 1.02, 0, -3.34, .44, .5, .36, card2)
  said('shop-noodle-workroom')

  // The two tubes that show in the top corners.
  // Brightest along the middle of the glass, greyer at its rounded sides.
  const lit = new T.MeshBasicMaterial({ toneMapped: false, map: canvasMap(128, 4, c => {
    for (let x = 0; x < 128; x++) {
      const facing = Math.max(0, Math.cos(x / 128 * Math.PI * 2)), v = Math.round(130 + 125 * facing ** .6)
      c.fillStyle = 'rgb(' + (v - 10) + ',' + v + ',' + (v - 22) + ')'
      c.fillRect(x, 0, 1, 4)
    }
  }) })
  for (const [a, b] of [[[-1.98, 1.74, -1.9], [-1.42, 1.598, -1.9]], [[1.39, 1.855, -1.9], [1.8, 2.21, -1.9]]] as [Point, Point][]) {
    const along = new T.Vector3(...b).sub(new T.Vector3(...a)).normalize()
    const past = (p: Point, d: number): Point => [p[0] + along.x * d, p[1] + along.y * d, p[2]]
    rod(g, a, b, .036, lit, 14)
    beam(g, [past(a, -.03)[0], a[1] + .058, a[2] - .035], [past(b, .09)[0], past(b, .09)[1] + .058, b[2] - .035], .085, .045, art('noodle-iron', '#a4a896'))
    for (const [p, d] of [[a, -.022], [b, .022]] as const) {
      rod(g, p, past(p, d * 2), .042, art('noodle-iron', '#8c9082'), 10)
      rod(g, past(p, d * 2), past(p, d * 2.8), .012, dark, 6)
    }
    rod(g, [a[0] + (b[0] - a[0]) * .3, a[1] + (b[1] - a[1]) * .3 - .06, a[2]], [b[0], b[1] - .058, b[2]], .017, lit, 10)
    box(g, past(b, .06), [.055, .12, .07], art('noodle-iron', '#7c8072'))
    wire(g, [past(b, .06), [b[0] + .1, b[1] + .07, b[2] - .05], [b[0] + .08, b[1] + .2, b[2] - .08]], .005, '#141210')
    // Old cobweb gathered grey under the fitting, mostly towards one end.
    const fluff = new T.MeshLambertMaterial({ color: '#76786a', transparent: true, opacity: .5, depthWrite: false }), k = random(Math.round(a[0] * 100) + 500)
    for (let i = 0; i < 34; i++) {
      const t = k() ** .6, x = a[0] + (b[0] - a[0]) * t + .03 * (k() - .5), y = a[1] + (b[1] - a[1]) * t - .045 - k() * k() * .06
      const tuft = place(g, new T.Mesh(new T.IcosahedronGeometry(1, 0), fluff), x, y, a[2] - .02 - k() * .03)
      tuft.scale.set(.006 + k() * .022, .003 + k() * .012, .004)
      tuft.rotation.z = k() * 3
      if (i % 3 === 0) wire(g, [[x, y, a[2] - .03], [x + .02 * (k() - .3), y - .02 - k() * .06, a[2] - .03]], .001, '#6a6c60')
    }
  }
  said('shop-tube-light')
  light(g, [-1.45, 1.6, -1.8], '#d4f0d8', 2.6, 3.4)
  light(g, [.55, 1.72, -1.2], '#ffd39a', 2.9, 3)
  light(g, [-.35, 1.5, -.55], '#ffc590', 2, 2.8)
  light(g, [-.3, 1.8, -2.75], '#d8e0c8', .8, 3)
}

// A small tin or bottle standing at the given base.
function drum(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, material: T.Material) {
  place(g, new T.Mesh(new T.CylinderGeometry(radius, radius, height, 14), material), x, y + height / 2, z)
}
