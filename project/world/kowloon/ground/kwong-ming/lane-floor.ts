import { tag, about } from '../../../../../engine/tag'
import * as T from 'three'
import { carrierBag } from '../../../../components/props/carrier-bag'
import { scrapPipe } from '../../../../components/plumbing/scrap-pipe'
import { openGutter } from '../../../../components/plumbing/open-gutter'
import { lightGraphics } from '../../../../../engine/quality'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { box, random, rod } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { cloneFinish } from '../../../../../engine/lighting/surface-bake'
import { southEdge } from '../../survey/map'
import { wetRoad } from './lane-water'
import { brokenBed, brokenConcrete, brokenPlate, footprint, shard } from '../../../../components/props/ground/broken-plate'

// The wet lane floor in P22: a cast iron cover, a tiled drain plate, a shallow gutter with its grey pipe,
// broken slab at the edges and litter. Positions and sizes are inferred. All of it stays low enough to walk over.
const speckle = (base: string, tones: string[], seed: number, n: number) => canvasMap(256, 256, c => {
  const r = random(seed)
  c.fillStyle = base; c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < n; i++) {
    c.fillStyle = tones[i % tones.length]
    c.beginPath(); c.arc(r() * 256, r() * 256, .6 + r() * r() * 7, 0, 7); c.fill()
  }
})

// A mosaic landing at the foot of the stair, its moulded ridges towards the street.
export function stairMosaic() {
  const landing = new T.Mesh(new T.PlaneGeometry(.66, 1.02), new T.MeshStandardMaterial({ map: mosaic(), color: '#8d8a7e', roughness: .24 }))
  landing.rotation.set(-Math.PI / 2, 0, Math.PI)
  landing.position.set(-1.4, .008, -1.1)
  return landing
}

function mosaic() {
  return canvasMap(128, 448, c => {
    const r = random(211), tones = ['#b9b5a4', '#a7a99c', '#c4bdaa', '#8f9a94', '#9d8a72', '#5a2b26', '#3c4446']
    c.fillStyle = '#2c2a24'; c.fillRect(0, 0, 128, 448)
    for (let y = 0; y < 28; y++) for (let x = 0; x < 7; x++) {
      c.fillStyle = tones[Math.floor(r() * (r() < .82 ? 4 : 7))]
      c.fillRect(x * 14.5 + 26, y * 16 + 1, 12, 14)
    }
    // Three ridges moulded along the inner edge.
    c.fillStyle = '#8b897c'; c.fillRect(0, 0, 24, 448)
    c.fillStyle = '#23231f'; for (const x of [5, 12, 19]) c.fillRect(x, 0, 3, 448)
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(30,24,14,.35)'; c.fillRect(r() * 128, r() * 448, 1 + r() * 5, 1 + r() * 4) }
  })
}

// Smooth noise from a hashed grid, 0 to 1.
const hash = (x: number, z: number) => { const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x: number, z: number) => {
  const i = Math.floor(x), k = Math.floor(z), u = x - i, v = z - k
  const a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v)
  return T.MathUtils.lerp(T.MathUtils.lerp(hash(i, k), hash(i + 1, k), a), T.MathUtils.lerp(hash(i, k + 1), hash(i + 1, k + 1), a), b)
}
const fbm = (x: number, z: number) => noise(x, z) * .55 + noise(x * 2.3 + 7, z * 2.3 + 3) * .3 + noise(x * 5.1 + 1, z * 5.1 + 9) * .15

// A rough broken piece of concrete, faceted, flattened and sunk into the floor.
function lump(g: T.Group, material: T.Material, x: number, z: number, w: number, h: number, d: number, seed: number) {
  const geo = mergeVertices(new T.IcosahedronGeometry(1, w > .1 ? (lightGraphics ? 5 : 12) : (lightGraphics ? 1 : 2)).deleteAttribute('normal').deleteAttribute('uv'))
  const p = geo.attributes.position
  // Flat breaks: whatever stands past one of these planes is cut back onto it, so a lump has faces and arrises.
  const r = random(Math.round(seed * 100) + 7), at = new T.Vector3()
  const breaks = Array.from({ length: 6 }, () => ({ n: new T.Vector3(r() - .5, r() * .5, r() - .5).normalize(), far: .5 + r() * .3 }))
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i)
    for (const { n, far } of breaks) at.addScaledVector(n, -Math.max(0, at.dot(n) - far))
    const { x: a, y: b, z: c } = at
    const k = .65 + .55 * fbm(a * 2.2 + seed * 3, c * 2.2 + b) + .14 * noise(a * 9 + seed, c * 9 - b * 7)
    p.setXYZ(i, a * k * w, Math.min(b, .3 + .25 * noise(a * 5, c * 5 + seed)) * k * h, c * k * d)
  }
  // The picture is laid on each face from the side it looks to most, so that no side is streaked.
  const flat = geo.toNonIndexed()
  flat.computeVertexNormals()
  const q = flat.attributes.position, n = flat.attributes.normal
  flat.setAttribute('uv', new T.Float32BufferAttribute(Array.from({ length: q.count }, (_, i) => {
    const up = Math.abs(n.getY(i)) > Math.max(Math.abs(n.getX(i)), Math.abs(n.getZ(i))), end = Math.abs(n.getZ(i)) > Math.abs(n.getX(i))
    return [(up || end ? q.getX(i) : q.getZ(i)) * 4, (up ? q.getZ(i) : q.getY(i)) * 4]
  }).flat(), 2))
  const m = new T.Mesh(flat, material)
  m.position.set(x, -.012, z)
  m.rotation.y = seed % .6
  g.add(m)
}

// What the wet road throws back: the pale slot of sky between the roofs, lying along the lane both ways, so
// water shows silver when seen down the alley (P22) and stays dark when seen across it.
let slot: T.Texture | undefined
export function skySlot() {
  if (slot) return slot
  slot = canvasMap(512, 256, c => {
    const r = random(317)
    c.fillStyle = '#10161a'; c.fillRect(0, 0, 512, 256)
    // The columns at a quarter and three quarters across are the two directions along the lane.
    for (const at of [128, 384]) for (let i = 0; i < 90; i++) {
      const x = at + (r() - .5) * r() * 150, y = 10 + r() * 112, wide = 4 + r() * 16, high = 6 + r() * 30
      const glow = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      glow.addColorStop(0, `rgba(${r() < .8 ? '196,214,230' : '240,214,176'},${.2 + r() * .4})`); glow.addColorStop(1, 'rgba(190,210,230,0)')
      c.save(); c.translate(x, y); c.scale(wide, high); c.fillStyle = glow; c.fillRect(-1, -1, 2, 2); c.restore()
    }
  })
  slot.mapping = T.EquirectangularReflectionMapping
  return slot
}

// How far inside the ragged outline of the glaze a point lies, 0 to 1. The glaze thins out raggedly before its
// sheet ends, so no straight edge shows against the paving. The finer noise breaks its margin into tongues
// and islands.
const glazed = (x: number, z: number, from = -.16, to = .14) => T.MathUtils.smoothstep(
  Math.min(.95 - Math.abs(x), -1 - z, z + 5.2) - fbm(x * 3.1 + 9, z * 2.6 + 5) * .55
    - (noise(x * 13 + 2, z * 11) - .5) * .16, from, to)

// The slab broken up round the near end of the gutter and along the walls: x, z, width, length, thickness, turn.
// They keep clear of the gutter, the two loose pipes and the cover's collar.
const HEAVED = [
  [-.59, -1.56, .36, .26, .048, .28], [-.31, -1.35, .26, .15, .034, -.22], [.39, -1.31, .42, .18, .04, -.24],
  [.69, -3.31, .22, .46, .056, .13], [-.66, -2.3, .19, .39, .044, -.16],
]
// How far a point lies outside the nearest of those pieces, 0 on or under one.
const offHeaved = (x: number, z: number) => Math.min(...HEAVED.map(([px, pz, wide, long, , turn]) => {
  const c = Math.cos(turn), n = Math.sin(turn), dx = x - px, dz = z - pz
  return Math.hypot(Math.max(0, Math.abs(dx * c - dz * n) - wide / 2), Math.max(0, Math.abs(dx * n + dz * c) - long / 2))
}))

// A lumpy glaze of wet grit and crumbled concrete over the old slab, as in P22. Its heights are the lift over the
// paving, which dressGlaze() lays it on: just under it where the gutter and cover are and where it runs out. Its
// colours only shade the paving's own finish, and are 1 where it runs out.
function wetCrust(g: T.Group) {
  const density = lightGraphics ? 25 : 100
  const geo = new T.PlaneGeometry(1.9, 4.2, Math.round(1.9 * density), Math.round(4.2 * density))
  geo.rotateX(-Math.PI / 2).translate(0, 0, -3.1)
  const p = geo.attributes.position, colour: number[] = []
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    const gutter = -.2 + .016 * Math.sin((-1.45 - z) / .28 * 1.3) + (-1.45 - z) / .28 * .005
    // It stops short of the broken pieces, whose own bed of crushed mortar fills the gap.
    const clear = T.MathUtils.smoothstep(Math.abs(x - gutter), .08, .12)
      * T.MathUtils.smoothstep(offHeaved(x, z) + (noise(x * 37, z * 37) - .5) * .02, .008, .05)
      * T.MathUtils.smoothstep(Math.hypot(Math.max(0, .33 - x, x - .95), Math.max(0, Math.abs(z + 1.62) - .08)), .008, .05)
      * T.MathUtils.smoothstep(Math.hypot(x - .27, z + 2.75), .245, .3)
    // More crumbled toward the walls and the near broken edge.
    const rough = Math.min(1, T.MathUtils.smoothstep(Math.abs(x), .35, .8) + T.MathUtils.smoothstep(z, -2, -1.4))
    const edge = glazed(x, z)
    const patch = T.MathUtils.smoothstep(fbm(x * 2.1 + 4, z * 1.4) + rough * .2, .3, .5) * clear * edge
    const bumps = noise(x * 17, z * 17), crumbs = noise(x * 43 + 3, z * 43)
    const humps = T.MathUtils.smoothstep(noise(x * 7 + 11, z * 6), .42, .8)
    // Its lumps sink to nothing toward the edge, so the glaze runs out flush with the paving and not as a lip.
    const full = glazed(x, z, .02, .42)
    const lumps = (humps * (.012 + .016 * rough) + bumps * bumps * (.014 + .014 * rough)) * full + crumbs * .006
    // The sheet rises through the paving on a long slope, so its margin has no lip to catch the light.
    const laid = T.MathUtils.smoothstep(edge, 0, .6) * clear
    p.setY(i, -.006 + .0075 * laid + patch * (.004 * full + lumps * .65))
    let tone = T.MathUtils.lerp(.72, 1.28, T.MathUtils.smoothstep(fbm(x * 4.3, z * 2.7) * .8 + noise(x * 70, z * 70) * .25, .42, .72))
    // Feet and water have scoured the middle of the road pale; black silt lies along the drain.
    const trodden = 1 - T.MathUtils.smoothstep(Math.abs(x - .16) + (fbm(x * 5, z * 3) - .5) * .35, .18, .6)
    const silt = 1 - T.MathUtils.smoothstep(Math.abs(x - gutter), .09, .2)
    tone *= (1 + trodden * .12) * (1 - silt * .45)
    // Black crumbs of grit trodden into it.
    tone *= 1 - .4 * T.MathUtils.smoothstep(noise(x * 31 + 5, z * 29), .68, .9)
    tone = T.MathUtils.lerp(1, tone, full)
    colour.push(tone, tone, tone)
  }
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.computeVertexNormals()
  // A plain finish for when the lane is left as it was (?ground=off).
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#5a564b', vertexColors: true, roughness: .5,
    envMap: skySlot(), envMapIntensity: .5 }))
  m.userData.wetGlaze = true
  m.receiveShadow = true
  g.add(m)
}

// The height of the paving under a point of the road, read off the same triangles as it is drawn with.
function slabHeight(pavement: T.Mesh) {
  const { width, height, widthSegments: across, heightSegments: along } = (pavement.geometry as T.PlaneGeometry).parameters
  const p = pavement.geometry.attributes.position, row = across + 1
  return (x: number, z: number) => {
    const s = T.MathUtils.clamp((x - pavement.position.x + width / 2) / width * across, 0, across - 1e-6)
    const t = T.MathUtils.clamp((height / 2 - (pavement.position.z - z)) / height * along, 0, along - 1e-6)
    const i = Math.floor(s), k = Math.floor(t), u = s - i, v = t - k, a = i + row * k
    // The pits are the plane's own Z, which lies upward once it is turned flat.
    return u + v <= 1
      ? p.getZ(a) * (1 - u - v) + p.getZ(a + 1) * u + p.getZ(a + row) * v
      : p.getZ(a + row + 1) * (u + v - 1) + p.getZ(a + row) * (1 - u) + p.getZ(a + 1) * (1 - v)
  }
}

// Lays the glaze on the paving and gives it the paving's own finish, in the same places on the road: its concrete,
// repairs, grime, rain, water, reflections and baked light run straight across the join, so glaze cannot be told
// from slab. Only the pits it bridges differ: water stands level in them.
export function dressGlaze(shell: T.Object3D, pavement: T.Mesh) {
  const paving = pavement.material as T.MeshStandardMaterial
  const slab = slabHeight(pavement)
  // Before the glaze takes its copy, so both carry the same water.
  wetRoad(paving, skySlot())
  shell.traverse(o => {
    if (!(o instanceof T.Mesh) || !o.userData.wetGlaze) return
    const position = o.geometry.attributes.position, filled = new Float32Array(position.count)
    const uv = new Float32Array(position.count * 2), light = new Float32Array(position.count * 2)
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i), lift = position.getY(i)
      const under = slab(x, z), laid = T.MathUtils.smoothstep(lift, -.006, .0015)
      // Water and silt stand in any pit deeper than a centimetre, up to one level.
      const bed = T.MathUtils.lerp(under, Math.max(under, -.01), laid)
      position.setY(i, bed + lift)
      filled[i] = .9 * laid * T.MathUtils.smoothstep(bed - under, .001, .008)
      // The same mappings as paving() and pavementLight().
      uv.set([(x + 1.5) / 3, (southEdge - z) / 3], i * 2)
      light.set([.5 + x / 3, .5 - z / 14], i * 2)
    }
    o.geometry.setAttribute('filled', new T.BufferAttribute(filled, 1))
    o.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
    o.geometry.setAttribute('uv1', new T.BufferAttribute(light, 2))
    o.geometry.computeVertexNormals()

    const material = cloneFinish(paving)
    material.vertexColors = true
    // It has had its share of the wet lane's tint already, through the paving.
    material.userData.ownWet = true
    const prepare = paving.onBeforeCompile, key = paving.customProgramCacheKey()
    material.customProgramCacheKey = () => key + '-glaze'
    material.onBeforeCompile = (shader, renderer) => {
      prepare.call(material, shader, renderer)
      shader.vertexShader = 'attribute float filled; varying float glazeFilled;\n' + shader.vertexShader
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n glazeFilled = filled;')
      shader.fragmentShader = 'varying float glazeFilled;\n' + shader.fragmentShader
        .replace('float standing = 0.;', 'float standing = glazeFilled;')
    }
    o.material = material
  })
}

// Dark ribbed sheet cladding the foot of the west wall beside the gutter (P22).
function ribbed(g: T.Group) {
  const geo = new T.PlaneGeometry(2.5, 1.14, 260, 4)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setZ(i, .02 * T.MathUtils.smoothstep(Math.sin(p.getX(i) * Math.PI * 2 / .13), -.45, .45))
  geo.computeVertexNormals()
  const skin = speckle('#2c2623', ['#15110f', '#46342a', '#302f2b', '#1b1715'], 91, 700)
  skin.repeat.set(3, 1.4)
  const m = new T.Mesh(geo, new T.MeshStandardMaterial({ map: skin, roughness: .38, metalness: .4 }))
  m.rotation.y = Math.PI / 2; m.position.set(-.862, .56, -2.55); g.add(m)
  box(g, [-.855, 1.14, -2.55], [.03, .022, 2.52], '#2a2521')
}

export function laneFloor(g: T.Group) {
  const iron = new T.MeshStandardMaterial({ color: '#34342f', roughness: .34, metalness: .75 })
  // Gutter along the lane, left of centre, that never runs quite straight.
  const gutter = g.children.length
  openGutter(g, Array.from({ length: 13 }, (_, i) => [-.2 + .016 * Math.sin(i * 1.3) + i * .005, -1.45 - i * .28] as [number, number]))
  for (const part of g.children.slice(gutter)) tag(part, 'lane-gutter')
  // A length of old supply pipe left lying in the drain.
  tag(scrapPipe(g, [-.19, .021, -1.8], [-.17, .019, -2.6], .017, { sag: .014, seed: 11 }), 'lane-gutter-pipe')

  const cover = g.children.length
  // Round cover with rings of raised studs, rubbed bright on top.
  const worn = new T.MeshStandardMaterial({ color: '#7c7b72', roughness: .26, metalness: .8 })
  const cx = .27, cz = -2.75
  const disc = new T.Mesh(new T.CylinderGeometry(.235, .235, .02, 40), iron)
  disc.position.set(cx, -.002, cz); g.add(disc)
  for (const [radius, tube] of [[.228, .011], [.19, .006]]) {
    const ring = new T.Mesh(new T.TorusGeometry(radius, tube, 6, 44), iron)
    ring.rotation.x = Math.PI / 2; ring.position.set(cx, .01, cz); g.add(ring)
  }
  for (const [radius, n] of [[.155, 18], [.108, 12], [.062, 7], [0, 1]]) for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2
    const stud = new T.Mesh(new T.SphereGeometry(.016, 8, 5), iron)
    stud.material = worn
    stud.position.set(cx + Math.cos(a) * radius, .007, cz + Math.sin(a) * radius)
    stud.scale.y = .55; g.add(stud)
  }

  for (const part of g.children.slice(cover)) tag(part, 'lane-drain-cover')
  const broken = g.children.length
  const r = random(73)
  // The same cast concrete as the heaved slabs further along. It comes already wet, so wetLane() leaves it be.
  const concrete = brokenConcrete(skySlot())
  const wetted = (material: T.MeshStandardMaterial, tone: string) => {
    const own = material.clone()
    own.color.set(tone)
    own.userData.ownWet = true
    return own
  }
  const slab = wetted(concrete.slab, '#ffffff'), rubble = wetted(concrete.chips, '#d6cfbe'), bed = wetted(concrete.bed, '#d8d2c4')
  const mortar = wetted(concrete.chips, '#7d776a')
  // Broken slab heaved up at the near edge and along the walls.
  const plates = HEAVED.map(([x, z, wide, long, high, turn], i) => {
    const plate = new T.Mesh(brokenPlate(wide, long, high, 211 + i * 7), slab)
    plate.position.set(x, 0, z)
    plate.rotation.y = turn
    plate.updateMatrix()
    g.add(plate)
    return plate
  })
  // The thick lip the near slab ends in, snapped into short blocks. It starts clear of the drain, the loose pipe and the bag.
  const lip: T.Mesh[] = []
  for (let x = .33, i = 0; x < .9; i++) {
    const w = .1 + r() * .15, block = new T.Mesh(brokenPlate(w, .09 + r() * .04, .032 + r() * .022, 263 + i * 5), slab)
    block.position.set(x + w / 2, 0, -1.62 + (r() - .5) * .08)
    block.rotation.y = (r() - .5) * .3
    block.updateMatrix()
    g.add(block)
    lip.push(block)
    x += w * (1.01 + r() * r() * .5)
  }
  // One bed under all the near pieces, so that their grit does not lie doubled.
  for (const [i, group] of [[...plates.slice(0, 3), ...lip], [plates[3]], [plates[4]]].entries()) g.add(brokenBed(group, 731 + i, bed, .055))
  const taken = footprint([...plates, ...lip])
  // A snapped piece of concrete, half widths and height, standing on the floor. None runs into a slab.
  const chip = (x: number, z: number, w: number, h: number, d: number, seed: number, y = .0005) => {
    if (taken.under(x, z, Math.max(w, d) * 1.2) !== undefined) return
    const piece = shard(w, h, d, seed, rubble)
    piece.position.set(x, y, z)
    piece.rotation.y = seed * 2.4 % 6.3
    g.add(piece)
  }
  for (let i = 0; i < 70; i++) {
    const x = (r() < .5 ? -1 : 1) * (.45 + r() * .4), z = -1.3 - r() * 3.6, s = .008 + r() * r() * .03
    chip(x, z, s * .8, s * .8, s, 3100 + i)
  }

  // A ragged concrete lip where the slab breaks off across the near edge: pieces of unlike size, some close
  // packed and some with a gap between them.
  for (let x = -.14, i = 0; x < .9; i++) {
    const w = .028 + r() * r() * .075
    chip(x + w / 2, -1.55 + (r() - .5) * .11, w * (.7 + r() * .4), .01 + r() * r() * .024, w * (.35 + r() * .35), 3200 + i, -.003)
    x += w * (.9 + r() * r() * 1.8)
  }
  // Broken render and mortar fallen along the east wall foot, in heaps with bare floor between.
  for (const [z, n] of [[-1.85, 9], [-2.42, 4], [-3.55, 12], [-4.3, 6]]) for (let i = 0; i < n; i++) {
    const s = .009 + r() * r() * (i ? .036 : .06)
    chip(.87 + r() * r() * .08 - (i % 4 ? 0 : .06), z + (r() - .5) * (r() + .2) * .32, s * .8, s * (.6 + r() * .5), s * (.6 + r() * .6), 3300 + Math.round(-z * 100) + i)
  }
  // The far end of the gutter chokes under silt and broken mortar, so it does not stop on a sawn line.
  for (let i = 0; i < 26; i++) {
    const s = .01 + r() * r() * (i < 5 ? .05 : .025)
    // The first few lie heaped on the lips, the rest are trodden into them.
    chip(-.14 + (r() - .5) * .17, -4.81 + (r() - .5) * r() * .3, s * .8, s * (i < 5 ? .6 : .9), s * (.6 + r() * .5), 3700 + i, i < 10 ? .012 : .0005)
  }
  for (const part of g.children.slice(broken)) tag(part, 'lane-broken-slab')
  about(g, 'lane-wet-grit', () => wetCrust(g))
  about(g, 'lane-ribbed-sheet', () => ribbed(g))
  const stubs = g.children.length

  // A grey pipe end poking out of the broken edge, and a crumpled clear bag.
  scrapPipe(g, [.07, .042, -1.4], [-.12, .02, -1.72], .03, { tone: '#77766e', seed: 21, scaled: true })
  scrapPipe(g, [-.62, .052, -1.3], [-.2, .03, -1.12], .022, { tone: '#6c6e68', sag: .008, seed: 34, scaled: true })
  // Silt and broken mortar banked over their buried ends.
  for (const [x, z, i] of [[-.135, -1.74, 0], [-.63, -1.31, 1]]) {
    lump(g, mortar, x, z, .045, .022, .05, 2.7 + i)
    for (let k = 0; k < 9; k++) chip(x + (r() - .5) * .14, z + (r() - .5) * .12, .006 + r() * .01, .008 + r() * .01, .006 + r() * .01, 3800 + i * 20 + k)
  }
  for (const part of g.children.slice(stubs)) tag(part, 'lane-pipe-stub')
  const litter = g.children.length
  // It lies soaked at the broken edge, on the wet grit.
  carrierBag(g, [.19, .012, -1.55], { turn: .6 })
  for (const part of g.children.slice(litter)) tag(part, 'lane-plastic-bag')
}
