import { sections } from '../../kwong-ming/workshop/said'
import { T, box, rod, plaster, place, random, canvasMap, wire } from './kit'
import { glossy } from '../../../../materials/shop-reflection'
import { reclaimed } from '../../../../materials/reclaimed'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { grimy, floured } from './flour-wear'
import { bag } from './crumple'
import { artMaterial } from './art'

// The working front of the noodle workshop: roller, wrapping table and what is on it, and the desk corner.
// Positions are read off study-8 and study-7 through the matched cameras.
const tins = new Map<string, T.Material>()
export const tin = (color: string) => tins.get(color) ?? tins.set(color, glossy({ color }, .2)).get(color)!
let dusted: T.MeshStandardMaterial | undefined
export const flour = () => dusted ??= floured(71)

const paints = new Map<string, T.MeshStandardMaterial>()
const mat = (color: string, roughness = .7, metalness = 0, more: T.MeshStandardMaterialParameters = {}) => {
  const key = color + roughness + metalness + JSON.stringify(more)
  if (!paints.has(key)) paints.set(key, new T.MeshStandardMaterial({ color, roughness, metalness, ...more }))
  return paints.get(key)!
}
// A painted texture with its own finish.
const skin = (name: string, tint = '#ffffff', roughness = .6, metalness = 0, repeat = 1, flat = false) => {
  const key = name + tint + roughness + metalness + repeat + flat
  if (!paints.has(key)) {
    const m = artMaterial(name).clone()
    m.color.set(tint)
    m.roughness = roughness
    m.metalness = metalness
    m.flatShading = flat
    if (repeat !== 1) {
      m.map = m.map!.clone()
      m.map.repeat.set(repeat, repeat)
      m.map.wrapS = m.map.wrapT = T.RepeatWrapping
      m.map.needsUpdate = true
    } else if (m.map) m.map.wrapT = T.RepeatWrapping
    paints.set(key, m)
  }
  return paints.get(key)!
}
// Grey powder caked on a dull surface: pale grains and bare patches.
const caked = (base: string, pale: string, seed: number, amount = 1, roughness = .9, metalness = .1) => {
  const key = 'caked' + base + pale + seed + amount + roughness + metalness
  if (!paints.has(key)) {
    const map = canvasMap(256, 256, c => {
      const r = random(seed)
      c.fillStyle = base
      c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 70 * amount; i++) {
        const x = r() * 256, y = r() * 256, reach = 8 + r() * 36
        const blot = c.createRadialGradient(x, y, 0, x, y, reach)
        blot.addColorStop(0, pale + 'b0')
        blot.addColorStop(1, pale + '00')
        c.fillStyle = blot
        c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
      }
      for (let i = 0; i < 3200 * amount; i++) {
        c.fillStyle = i % 4 ? pale + '80' : '#14100c60'
        c.fillRect(r() * 256, r() * 256, 1 + r() * 2.4, 1 + r() * 2.4)
      }
    })
    paints.set(key, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.4, roughness, metalness }))
  }
  return paints.get(key)!
}

// A single instance is left alone by the room's flour pass, so glossy things stay glossy.
function bare(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const mesh = new T.InstancedMesh(geometry, material, 1)
  mesh.setMatrixAt(0, new T.Matrix4())
  mesh.userData.live = true
  return place(g, mesh, x, y, z)
}
// Matted grime: soft smears drawn out sideways with fine grit, no round dots.
const matted = (base: string, pale: string, dark: string, seed: number, roughness = .85, metalness = .15, stretch = 1) => {
  const key = 'matted' + base + pale + dark + seed + roughness + metalness + stretch
  if (!paints.has(key)) {
    const map = canvasMap(256, 256, c => {
      const r = random(seed)
      c.fillStyle = base
      c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 2400; i++) {
        c.strokeStyle = (i % 3 ? pale : dark) + (i % 5 ? '30' : '70')
        c.lineWidth = .6 + r() * 2.4
        const x = r() * 256, y = r() * 256, a = (r() - .5) * (stretch > 1 ? .3 : 6), length = (2 + r() * 14) * stretch
        c.beginPath()
        c.moveTo(x, y)
        c.quadraticCurveTo(x + Math.cos(a) * length / 2 + r() * 4 - 2, y + Math.sin(a) * length / 2 + r() * 4 - 2, x + Math.cos(a) * length, y + Math.sin(a) * length)
        c.stroke()
      }
    })
    paints.set(key, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, roughness, metalness }))
  }
  return paints.get(key)!
}

// Large soft patches and fine grit: powder settled on metal or plastic.
const patchy = (base: string, pale: string, seed: number, roughness = .6, metalness = .3, amount = 1, lift = '#000000') => {
  const key = 'patchy' + base + pale + seed + roughness + metalness + amount + lift
  if (!paints.has(key)) {
    const map = canvasMap(256, 256, c => {
      const r = random(seed)
      c.fillStyle = base
      c.fillRect(0, 0, 256, 256)
      for (let i = 0; i < 110 * amount; i++) {
        const x = r() * 256, y = r() * 256, reach = 6 + r() * r() * 50
        const blot = c.createRadialGradient(x, y, 0, x, y, reach)
        blot.addColorStop(0, (i % 3 ? pale : '#100c08') + '60')
        blot.addColorStop(1, (i % 3 ? pale : '#100c08') + '00')
        c.fillStyle = blot
        c.fillRect(x - reach, y - reach, reach * 2, reach * 2)
      }
      for (let i = 0; i < 2600 * amount; i++) {
        c.fillStyle = i % 2 ? pale + '48' : '#00000030'
        c.fillRect(r() * 256, r() * 256, 1 + r() * 1.5, 1 + r() * 1.5)
      }
    })
    paints.set(key, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .8, roughness, metalness, emissive: lift }))
  }
  return paints.get(key)!
}
function many(g: T.Object3D, geometry: T.BufferGeometry, material: T.Material, at: T.Object3D[]) {
  const mesh = new T.InstancedMesh(geometry, material, at.length)
  at.forEach((one, i) => {
    one.updateMatrix()
    mesh.setMatrixAt(i, one.matrix)
  })
  mesh.userData.live = true
  g.add(mesh)
  return mesh
}

// Loose yellow noodles lying in a heap: many short strands, thicker towards the middle.
let strands: { geometry: T.BufferGeometry, material: T.Material } | undefined
export function heap(g: T.Object3D, x: number, y: number, z: number, rx: number, rz: number, tall: number, count: number, seed: number) {
  strands ??= { geometry: new T.TubeGeometry(new T.CatmullRomCurve3([[-.05, 0, 0], [-.025, .007, .018], [0, -.004, -.012], [.025, .008, .015], [.05, 0, -.006]].map(p => new T.Vector3(...p))), 4, .0021, 3), material: new T.MeshStandardMaterial({ color: '#ffffff', roughness: .75 }) }
  const r = random(seed), mesh = new T.InstancedMesh(strands.geometry, strands.material, count)
  const at = new T.Object3D(), tone = new T.Color()
  for (let i = 0; i < count; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r())
    at.position.set(Math.cos(a) * d * rx, .006 + r() * tall * (1 - d * d), Math.sin(a) * d * rz)
    at.rotation.set((r() - .5) * .8, r() * Math.PI * 2, (r() - .5) * .8)
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
    mesh.setColorAt(i, tone.setHSL(.106 + r() * .014, .74, .46 + r() * .26))
  }
  mesh.name = 'heap'
  // Instanced and moving parts stay out of the lane's geometry bake.
  mesh.userData.live = true
  place(g, mesh, x, y, z)
}

// All the loose heaps under one name become one instanced mesh, their strands taken in turn so that drawing only
// the first half thins every heap alike.
export function gather(g: T.Object3D) {
  const found = new Map<string, T.InstancedMesh[]>()
  for (const child of g.children) if (child instanceof T.InstancedMesh && child.name === 'heap') {
    const id = child.userData.doc ?? ''
    found.set(id, [...found.get(id) ?? [], child])
  }
  const matrix = new T.Matrix4(), tone = new T.Color()
  for (const [id, heaps] of found) {
    const one = new T.InstancedMesh(heaps[0].geometry, heaps[0].material, heaps.reduce((n, h) => n + h.count, 0))
    for (let i = 0, at = 0; at < one.count; i++) for (const part of heaps) {
      if (i >= part.count) continue
      part.getMatrixAt(i, matrix)
      part.getColorAt(i, tone)
      part.updateMatrix()
      one.setMatrixAt(at, matrix.premultiply(part.matrix))
      one.setColorAt(at++, tone)
    }
    one.userData = { live: true, doc: id }
    g.add(one)
    for (const part of heaps) g.remove(part)
  }
}

// Smooth repeatable lumps for crumpled and caked things.
const lump = (x: number, y: number, z: number) => (Math.sin(x * 13.1 + y * 7.7 + z * 3.3) + Math.sin(y * 17.3 - z * 11.9 + x * 5.1) + Math.sin(z * 23.7 + x * 19.3 - y * 9.1)) / 3

// Fine noodles wound into mounds: a painted core with curly strands standing off it.
function nests(g: T.Object3D) {
  const mounds = [[.432, -.835, .07, .062], [.556, -.865, .086, .086], [.712, -.838, .102, .05]] as const
  const core = skin('noodle-noodles', '#f0a840', .65, 0, 2)
  mounds.forEach(([x, z, radius, tall], n) => {
    const dome = new T.SphereGeometry(1, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2), at = dome.attributes.position
    for (let i = 0; i < at.count; i++) {
      const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), k = 1 + .17 * lump(px * 1.6 + n, py * 1.4, pz * 1.5)
      at.setXYZ(i, px * radius * k, py * tall * k, pz * radius * .9 * k)
    }
    dome.computeVertexNormals()
    place(g, new T.Mesh(dome, core), x, .9, z)
  })
  const curl = new T.CatmullRomCurve3([[-.032, 0, 0], [-.018, .004, .016], [.002, .001, -.004], [-.006, .005, -.017], [.016, .003, -.006], [.03, 0, .012]].map(p => new T.Vector3(...p)))
  const count = 2700, mesh = new T.InstancedMesh(new T.TubeGeometry(curl, 9, .00105, 3), mat('#ffffff', .55), count)
  const r = random(77), at = new T.Object3D(), tone = new T.Color(), up = new T.Vector3(0, 1, 0), out = new T.Vector3()
  for (let i = 0; i < count; i++) {
    if (i >= 2400) {
      // Strays spilt on the plate and hanging over the lip.
      const x = .35 + r() ** 1.3 * .62, lip = i % 4 === 0
      at.position.set(x, lip ? .929 : .904, lip ? -.755 + (x - .32) * .121 : -.79 - r() * .17)
      at.rotation.set(0, r() * Math.PI, 0)
      at.scale.setScalar(.6 + r() * .7)
      at.updateMatrix()
      mesh.setMatrixAt(i, at.matrix)
      mesh.setColorAt(i, tone.setHSL(.095 + r() * .014, .9, .46 + r() * .24))
      continue
    }
    const [x, z, radius, tall] = mounds[i % 3], a = r() * Math.PI * 2, h = r() ** .8, d = Math.sqrt(1 - h * h) * (i % 17 ? 1 : 1.25)
    const k = 1.02 + r() * .1
    at.position.set(x + Math.cos(a) * d * radius * k, .902 + h * tall * k, z + Math.sin(a) * d * radius * .9 * k)
    out.set(Math.cos(a) * d / radius, h / tall, Math.sin(a) * d / radius).normalize()
    at.quaternion.setFromUnitVectors(up, out)
    at.rotateY(r() * Math.PI * 2)
    at.scale.setScalar(.7 + r() * .6)
    at.updateMatrix()
    mesh.setMatrixAt(i, at.matrix)
    mesh.setColorAt(i, tone.setHSL(.092 + r() * .016, .92, .44 + r() * .28))
  }
  mesh.userData.live = true
  g.add(mesh)
}

// The sheeting roller. Local +X runs along the rolls to the near end frame at 0, +Z towards the camera side.
function roller(g: T.Object3D) {
  const cast = patchy('#6a5d50', '#d4cab6', 34, .75, .25, 2.2), dark = skin('noodle-iron', '#8a8782', .5, .5)
  const bar = patchy('#7e7874', '#d8d2ca', 33, .4, .45), black = mat('#141311', .45, .4), steel = mat('#5d5a54', .4, .6)
  const flourPaste = caked('#4c4238', '#b8ae9a', 32, .7)
  const plate = (x: number, points: readonly (readonly [number, number])[], back: number, depth: number, material: T.Material) => {
    const shape = new T.Shape(points.map(p => new T.Vector2(...p)))
    const geometry = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: .045, bevelSize: .022, bevelSegments: 5 })
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3)
    place(g, new T.Mesh(geometry, material), x, 0, back)
  }
  const block = [[-.08, .975], [.025, .985], [.105, .945], [.098, .8], [.078, .66], [-.045, .645], [-.11, .74], [-.085, .86]] as const
  plate(0, block, -.15, .15, cast)
  // Sand-cast pitting stands proud of the face, rust gathers along the edges.
  const pit = random(36), rust = patchy('#4a2614', '#8a5830', 37, .85, .2), flakes: T.Object3D[] = [], grain: T.Object3D[] = []
  for (let i = 0; i < 200; i++) {
    const one = new T.Object3D(), n = Math.floor(pit() * block.length), a = block[n], b = block[(n + 1) % block.length], t = pit()
    one.position.set(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, .012 + pit() * .03)
    one.scale.set(.004 + pit() * .008, .004 + pit() * .008, .006)
    flakes.push(one)
  }
  for (let i = 0; i < 380; i++) {
    const one = new T.Object3D()
    one.position.set(-.075 + pit() * .16, .67 + pit() * .29, .044)
    one.rotation.set(pit() * 3, pit() * 3, 0)
    one.scale.setScalar(.0022 + pit() * pit() * .0055)
    grain.push(one)
  }
  many(g, new T.DodecahedronGeometry(1), rust, flakes)
  many(g, new T.TetrahedronGeometry(1), cast, grain)
  plate(-.78, block, -.15, .15, dark)
  // One thick boss round the big bar's end.
  rod(g, [-.035, .866, .07], [.015, .866, .07], .056, cast, 28)
  // Three smooth bars, the upper two ending in collars against the casting.
  const run = (from: [number, number, number], to: [number, number, number], radius: number, material: T.Material) => rod(g, from, to, radius, material, 20)
  run([-.8, .86, -.02], [-.06, .91, -.02], .025, bar)
  run([-.092, .908, -.02], [-.072, .909, -.02], .029, steel)
  run([-.8, .806, .07], [-.005, .866, .07], .042, bar)
  place(g, new T.Mesh(new T.SphereGeometry(.042, 18, 12), bar), -.005, .866, .07).scale.x = .55
  run([-.8, .7, -.02], [-.1, .772, -.02], .031, bar)
  run([-.125, .77, -.02], [-.105, .772, -.02], .034, steel)
  // One black drum with shallow grooves, and the floured lip board under it.
  // Banded wear: greasy black with paler rings where the dough has rubbed it.
  const gloss = new T.MeshStandardMaterial({ roughness: .3, metalness: .4, emissive: '#0c0b0a', map: canvasMap(64, 512, c => {
    const r = random(35)
    c.fillStyle = '#3a3835'
    c.fillRect(0, 0, 64, 512)
    for (let y = 0; y < 512; y += 3 + r() * 14) {
      c.fillStyle = ['#6e6a6260', '#1a191760', '#8a857a30', '#28262290'][Math.floor(r() * 4)]
      c.fillRect(0, y, 64, 2 + r() * 9)
    }
  }) })
  const from = new T.Vector3(-.8, .497, .13), to = new T.Vector3(-.005, .642, .13), along = to.clone().sub(from)
  const drumBody = bare(g, new T.CylinderGeometry(.063, .063, along.length(), 36), gloss)
  drumBody.position.copy(from).addScaledVector(along, .5)
  drumBody.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), along.clone().normalize())
  // Its rounded end, collar and journal at the bearing.
  // (its end face, collar and journal, carried in a bearing block)
  bare(g, new T.SphereGeometry(.063, 28, 18), gloss, to.x, to.y, to.z).scale.x = .25
  const axis = (d: number): [number, number, number] => [to.x + d * .985, to.y + d * .172, to.z]
  run(axis(.008), axis(.026), .048, bar)
  run(axis(.026), axis(.075), .021, steel)
  run(axis(.072), axis(.084), .029, bar)
  const bearing = axis(.05)
  box(g, [bearing[0], bearing[1] - .045, bearing[2] - .004], [.036, .1, .07], cast)
  for (const dz of [-.025, .025]) place(g, new T.Mesh(new T.SphereGeometry(.009, 8, 6), steel), to.x + .07, to.y - .03, to.z + dz)
  const slope = Math.atan2(.147, .84)
  box(g, [-.375, .5, .175], [.87, .02, .07], flourPaste).rotation.z = slope
  box(g, [-.375, .48, .2], [.87, .02, .022], dark).rotation.z = slope
  // Under the rolls: a shadowed back plate, toothed wheels and the floured canvas cover with its black post.
  box(g, [-.39, .46, -.13], [.74, .34, .03], black)
  for (const [x, y, radius] of [[-.04, .52, .075], [-.2, .44, .05], [-.62, .4, .09]] as const) {
    const wheel = place(g, new T.Mesh(new T.TorusGeometry(radius, .012, 6, 28), dark), x, y, -.08)
    for (let i = 0; i < 6; i++) rod(wheel, [0, 0, 0], [Math.cos(i * 1.047) * radius, Math.sin(i * 1.047) * radius, 0], .008, dark, 5)
    for (let i = 0; i < 16; i++) box(wheel, [Math.cos(i * .3927) * (radius + .014), Math.sin(i * .3927) * (radius + .014), 0], [.012, .012, .02], dark)
  }
  const cloth = new T.PlaneGeometry(.5, .4, 20, 16), at = cloth.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), sag = .5 - y / .4
    at.setXYZ(i, x * (1 + .06 * sag), y + x * .12 + .012 * lump(x * 2, y, 0), .028 * lump(x, y * .6, .3) * sag + .035 * sag)
  }
  cloth.computeVertexNormals()
  const sacking = skin('noodle-sack', '#ded9cc', .9).clone()
  sacking.side = T.DoubleSide
  place(g, new T.Mesh(cloth, sacking), -.235, .31, .075)
  box(g, [.04, .23, .13], [.05, .46, .05], black)
  place(g, new T.Mesh(new T.SphereGeometry(.032, 12, 8), dark), .04, .46, .13)
  // Motor casing behind the bars.
  place(g, new T.Mesh(new RoundedBoxGeometry(.24, .15, .16, 3, .055), black), -.34, .9, -.19)
  rod(g, [-.5, .91, -.19], [-.45, .91, -.19], .055, dark, 16)
  rod(g, [-.22, .93, -.19], [-.14, .93, -.19], .03, steel, 10)
  // The dark upright rails at both ends of the near view.
  for (const x of [.128, .152]) box(g, [x, .93, -.03], [.016, .4, .03], dark)
  box(g, [.14, 1.125, -.03], [.045, .018, .034], dark)
  box(g, [.11, .75, -.03], [.07, .03, .05], dark)
  box(g, [-.415, .79, .12], [.045, .34, .035], black)
  for (const y of [.65, .81, .93]) rod(g, [-.415, y, .12], [-.415, y, .15], .018, dark, 8)
  // Knobs, a spring and bolts on the casting.
  for (const [x, y] of [[.12, .7], [.135, .66], [.115, .625]] as const) rod(g, [x - .02, y, -.02], [x + .02, y - .004, .02], .019, steel, 10)
  for (let i = 0; i < 6; i++) place(g, new T.Mesh(new T.TorusGeometry(.016, .004, 4, 12), steel), .12, .73 + i * .011, .01, 0).rotation.x = Math.PI / 2
  // A small steel guard loop behind the bars.
  wire(g, [[.0, .8, -.12], [.0, .95, -.12], [.07, .965, -.12], [.135, .95, -.12], [.135, .8, -.12]], .006, '#77756c')
}

// The wrapping table: an L of worn steel plate so the desk has its corner, with a raised rim and a deep side rail.
function table(g: T.Object3D) {
  const corners = [[.32, -.735], [1.18, -.632], [1.18, -1.39], [1.72, -1.39], [1.72, -1.76], [.445, -1.76]] as const
  const shape = new T.Shape(corners.map(([x, z]) => new T.Vector2(x, -z)))
  const top = new T.ExtrudeGeometry(shape, { depth: .03, bevelEnabled: false })
  top.rotateX(-Math.PI / 2)
  place(g, new T.Mesh(top, skin('noodle-tabletop', '#e2ddd2', .5, .35, 1.3)), 0, .87, 0)
  const wood = skin('noodle-iron', '#c4ad8c', .65, .25), side = skin('noodle-iron', '#77706a', .55, .4)
  const worn = caked('#6a6256', '#cfc6b2', 41, .6, .5, .3)
  corners.forEach(([ax, az], i) => {
    const [bx, bz] = corners[(i + 1) % corners.length]
    const length = Math.hypot(bx - ax, bz - az), yaw = -Math.atan2(bz - az, bx - ax)
    const edge = place(g, new T.Group(), (ax + bx) / 2, 0, (az + bz) / 2, yaw)
    // The corners run clockwise seen from above, so local +Z points out of the table.
    const out = 1
    place(edge, new T.Mesh(new RoundedBoxGeometry(length + .03, .05, .04, 2, .008), wood), 0, .9, out * -.012)
    box(edge, [0, .866, out * .012], [length + .03, .016, .03], worn)
    box(edge, [0, .85, out * .004], [length + .01, .018, .024], side)
    box(edge, [0, .755, out * -.012], [length, .175, .022], side)
    box(edge, [0, .665, out * -.006], [length, .022, .03], wood)
  })
  for (const [x, z] of [[.36, -.775], [1.14, -.68], [1.68, -1.43], [1.68, -1.72], [.485, -1.72], [1.14, -1.43]]) {
    box(g, [x, .43, z], [.06, .86, .06], side)
  }
  // Bolt heads and the brace at the near left leg, and a flattened carton tucked underneath.
  for (const y of [.63, .73, .8]) rod(g, [.37, y, -.75], [.37, y, -.732], .014, worn, 8)
  rod(g, [.375, .69, -.73], [.56, .28, -.76], .009, side, 8)
  box(g, [.86, .17, -1.05], [.5, .3, .04], grimy('#4c3c2c', 83, { dirt: 1, flour: .2 })).rotation.x = -.18
  // Loose flour crumbs and odd noodles.
  const r = random(809)
  for (let i = 0; i < 150; i++) {
    const x = .38 + r() * .76, z = -.76 - r() * .9
    box(g, [x, .902, z], [.004 + r() * .012, .003, .004 + r() * .01], i % 4 ? '#c9c0a8' : '#c89a44').rotation.y = r() * 3
  }
  heap(g, .9, .899, -.73, .09, .045, .012, 160, 3)
}

// A parcel in creased kraft paper with tucked ends and crossed twine.
function parcel(g: T.Object3D, x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, seed: number) {
  const bundle = place(g, new T.Group(), x, y + h / 2, z, yaw)
  const geometry = new T.BoxGeometry(1, 1, 1, 12, 8, 9), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i) * 2, py = at.getY(i) * 2, pz = at.getZ(i) * 2
    const reach = Math.max(Math.abs(px), Math.abs(py), Math.abs(pz))
    const round = reach / Math.pow(Math.abs(px) ** 4 + Math.abs(py) ** 4 + Math.abs(pz) ** 4, .25)
    // The ends are gathered flat where the paper is folded in.
    const pinch = 1 - .38 * Math.abs(px) ** 5
    const k = 1 + .045 * lump(px * .3 + seed, py * .26, pz * .28)
    at.setXYZ(i, px * round * w / 2 * k, py * round * h / 2 * k * pinch, pz * round * d / 2 * k * (1 - .1 * Math.abs(px) ** 5))
  }
  geometry.computeVertexNormals()
  const kraft = skin('noodle-kraft', '#ffe0ae', .5, 0, .55, true)
  bundle.add(new T.Mesh(geometry, kraft))
  for (const s of [-1, 1]) {
    const fold = new T.Mesh(new T.ConeGeometry(h * .36, w * .13, 3), kraft)
    fold.position.set(s * w * .47, -h * .05, 0)
    fold.rotation.z = s * -Math.PI / 2
    fold.scale.z = d / h
    bundle.add(fold)
  }
  const twine = mat('#e3c27a', .3)
  const loop = (points: number[][]) => bundle.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(p[0], p[1], p[2])), true, 'catmullrom', .2), 48, .0021, 4, true), twine))
  const hh = h * .5, hd = d * .5
  for (const e of [-.17, .2]) loop([[e * w, hh * 1.02, 0], [e * w, hh * .8, hd * .83], [e * w, 0, hd * 1.04], [e * w, -hh, 0], [e * w, 0, -hd * 1.04], [e * w, hh * .8, -hd * .83]])
  loop([[0, hh * 1.05, 0], [w * .4, hh * .72, .004], [w * .51, 0, .008], [0, -hh, 0], [-w * .51, 0, .008], [-w * .4, hh * .72, .004]])
  for (const s of [-1, 1]) wire(bundle, [[.2 * w, hh * 1.04, 0], [.2 * w + s * .025, hh * 1.3, .012], [.2 * w + s * .045, hh * 1.08, .03]], .0015, '#d8b768')
}

// The ball of straw twine with its hollow centre, the loose end and a pair of scissors.
function twine(g: T.Object3D) {
  const profile = [[.0, 0], [.05, 0], [.06, .01], [.065, .034], [.066, .09], [.064, .118], [.058, .134], [.047, .14], [.024, .14], [.017, .128], [.0, .126]].map(([x, y]) => new T.Vector2(x, y))
  // Flat glossy strands wound at a steep slant, two layers crossing.
  const wound = canvasMap(512, 256, c => {
    const r = random(97)
    c.fillStyle = '#d28a18'
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 2600; i++) {
      const x = r() * 512, cross = i % 7 === 0
      c.strokeStyle = ['#eeae34', '#cf8a18', '#ffcc5c', '#bc7a14', '#e69e28', '#fff0b0'][i % 6]
      c.lineWidth = .5 + r() * .8
      for (const shift of [-1024, -512, 0, 512, 1024]) {
        c.beginPath()
        c.moveTo(x + shift, -4)
        c.lineTo(x + shift + (cross ? -330 : 300), 260)
        c.stroke()
      }
    }
  })
  const straw = new T.MeshStandardMaterial({ map: wound, bumpMap: wound, bumpScale: .7, roughness: .2, metalness: .25, emissive: '#3a2404', emissiveIntensity: .25 })
  bare(g, new T.LatheGeometry(profile, 44), straw, .848, .899, -.842).scale.set(.9, .84, .9)
  // The hollow core: shaded layers going in, with strands crossing its mouth.
  for (const [radius, color, proud] of [[.019, '#7a4a12', 0], [.0145, '#43280a', .0006], [.0095, '#120a03', .0012]] as const)
    bare(g, new T.SphereGeometry(radius, 20, 14), mat(color, .8), .844, .953, -.7798 + proud).scale.z = .14
  const r = random(98)
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, b = a + 1.2 + r() * 1.4, out = .0185 + r() * .004
    const at = (t: number, far: number): [number, number, number] => [.844 + Math.cos(t) * far, .953 + Math.sin(t) * far, -.7765 + r() * .0012]
    wire(g, [at(a, out), at((a + b) / 2, out * .86), at(b, out)], .0008, ['#f2c060', '#c88a2c', '#ffe09a'][i % 3])
  }
  // The working end pulled off the top and across to the parcel.
  wire(g, [[.8, 1.013, -.83], [.765, 1.022, -.87], [.742, 1.0, -.93], [.71, 1.02, -.98], [.69, 1.035, -1.0]], .0022, '#e8c06a')
  const steel = mat('#a9aaa2', .3, .85)
  for (const s of [-1, 1]) {
    rod(g, [.765, .906, -.955 - s * .012], [.845, .906, -.955 + s * .014], .0038, steel, 6)
    place(g, new T.Mesh(new T.TorusGeometry(.015, .0036, 5, 16), steel), .858, .906, -.955 + s * .022).rotation.x = Math.PI / 2
  }
}

// A white slatted basket full of bags, standing on a dented pot.
function basket(g: T.Object3D) {
  const white = caked('#eeeee8', '#cfccbc', 45, .2, .38, 0), here = place(g, new T.Group(), .91, .985, -1.62, -.04)
  // A rounded rectangle that flares from the base to the lip.
  const w = .41, d = .26, h = .125
  const outline = (y: number, out = 0) => {
    const k = .86 + .14 * y / h, hw = w / 2 * k + out, hd = d / 2 * k + out, c = .045
    const shape = new T.Shape()
    shape.moveTo(-hw + c, -hd)
    shape.lineTo(hw - c, -hd).quadraticCurveTo(hw, -hd, hw, -hd + c)
    shape.lineTo(hw, hd - c).quadraticCurveTo(hw, hd, hw - c, hd)
    shape.lineTo(-hw + c, hd).quadraticCurveTo(-hw, hd, -hw, hd - c)
    shape.lineTo(-hw, -hd + c).quadraticCurveTo(-hw, -hd, -hw + c, -hd)
    return shape.getSpacedPoints(84).slice(0, 84).map(p => new T.Vector3(p.x, y, p.y))
  }
  const soiled = matted('#e4e4dc', '#fbfbf6', '#7a6434', 46, .42, 0)
  const hoop = (y: number, radius: number, out = 0, material: T.Material = soiled) => here.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(outline(y, out), true), 120, radius, 8, true), material))
  hoop(h, .0115, .004)
  hoop(h - .022, .0042)
  hoop(.022, .0042)
  hoop(.008, .009)
  const foot = outline(0), lip = outline(h)
  for (let i = 0; i < 84; i++) rod(here, [foot[i].x, .008, foot[i].z], [lip[i].x, h, lip[i].z], i % 21 === 10 ? .0085 : .0031, white, 5)
  box(here, [0, .006, 0], [w * .82, .008, d * .82], white)
  // The moulded post where the long side meets the handle end.
  rod(here, [.1, 0, d * .43 + .006], [.112, h, d / 2 + .006], .0135, soiled, 10)
  const dirt = mat('#8a7446', .7), grime = random(73)
  for (let i = 0; i < 46; i++) {
    const at = i % 2 ? lip[Math.floor(grime() * 84)] : foot[Math.floor(grime() * 84)]
    const fleck = place(here, new T.Mesh(new T.SphereGeometry(1, 6, 4), dirt), at.x * 1.035, at.y + (i % 2 ? -.006 : .004), at.z * 1.05)
    fleck.scale.set(.004 + grime() * .009, .002 + grime() * .004, .003)
  }
  place(here, new T.Mesh(crushed(.07, .06, .05, 31), mat('#b02416', .45)), .155, h + .004, .03).rotation.z = .4
  // Solid corner uprights with little feet.
  for (const i of [-1, 1]) for (const j of [-1, 1]) {
    rod(here, [i * (w * .43 - .014), 0, j * (d * .43 - .014)], [i * (w / 2 - .013), h, j * (d / 2 - .013)], .0125, soiled, 8)
    rod(here, [i * (w * .43 - .022), -.012, j * (d * .43 - .022)], [i * (w * .43 - .018), .008, j * (d * .43 - .018)], .011, soiled, 8)
  }
  const r = random(71)
  for (let i = 0; i < 16; i++) {
    const x = -.14 + r() * .28, z = -.07 + r() * .13
    bag(here, x, .02 + r() * .03, z, .034 + r() * .028, .05 + r() * .05, ['#c9c7bc', '#8e8c82', '#b7b2a0', '#8a2a20'][i % 4], 300 + i)
  }
  // Newsprint bundle, a standing green bag and a red corner of a box.
  const news = paper(211, '#cfccbe', '#55544c', 14)
  place(here, new T.Mesh(crushed(.19, .1, .1, 4), news), -.05, .16, -.06, .3).rotation.z = .25
  const green = mat('#1f9a46', .25, .05)
  const strip = place(here, new T.Mesh(crushed(.062, .2, .028, 9), green), .045, .19, -.045)
  strip.rotation.z = -.16
  const red = place(here, new T.Mesh(new T.ConeGeometry(.033, .055, 3), mat('#b92e1e', .5)), .095, .155, .06)
  red.rotation.y = .4
  drum(g, .9, .9, -1.62, .075, .082, mat('#8d8d86', .35, .8))
  place(g, new T.Mesh(new T.TorusGeometry(.077, .005, 6, 28), mat('#a4a49c', .3, .85)), .9, .982, -1.62).rotation.x = Math.PI / 2
}

function drum(g: T.Object3D, x: number, y: number, z: number, radius: number, height: number, material: T.Material) {
  return place(g, new T.Mesh(new T.CylinderGeometry(radius, radius * .94, height, 24), material), x, y + height / 2, z)
}

// A crumpled lump with flat creases.
function crushed(w: number, h: number, d: number, seed: number) {
  const geometry = new T.BoxGeometry(w, h, d, 6, 8, 4), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const x = at.getX(i), y = at.getY(i), z = at.getZ(i)
    const k = 1 + .24 * lump(x / w * .5 + seed, y / h * .6, z / d * .4)
    at.setXYZ(i, x * k, y * (1 + .12 * lump(y / h + seed, x / w, z / d)), z * k)
  }
  geometry.computeVertexNormals()
  return geometry
}

function paper(seed: number, tone: string, ink: string, rows: number) {
  const key = 'paper' + seed + tone + ink + rows
  if (!paints.has(key)) paints.set(key, new T.MeshStandardMaterial({ roughness: .85, flatShading: true, map: canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = tone
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = ink
    for (let row = 0; row < rows; row++) for (let x = 14; x < 236; x += 7 + r() * 9) if (r() < .72) c.fillRect(x, 16 + row * 228 / rows, 3 + r() * 6, 3 + r() * 5)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 2 ? '#00000012' : '#ffffff20'
      c.fillRect(r() * 256, r() * 256, 2 + r() * 5, 2 + r() * 5)
    }
  }) }))
  return paints.get(key)!
}

// The carton behind the table with the glossy olive sheet bag on it, the cloth hanging off and the box above.
function corner(g: T.Object3D) {
  const card = grimy('#8c6840', 83, { flour: .3, dirt: .8 }), seam = mat('#4a3520', .9)
  box(g, [1.47, .955, -2.06], [.47, .32, .3], card)
  box(g, [1.47, .955, -1.908], [.47, .006, .003], seam)
  box(g, [1.355, .955, -1.908], [.004, .32, .003], seam)
  rod(g, [1.33, .99, -1.91], [1.33, .99, -1.902], .014, seam, 8)
  box(g, [1.47, 1.118, -1.93], [.48, .012, .05], card).rotation.x = .3
  box(g, [1.47, .39, -2.07], [.44, .78, .3], grimy('#7a5a38', 79, { carton: true, flour: .35, dirt: 1 }))
  // The bag: its outline read off the photograph, puffed out and creased.
  const outline = [[1.235, 1.27], [1.3, 1.2], [1.355, 1.175], [1.38, 1.24], [1.47, 1.29], [1.575, 1.34], [1.62, 1.3], [1.66, 1.22], [1.71, 1.17]]
  const top = (x: number) => {
    const i = Math.max(1, outline.findIndex(p => p[0] >= x))
    const [ax, ay] = outline[i - 1], [bx, by] = outline[i]
    return ay + (by - ay) * (x - ax) / (bx - ax)
  }
  const sheet = new T.PlaneGeometry(1, 1, 60, 36), at = sheet.attributes.position
  // Each crease is a ridge along a line across the sheet: sharp on top, sliding off to either side.
  const creases = [[.05, .1, .62, .95, .055], [.25, 1, .5, .15, -.042], [.45, .2, .98, .72, .05], [.55, .95, .85, .25, -.036], [0, .7, .35, .5, .03], [.7, .05, .75, .9, .028], [.1, .35, .9, .42, -.022]] as const
  for (let i = 0; i < at.count; i++) {
    const u = at.getX(i) + .5, v = at.getY(i) + .5
    const x = 1.235 + u * .475, low = x < 1.33 ? 1.27 - (x - 1.235) * 1.6 : 1.11
    const y = low + (top(x) - low) * v
    const puff = Math.sin(Math.PI * (.08 + v * .84)) * Math.sin(Math.PI * (.05 + u * .9))
    let fold = 0
    for (const [au, av, bu, bv, tall] of creases) {
      const du = bu - au, dv = bv - av, t = Math.max(0, Math.min(1, ((u - au) * du + (v - av) * dv) / (du * du + dv * dv)))
      fold += tall * Math.max(0, 1 - Math.hypot(u - au - du * t, v - av - dv * t) / .12) ** 1.3
    }
    at.setXYZ(i, x, y + fold * .25, -1.99 + .085 * puff + fold + .012 * (Math.abs(lump(u * 1.7, v * 1.3, .8)) - .2))
  }
  sheet.computeVertexNormals()
  const olive = new T.MeshStandardMaterial({ color: '#958c12', roughness: .06, metalness: .55, side: T.DoubleSide, flatShading: true, emissive: '#1f1d04' })
  bare(g, sheet, olive)
  wire(g, [[1.335, 1.14, -1.875], [1.35, 1.215, -1.86], [1.425, 1.25, -1.855], [1.5, 1.215, -1.86], [1.545, 1.125, -1.87]], .0042, '#7a5c28')
  wire(g, [[1.34, 1.14, -1.87], [1.39, 1.13, -1.86], [1.43, 1.145, -1.87]], .0036, '#7a5c28')
  // Grey cloth slumped over the carton front onto the table, a rag by the pot, and a roll of tan paper.
  const grey = mat('#625a4a', .9, 0, { side: T.DoubleSide, emissive: '#0d0b08' })
  const drape = (x: number, z: number, w: number, d: number, tall: number, seed: number) => {
    const cloth = new T.PlaneGeometry(w, d, 26, 16), p = cloth.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / w, v = p.getY(i) / d
      const hump = Math.max(0, 1 - 2.6 * (u * u + v * v))
      p.setXYZ(i, u * w, .006 + tall * hump * (.7 + .6 * Math.abs(Math.sin(u * 8 + v * 4 + seed))) + .009 * Math.sin(u * 21 + v * 8 + seed) * (.35 + hump), -v * d * (1 + .08 * Math.sin(u * 7 + seed)))
    }
    cloth.computeVertexNormals()
    bare(g, cloth, grey, x, .9, z)
  }
  drape(1.38, -1.56, .5, .34, .11, 2)
  // One end hangs from the carton top down its right side, in a few heavy folds.
  const hang = new T.PlaneGeometry(.2, 1, 24, 30), hp = hang.attributes.position
  for (let i = 0; i < hp.count; i++) {
    const u = hp.getX(i) / .2, t = .5 - hp.getY(i)
    const y = t < .2 ? 1.122 : 1.122 - (t - .2) * .36, z = t < .2 ? -2.02 + t * .65 : -1.888 + (t - .2) * .24
    hp.setXYZ(i, 1.66 + u * .17 * (1 + .4 * t), y - .03 * Math.abs(u) * t + .005 * Math.sin(u * 17), z + .016 * Math.sin(u * 19 + t * 3) * (.3 + t))
  }
  hang.computeVertexNormals()
  bare(g, hang, grey)
  // The flat fall of cloth down the front of the carton.
  const fall = new T.PlaneGeometry(.24, .2, 24, 12), fp = fall.attributes.position
  for (let i = 0; i < fp.count; i++) {
    const u = fp.getX(i) / .24, v = fp.getY(i) / .2 + .5
    fp.setXYZ(i, 1.56 + u * .24 * (1.15 - .3 * v), .9 + v * .15 - .045 * Math.abs(u + .1) * v, -1.86 - .03 * v + .02 * Math.sin(u * 17 + v * 2) * (1.1 - v))
  }
  fall.computeVertexNormals()
  bare(g, fall, grey)
  drape(.77, -1.17, .2, .13, .035, 5)
  rod(g, [1.27, .975, -1.66], [1.66, 1.07, -1.76], .019, skin('noodle-kraft', '#c29a6a', .7), 10)
  // A dusty white box on a bracket high on the wall, with dark bags and cable beside it.
  const chalk = caked('#8f8b78', '#cfcab4', 51, .5)
  const high = place(g, new T.Group(), 1.385, 1.47, -2.13, -.12)
  high.rotation.z = -.07
  place(high, new T.Mesh(new RoundedBoxGeometry(.23, .23, .16, 2, .012), chalk), 0, 0, 0)
  place(high, new T.Mesh(new RoundedBoxGeometry(.26, .045, .18, 2, .012), caked('#6c6648', '#aaa27c', 52, .7)), 0, .13, 0)
  wire(high, [[-.07, -.11, .085], [.02, .02, .09], [.09, .1, .085]], .003, '#2a241c')
  box(g, [1.6, 1.33, -2.14], [.5, .025, .16], reclaimed(1))
  for (const [x, y, z, rad, h, color] of [[1.6, 1.345, -2.12, .085, .17, '#3a3830'], [1.76, 1.345, -2.08, .09, .2, '#5a564a'], [1.62, 1.55, -2.18, .06, .12, '#76746a'], [1.45, 1.6, -2.22, .05, .09, '#2d3a30']] as const)
    bag(g, x, y, z, rad, h, color, Math.round(x * 50))
  wire(g, [[1.52, 1.74, -2.18], [1.56, 1.55, -2.04], [1.66, 1.48, -2.02], [1.8, 1.62, -2.1]], .006, '#141210')
  for (const [y, z] of [[1.34, -2.14], [1.5, -2.2]] as const) rod(g, [1.99, y - .02, z], [1.6, y - .02, z], .012, mat('#2c2a24', .6, .5), 6)
}

// Cartons shelved along the right wall beyond the table, and a few bags on the floor.
function stores(g: T.Object3D) {
  const r = random(431)
  const card = [grimy('#8a6c46', 78, { carton: true, flour: .55, dirt: .8 }), grimy('#6e5434', 79, { carton: true, flour: .35, dirt: 1 }), grimy('#9c8460', 80, { carton: true, flour: .7, dirt: .6 })]
  for (const shelf of [1.52, 2.07]) {
    for (let z = -2.4; z > -4.7;) {
      const w = .16 + r() * .3, h = .1 + r() * .22, c = card[Math.floor(r() * 3)]
      box(g, [1.84, shelf + h / 2, z - w / 2], [.2 + r() * .08, h, w], c).rotation.y = (r() - .5) * .16
      z -= w + .02 + r() * .05
    }
    box(g, [1.85, shelf - .02, -3.5], [.28, .035, 2.4], reclaimed(2))
  }
  for (const [x, y, z, w, h, d] of [[1.72, 0, -2.85, .46, .55, .4], [1.72, .55, -2.82, .42, .5, .36], [1.75, 0, -3.35, .36, .7, .4]] as const)
    box(g, [x, y + h / 2, z], [w, h, d], card[Math.round(x * 7 + y * 3) % 3]).rotation.y = (r() - .5) * .2
  for (let i = 0; i < 9; i++) bag(g, (i % 2 ? 1 : -1) * (1.7 + r() * .15), 0, (i % 2 ? -2.4 : -2.3) - r() * 1.6, .07 + r() * .06, .08 + r() * .14, ['#b9b4a6', '#54584a', '#8a7450'][i % 3], 200 + i)
}

// A telephone as grey with flour as the ones in study-7. It faces local +Z.
function phone(g: T.Object3D, x: number, y: number, z: number, keypad: boolean) {
  const set = place(g, new T.Group(), x, y, z, -Math.PI / 2)
  set.scale.setScalar(.84)
  set.rotation.y = -Math.PI / 2 + (keypad ? .06 : -.2)
  const body = caked(keypad ? '#56616a' : '#787a76', '#b9bbb6', keypad ? 61 : 62, .38, .5, .15)
  const black = caked('#1d1e1e', '#8d8c86', 63, .25, .4, .2), pale = mat('#d9d5c4', .5)
  const side = new T.Shape([[-.095, 0], [.1, 0], [.102, .035], [.045, .088], [-.02, .098], [-.085, .092]].map(([a, b]) => new T.Vector2(a, b)))
  const hull = new T.ExtrudeGeometry(side, { depth: .17, bevelEnabled: true, bevelThickness: .016, bevelSize: .012, bevelSegments: 3 })
  hull.rotateY(-Math.PI / 2)
  hull.translate(.085, .012, 0)
  const uv = hull.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 5, uv.getY(i) * 5)
  set.add(new T.Mesh(hull, body))
  // The sloped face: keys or dial lie on it.
  const face = place(set, new T.Group(), 0, .1, .06)
  face.rotation.x = .75
  if (keypad) {
    box(face, [0, -.004, 0], [.104, .018, .106], black)
    for (let i = 0; i < 12; i++) place(face, new T.Mesh(new RoundedBoxGeometry(.018, .008, .016, 1, .003), pale), (i % 3 - 1) * .027, .008, (Math.floor(i / 3) - 1.5) * .023)
    box(face, [-.064, .004, -.005], [.012, .006, .02], pale)
  } else {
    rod(face, [0, -.008, 0], [0, .012, 0], .058, caked('#a9a795', '#dedac8', 64, .5), 32)
    for (let i = 0; i < 10; i++) {
      const a = .9 + i * .5
      rod(face, [Math.cos(a) * .041, .012, -Math.sin(a) * .041], [Math.cos(a) * .041, .0135, -Math.sin(a) * .041], .0095, black, 12)
    }
    rod(face, [0, .012, 0], [0, .017, 0], .022, pale, 20)
  }
  // Cradle horns and the handset resting across the back.
  for (const s of [-1, 1]) box(set, [s * .06, .112, -.05], [.022, .026, .05], body)
  const curve = new T.CatmullRomCurve3([[-.112, .128, -.05], [-.07, .147, -.05], [0, .152, -.05], [.07, .147, -.05], [.112, .128, -.05]].map(p => new T.Vector3(...p)))
  set.add(new T.Mesh(new T.TubeGeometry(curve, 24, .017, 10), black))
  for (const s of [-1, 1]) {
    const cup = place(set, new T.Mesh(new T.SphereGeometry(.034, 18, 12), black), s * .115, .12, -.048)
    cup.scale.set(.95, .85, 1.1)
    cup.rotation.z = s * .5
    rod(set, [s * .12, .108, -.046], [s * .126, .09, -.044], .028, black, 18)
  }
  // The curly cord down the left side.
  const coil = new T.CatmullRomCurve3([[-.128, .095, -.045], [-.15, .03, -.02], [-.135, .005, .05], [-.1, .006, .1], [-.05, .006, .11]].map(p => new T.Vector3(...p)))
  const turns: T.Vector3[] = []
  for (let i = 0; i <= 200; i++) {
    const t = i / 200, p = coil.getPoint(t), a = i * .9
    turns.push(p.add(new T.Vector3(Math.cos(a) * .008, Math.sin(a) * .008, Math.cos(a) * .004)))
  }
  set.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(turns), 400, .0022, 4), black))
}

// Thick account books with worn covers and yellowed page edges, loose slips on top.
// The closed edge of a ledger: thin straight leaves, some browned, a few standing proud and pale.
function layers() {
  if (!paints.has('leaves')) paints.set('leaves', new T.MeshStandardMaterial({ roughness: .92, map: canvasMap(256, 128, c => {
    const r = random(741)
    c.fillStyle = '#8a7256'
    c.fillRect(0, 0, 256, 128)
    for (let y = 0; y < 128; y += 2 + Math.floor(r() * 3)) {
      c.fillStyle = ['#c8b490', '#a89070', '#5a4630', '#dccaa4', '#70583c'][Math.floor(r() * 5)]
      c.fillRect(0, y, 256, 1.4)
    }
    for (let i = 0; i < 260; i++) {
      c.fillStyle = i % 3 ? '#2a1c1050' : '#e8dcc070'
      c.fillRect(r() * 256, r() * 128, 4 + r() * 22, 1)
    }
  }) }))
  return paints.get('leaves')!
}

function books(g: T.Object3D, x: number, z: number, seed: number) {
  const r = random(seed), leaves = layers()
  const covers = [matted('#321c14', '#76563f', '#0e0704', 71, .7, .05, 2.5), matted('#40261a', '#846250', '#160b06', 72, .7, .05, 2.5), matted('#24140e', '#5e483a', '#0c0604', 73, .7, .05, 2.5)]
  let y = .762
  for (let i = 0; i < 4; i++) {
    const h = [.062, .034, .056, .036][(i + seed) % 4], cover = covers[(i + seed) % 3]
    const book = place(g, new T.Group(), x + (r() - .5) * .026, y + h / 2, z + (r() - .5) * .018, (r() - .5) * .14)
    // The page block stands back from its boards, its leaves uneven.
    const block = new T.BoxGeometry(.206, h - .013, .226, 10, 9, 24), at = block.attributes.position
    for (let v = 0; v < at.count; v++) {
      const x0 = at.getX(v), y0 = at.getY(v), z0 = at.getZ(v)
      const k = 1 + .035 * lump(i + seed, y0 * 260, 0) + .012 * lump(z0 * 90, y0 * 260, seed)
      const fray = Math.abs(x0) > .095 ? .0022 * Math.sin(z0 * 190 + i) * Math.sin(z0 * 67 + seed) : 0
      at.setXYZ(v, x0 * k + fray, y0 - .009 * (z0 / .113) ** 2 * (i % 2 ? 1 : .3), z0)
    }
    block.computeVertexNormals()
    book.add(new T.Mesh(block, leaves))
    for (const side of [-1, 1]) {
      // The boards droop at their corners, not quite with the leaves.
      const board = new RoundedBoxGeometry(.226, .0085, .244, 6, .0035), p = board.attributes.position
      for (let v = 0; v < p.count; v++) p.setY(v, p.getY(v) - .009 * (p.getZ(v) / .122) ** 2 * (i % 2 ? 1 : .3) + .0022 * lump(p.getX(v) * 22 + i, p.getZ(v) * 19, side + seed))
      board.computeVertexNormals()
      place(book, new T.Mesh(board, cover), 0, side * (h / 2 - .0043), 0)
    }
    const spine = place(book, new T.Mesh(new T.CylinderGeometry(h / 2, h / 2, .224, 14), cover), 0, -.004, (i + seed) % 2 ? .114 : -.114)
    spine.rotation.z = Math.PI / 2
    spine.scale.z = .55
    // Tags and odd leaves poke out from between the pages.
    if (i !== 1) box(book, [-.11, (r() - .5) * h * .5, (r() - .5) * .14], [.036, .003, .026 + r() * .03], paper(260 + i, i % 2 ? '#d8d0b8' : '#c2a878', '#7a2c22', 3)).rotation.z = (r() - .3) * .3
    y += h
  }
}

function slips(g: T.Object3D, x: number, y: number, z: number, seed: number, count: number) {
  const r = random(seed)
  for (let i = 0; i < count; i++) {
    const slip = place(g, new T.Mesh(new T.BoxGeometry(.075 + r() * .04, .0025, .1 + r() * .06), paper(230 + i % 3, ['#d8d2bc', '#cbbf9e', '#e2ddcc'][i % 3], i % 3 ? '#7a2c22' : '#2c3448', 7)), x + (r() - .5) * .03, y + i * .004, z + (r() - .5) * .04, (r() - .5) * .5)
    slip.rotation.z = (r() - .5) * .08
  }
}

// Dark wooden beads with powder lying along their crowns.
function beading() {
  if (!paints.has('beads')) paints.set('beads', new T.MeshStandardMaterial({ roughness: .42, metalness: .15, emissive: '#0a0806', map: canvasMap(128, 128, c => {
    const r = random(821)
    c.fillStyle = '#4e4238'
    c.fillRect(0, 0, 128, 128)
    const band = c.createLinearGradient(0, 0, 80, 0)
    band.addColorStop(0, '#d8d2c000')
    band.addColorStop(.4, '#e4decce8')
    band.addColorStop(1, '#d8d2c000')
    c.fillStyle = band
    c.fillRect(0, 0, 80, 128)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 2 ? '#2a201870' : '#d8d2c070'
      c.fillRect(r() * 128, r() * 128, 2 + r() * 4, 1 + r() * 3)
    }
  }) }))
  return paints.get('beads')!
}

function abacus(g: T.Object3D, x: number, y: number, z: number) {
  const frame = place(g, new T.Group(), x, y, z, -.14)
  frame.scale.set(.88, .95, .88)
  const wood = caked('#17120e', '#77705f', 81, .25, .5, .2), bead = beading(), stick = mat('#c0843a', .35, .2)
  const edge = caked('#4a4238', '#c8c0ac', 84, .7, .45, .25)
  const deep = .19, long = .41
  for (const s of [-1, 1]) {
    place(frame, new T.Mesh(new RoundedBoxGeometry(.017, .04, long + .034, 2, .005), wood), s * deep / 2, .02, 0)
    place(frame, new T.Mesh(new RoundedBoxGeometry(deep + .017, .04, .018, 2, .005), wood), 0, .02, s * (long / 2 + .008))
  }
  box(frame, [.028, .022, 0], [.012, .03, long], wood)
  // The frame's top edges are worn pale.
  for (const s of [-1, 1]) {
    box(frame, [s * deep / 2, .0405, 0], [.012, .0022, long + .026], edge)
    box(frame, [0, .0405, s * (long / 2 + .008)], [deep + .012, .0022, .012], edge)
  }
  box(frame, [.028, .0378, 0], [.005, .002, long], edge)
  const shape = new T.LatheGeometry([[.004, -.0108], [.0128, -.0096], [.0172, -.003], [.0174, 0], [.0172, .003], [.0128, .0096], [.004, .0108]].map(([a, b]) => new T.Vector2(a, b)), 14)
  shape.rotateZ(Math.PI / 2)
  const r = random(83), beads: T.Object3D[] = []
  const put = (x: number, at: number) => {
    const one = new T.Object3D()
    one.position.set(x, .022, at)
    one.rotation.x = r() * 6.3
    beads.push(one)
  }
  for (let i = 0; i < 12; i++) {
    const at = -long / 2 + .02 + i * .0336
    rod(frame, [-deep / 2, .021, at], [deep / 2, .021, at], .0032, stick, 6)
    const split = Math.floor(r() * 5), lift = r() < .3 ? 0 : .016
    for (let n = 0; n < 4; n++) put(-.078 + n * .0202 + (n >= split ? .016 : 0), at)
    for (let n = 0; n < 2; n++) put(.0445 + n * .0215 + (lift && n ? .006 : 0), at)
  }
  const worn = new T.Color(), mesh = many(frame, shape, bead, beads)
  beads.forEach((_, i) => mesh.setColorAt(i, worn.setRGB(.86 + r() * .2, .92 + r() * .2, .82 + r() * .2)))
  for (const x of [-deep / 2, deep / 2]) box(frame, [x, .0405, 0], [.006, .002, long + .01], mat('#a89e88', .5, .15))
  for (const x of [-deep / 2, deep / 2]) for (const z of [-long / 2 - .012, long / 2 + .012]) bare(frame, new T.SphereGeometry(.009, 10, 8), mat('#b9ae96', .45, .2), x, .039, z).scale.y = .35
  for (const x of [-deep / 2, deep / 2]) for (const z of [-long / 2 - .008, long / 2 + .008]) box(frame, [x, .0418, z], [.024, .002, .024], edge)
}

function kettle(g: T.Object3D, x: number, y: number, z: number) {
  const dust = matted('#6c6a64', '#c2c2bc', '#2a2824', 91, .85, .2, .35), iron = caked('#3a2e24', '#9b907e', 92, .5, .6, .5)
  const profile = [[.0, 0], [.09, 0], [.122, .016], [.141, .055], [.138, .09], [.116, .125], [.08, .148], [.045, .158], [.0, .162]].map(([a, b]) => new T.Vector2(a, b))
  const geometry = new T.LatheGeometry(profile, 72), at = geometry.attributes.position
  for (let i = 0; i < at.count; i++) {
    const px = at.getX(i), py = at.getY(i), pz = at.getZ(i), k = 1 + .025 * lump(px * 6, py * 6, pz * 6) + .02 * lump(px * 23, py * 27, pz * 23)
    at.setXYZ(i, px * k, py, pz * k)
  }
  geometry.computeVertexNormals()
  place(g, new T.Mesh(geometry, dust), x, y, z)
  place(g, new T.Mesh(new T.TorusGeometry(.062, .0025, 4, 36), iron), x, y + .155, z).rotation.x = Math.PI / 2
  rod(g, [x, y + .155, z], [x, y + .178, z], .01, iron, 10)
  place(g, new T.Mesh(new T.SphereGeometry(.022, 18, 12), dust), x, y + .188, z)
  // Arched handle: flat side straps and a curved grip wrapped in cloth, with dust threads hanging from it.
  const hz = z + .016
  const arch = (dx: number, points: number[][], radius: number, material: T.Material) => g.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(x + dx, y + p[1], hz + p[0]))), 32, radius, 7), material))
  for (const s of [-1, 1]) {
    arch(0, [[s * .072, .135], [s * .061, .19], [s * .055, .228], [s * .043, .248]], .0048, iron)
    arch(.016, [[s * .066, .142], [s * .052, .2], [s * .042, .238]], .0028, iron)
  }
  arch(0, [[-.05, .242], [-.028, .262], [0, .267], [.028, .262], [.05, .242]], .0155, dust)
  arch(.008, [[-.056, .212], [0, .218], [.056, .212]], .0032, iron)
  const thread = random(95), pale = matted('#9c917c', '#d8cfba', '#4a3e2e', 96, .95, 0)
  for (let i = 0; i < 16; i++) {
    const az = -.055 + thread() * .11, top = i % 2 ? .248 : .213, drop = .012 + thread() * .03
    wire(g, [[x, y + top, hz + az], [x - .008, y + top - drop * .6, hz + az + (thread() - .5) * .016], [x - .002, y + top - drop, hz + az + (thread() - .5) * .022]], .0005 + thread() * .0005, '#8f8672')
  }
  // Webs of felted dust where the straps meet the shoulders.
  for (const s of [-1, 1]) place(g, new T.Mesh(new T.ConeGeometry(.016, .03, 7), pale), x, y + .148, hz + s * .068)
  // A tapered spout curving up to the right.
  const spout = new T.CatmullRomCurve3([[-.105, .058, .035], [-.152, .074, .052], [-.174, .108, .062], [-.18, .148, .066]].map(p => new T.Vector3(x + p[0], y + p[1], z + p[2])))
  for (let i = 0; i < 9; i++) rod(g, spout.getPoint(i / 9).toArray(), spout.getPoint((i + 1) / 9).toArray(), .031 - i * .0022, iron, 14)
  place(g, new T.Mesh(new T.TorusGeometry(.0125, .004, 6, 18), iron), x - .18, y + .149, z + .066).rotation.x = -Math.PI / 2
  wire(g, [[x - .18, y + .152, z + .066], [x - .175, y + .11, z + .01], [x - .15, y + .096, z - .06]], .0028, '#b0a48e')
  // Dust stands up off the body as fuzz and lumps.
  const r = random(97), tufts: T.Object3D[] = []
  for (let i = 0; i < 1500; i++) {
    const t = r() ** .7, a = r() * Math.PI * 2, seg = Math.min(6, Math.floor((1 - t * .72) * 8))
    const p = profile[Math.max(2, seg)], q = profile[Math.max(2, seg) + 1], f = r()
    const one = new T.Object3D(), radius = (p.x + (q.x - p.x) * f) * 1.012
    one.position.set(x + Math.cos(a) * radius, y + p.y + (q.y - p.y) * f, z + Math.sin(a) * radius)
    one.rotation.set(r() * 3, r() * 3, r() * 3)
    const size = .0016 + r() * r() * .0042
    one.scale.set(size, size * .6, size * 1.5)
    tufts.push(one)
  }
  many(g, new T.TetrahedronGeometry(1), patchy('#7e7e7a', '#d4d4ce', 99, .95, 0), tufts)
  // Cobweb sagging from the grip to the lid and shoulders.
  for (let i = 0; i < 5; i++) {
    const az = z - .04 + r() * .11, bz = z - .09 + r() * .18
    wire(g, [[x, y + .25, az], [x - .02, y + .2 - r() * .03, (az + bz) / 2], [x - .03, y + .15 + r() * .02, bz]], .00035, '#6e665a')
  }
}

// The desk corner by the door: telephones on stacked account books, an abacus and a floured kettle.
function desk(g: T.Group, said: (id: string) => void) {
  // The stored desk view looks straight along +X at this z.
  const zc = -.72, top = .762
  const board = skin('noodle-kraft', '#8f6c48', .75), leg = reclaimed(1)
  box(g, [1.65, .743, zc - .16], [.62, .036, .88], board)
  for (const z of [-.57, .24]) for (const x of [1.38, 1.92]) box(g, [x, .36, zc + z], [.045, .72, .045], leg)
  // Papers and a ledger lying open at the left.
  const sheet = paper(241, '#d6d0bc', '#8a3a30', 12)
  box(g, [1.44, top + .012, zc - .37], [.16, .022, .2], sheet).rotation.y = .12
  box(g, [1.6, top + .006, zc - .46], [.17, .008, .14], mat('#a87426', .8)).rotation.y = -.15
  box(g, [1.56, top + .015, zc - .345], [.1, .008, .085], paper(242, '#66675c', '#8a3a30', 3)).rotation.y = .3
  slips(g, 1.74, top + .004, zc - .44, 17, 6)
  slips(g, 1.7, top + .008, zc - .32, 23, 4)
  rod(g, [1.42, top + .03, zc - .29], [1.55, top + .027, zc - .27], .005, mat('#4a1c14', .4), 8)
  books(g, 1.64, zc - .15, 3)
  books(g, 1.645, zc + .097, 6)
  slips(g, 1.6, .972, zc - .17, 5, 7)
  slips(g, 1.57, .915, zc - .2, 9, 1)
  // The bundle of bills under the telephones hangs over the front of the books.
  for (let i = 0; i < 3; i++) box(g, [1.545 - i * .002, .93 + i * .0065, zc - .175 + (i % 3) * .006], [.1, .0042, .135 - i * .006], paper(270 + i % 2, ['#e0dac6', '#cfc4a6'][i % 2], '#7a2c22', 4)).rotation.set(0, (i % 3 - 1) * .09, .1)
  slips(g, 1.6, .972, zc + .1, 11, 2)
  said('shop-account-books')
  const stand = (x: number, z: number, keypad: boolean) => phone(g, x, keypad ? .985 : .978, z, keypad)
  stand(1.66, zc - .155, true)
  stand(1.67, zc + .095, false)
  said('shop-black-telephones')
  abacus(g, 1.445, top, zc + .02)
  said('shop-abacus')
  // The kettle stands on a small wooden tray stand beside the books.
  const tray = skin('noodle-iron', '#8f7c66', .8, .1)
  box(g, [1.75, .906, zc + .39], [.34, .03, .33], tray)
  for (const z of [.24, .56]) box(g, [1.75, .958, zc + z], [.35, .07, .022], tray)
  box(g, [1.93, .95, zc + .4], [.022, .09, .34], tray)
  box(g, [1.75, .82, zc + .238], [.32, .5, .022], tray)
  box(g, [1.6, .99, zc + .24], [.032, .2, .032], tray)
  for (const x of [1.6, 1.9]) for (const z of [.26, .54]) box(g, [x, .43, zc + z], [.04, .87, .04], leg)
  kettle(g, 1.74, .934, zc + .352)
  wire(g, [[1.63, .9, zc + .27], [1.66, .99, zc + .25], [1.7, .93, zc + .29]], .006, '#c9b48a')
  // Stained wall behind: hanging paper bags, a coil of white cord and pinned slips.
  box(g, [1.975, 1.02, zc - .08], [.02, .7, 1.1], plaster('#584632', 88, 2.6))
  for (const [y, z, w, h, color, tilt] of [[1.19, .0, .14, .13, '#a9825c', .5], [1.22, .09, .11, .1, '#b59a78', -.2], [1.2, -.22, .2, .08, '#4a1c18', .03], [.92, -.5, .12, .09, '#c9bea0', .25], [1.0, -.56, .09, .11, '#d2c9ae', -.1]] as const)
    place(g, new T.Mesh(crushed(.016, h, w, Math.round(y * 40)), paper(250, color, '#00000018', 2)), 1.955, y, zc + z).rotation.x = tilt
  const cord: [number, number, number][] = [[1.95, 1.34, zc - .34], [1.94, 1.05, zc - .345], [1.93, .99, zc - .31], [1.93, .955, zc - .37], [1.93, 1.005, zc - .39], [1.94, .97, zc - .32], [1.94, .93, zc - .36]]
  wire(g, cord, .006, '#d6d2c4')
  said('shop-teapot')
}

export function bench(g: T.Group) {
  const said = sections(g)
  const line = place(g, new T.Group(), -.6, 0, -1.15, .52)
  roller(line)
  said('shop-noodle-roller')
  table(g)
  said('shop-noodle-bench')
  nests(g)
  said('shop-noodle-heap')
  parcel(g, .665, .9, -1.03, .235, .14, .15, .12, 1)
  parcel(g, 1.02, .9, -1.085, .3, .132, .17, -.22, 2)
  twine(g)
  said('shop-noodle-packets')
  basket(g)
  corner(g)
  stores(g)
  said('shop-noodle-cartons')
  desk(g, said)
}
