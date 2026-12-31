import { canvasMap } from '../../../../materials/canvas-map'
// Draws a fitting at every lamp of lights.ts that has one, from the Blender parts lamp-tube.glb and lamp-bulb.glb
// (tools/blender/b1/lamps.py). After U09 and public/references/city2.jpg; where each one hangs is inferred.
import * as T from 'three'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { photoParts, type PhotoFinish } from '../../../../components/architecture/b1-parts/photo'
import { fine } from '../../../../materials/fine'
import { fittedLamps, floorLamps, type Lamp } from './lights'
import { roundBulb } from './lamp-glass'
import { floorPlan, rect } from './layout'
import { floorY } from './plan'
import { meiFloor } from './mei-finish'
import { lampGirth, lampGlassFor } from './switching'

export const lampFinishes: Record<string, PhotoFinish> = {
  'lamp-flex': ['braid', '#453b2d', .85], 'lamp-bakelite': ['china', '#6b4430', .24],
  'lamp-holder-white': ['china', '#d4cdb6', .35], 'lamp-brass': ['rusty_metal_02', '#d0a85c', .45, .7],
}

// 'own' is the glass of a lamp that switching.ts does not work, such as those in Mei's home.
export function lampFitting(g: T.Object3D, lamp: Lamp, own?: T.MeshBasicMaterial) {
  const [x, y, z] = lamp.at
  const put = (name: string, at: [number, number, number]) => {
    if (!b1Part(g, name)) return
    const part = g.children[g.children.length - 1]
    part.position.set(...at)
    part.userData.doc = name.startsWith('lamp-tube') ? 'room-tubelight' : 'room-bulb'
    part.traverse(o => {
      o.userData.excludeFromBake = true
      // The clinic's own bake does take its fitting, as the thing the light comes from.
      o.userData.lampFitting = true
      if (!(o instanceof T.Mesh)) return
      // Its own copy of the shape: batching moves a shape where it lies, and a shared one would be moved again by
      // the next batch, which puts that lamp's glass far outside the building.
      o.geometry = o.geometry.clone()
      const finish = (o.material as T.Material).name
      // switching.ts lights and darkens this glass, whatever the time of day.
      if (finish.startsWith('lamp-glow')) {
        const glass = own ?? lampGlassFor(lamp) as T.MeshBasicMaterial
        // Dust and fly specks on the glass.
        if (!glass.map) { glass.map = fine(lamp.kind === 'tube' ? 'tube' : 'glass'); glass.needsUpdate = true }
        // Toilet bulbs with a glass of their own, or on 2/F and 3/F, are seen close.
        if (lamp.kind === 'bulb' && lamp.place === 'washroom' && (own || y > floorY(2) && y < floorY(4))) roundBulb(glass, lamp.at)
        // Tells the Unreal export that this is a lamp. The day switch must not take it, so it is not 'lamp'.
        glass.userData.chunkLamp = true
        o.material = glass
      }
    })
    photoParts(part, lampFinishes)
    return part
  }
  // A drop of flex from the fitting up to its rose on the ceiling.
  const hang = (at: number, from: number) => {
    put('lamp-flex', [at, from, z])?.scale.setY(Math.max(.001, lamp.ceiling - from))
    put('lamp-rose', [at, lamp.ceiling, z])
  }
  if (lamp.place === 'room') soot(g, lamp)
  if (lamp.kind === 'bulb') {
    put('lamp-bulb-glass', lamp.at)
    put('lamp-bulb-holder', lamp.at)
    hang(x, y + .11)
    return
  }
  // On the stair landings the drawn tube is cut short to pass between the water pipes.
  const length = lamp.place === 'landing' ? .52 : lamp.length
  put('lamp-tube-batten', lamp.at)?.scale.setX(length + .05)
  const girth = lampGirth(lamp)
  put('lamp-tube-glass', lamp.at)?.scale.set(length, girth, girth)
  put('lamp-tube-end', [x - length / 2, y, z])
  put('lamp-tube-end', [x + length / 2, y, z])?.rotateY(Math.PI)
  for (const side of [-1, 1]) {
    hang(x + side * length * .36, y + .058)
    if (lamp.place === 'landing') stem(g, x + side * length * .36, y + .062, lamp.ceiling, z)
  }
  if (lamp.place === 'room') {
    lead(g, lamp, x + length * .36)
    trough(g, lamp, length)
  }
  // The upper landing battens show their starter and the lead run to a box on the wall.
  if (lamp.place === 'landing' && y > floorY(2)) {
    lead(g, lamp, x + length * .36)
    const starter = new T.Mesh(new T.CylinderGeometry(.011, .011, .028, 12).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ map: fine('china'), color: '#b9b29c', roughness: .45 }))
    starter.position.set(x - length * .24, y + .03, z + .04)
    starter.userData = { doc: 'room-tubelight', excludeFromBake: true }
    g.add(starter)
  }
}

// Years of heat and dust have browned the ceiling round each room lamp.
let smoke: T.MeshBasicMaterial | undefined
function soot(g: T.Object3D, lamp: Lamp) {
  smoke ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, map: canvasMap(128, 128, c => {
    const ring = c.createRadialGradient(64, 64, 4, 64, 64, 62)
    ring.addColorStop(0, '#160f08b0')
    ring.addColorStop(.45, '#2a1c0c68')
    ring.addColorStop(1, '#2a1c0c00')
    c.fillStyle = ring
    c.fillRect(0, 0, 128, 128)
  }) })
  const mark = new T.Mesh(new T.PlaneGeometry(lamp.kind === 'tube' ? lamp.length * 1.5 : .55, .55).rotateX(Math.PI / 2), smoke)
  mark.position.set(lamp.at[0], lamp.ceiling - .004, lamp.at[2])
  mark.userData = { doc: lamp.kind === 'tube' ? 'room-tubelight' : 'room-bulb', excludeFromBake: true }
  g.add(mark)
}

// What the batten carries besides its glass: a folded enamel reflector with rusted lips, the starter can,
// the spring lamp holders, a pull chain and years of web between the hangers. Inferred.
let enamel: T.MeshStandardMaterial | undefined, rusted: T.MeshStandardMaterial | undefined, can: T.MeshStandardMaterial | undefined
function trough(g: T.Object3D, lamp: Lamp, length: number) {
  const [x, y, z] = lamp.at
  enamel ??= new T.MeshStandardMaterial({ map: fine('china'), color: '#c9c6b4', roughness: .3, metalness: .25, side: T.DoubleSide })
  rusted ??= new T.MeshStandardMaterial({ color: '#7a4a28', roughness: .7, metalness: .35 })
  can ??= new T.MeshStandardMaterial({ color: '#8d9092', roughness: .35, metalness: .75 })
  const add = (geometry: T.BufferGeometry, material: T.Material, at: [number, number, number]) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(...at)
    mesh.userData = { doc: 'room-tubelight', excludeFromBake: true }
    g.add(mesh)
    return mesh
  }
  const long = length + .09
  for (const s of [-1, 1]) {
    add(new T.BoxGeometry(long, .0035, .074), enamel, [x, y + .026, z + s * .06]).rotation.x = s * .42
    add(new T.CylinderGeometry(.005, .005, long, 8).rotateZ(Math.PI / 2), rusted, [x, y + .0105, z + s * .095])
    for (const e of [-1, 1]) {
      // A sprung holder at each end of the glass, with its two brass pins showing.
      add(new T.BoxGeometry(.026, .052, .044), enamel, [x + e * (length / 2 + .026), y + .016, z])
      add(new T.SphereGeometry(.005, 8, 6), rusted, [x + e * (length / 2 + .026), y + .036, z + s * .02])
    }
  }
  add(new T.CylinderGeometry(.014, .014, .036, 14).rotateX(Math.PI / 2), can, [x - length * .22, y + .048, z + .045])
  for (let i = 0; i < 16; i++) add(new T.SphereGeometry(.0034, 6, 4), can, [x + length * .28 + (i % 2) * .0015, y + .01 - i * .0085, z - .048])
  add(new T.CylinderGeometry(.006, .009, .022, 10), rusted, [x + length * .28, y - .134, z - .048])
  // Webs: a few sagging threads from the hangers to the ceiling.
  for (const [a, sag] of [[-.36, .03], [.36, .05], [-.36, .07]]) {
    const from = new T.Vector3(x + a * length, y + .09, z), to = new T.Vector3(x + a * length * 1.5, lamp.ceiling - .002, z + sag * 1.6)
    const mid = from.clone().lerp(to, .5)
    mid.y -= sag
    add(new T.TubeGeometry(new T.QuadraticBezierCurve3(from, mid, to), 12, .0009, 3), enamel, [0, 0, 0])
  }
}

// The lamp's lead: stapled flex from its eastern rose across the ceiling and down the wall into a junction box. Inferred.
let flex: T.MeshStandardMaterial | undefined, bakelite: T.MeshStandardMaterial | undefined
function lead(g: T.Object3D, lamp: Lamp, from: number) {
  const [x, y, z] = lamp.at, level = [1, 2, 3, meiFloor, familyFloor].find(n => y > floorY(n) && y < floorY(n + 1))
  // Mei's tube is turned to run north to south (lamps.ts), so this east-west run does not fit it.
  const room = level && floorPlan(level).filter(p => p.name !== 'Mei\'s home').map(rect).find(a => x > a.west && x < a.east && z > a.north && z < a.south)
  if (!room) return
  const top = lamp.ceiling - .009, wall = room.east - .012, run = wall - from, clips = Math.max(2, Math.round(run / .38))
  const points = [new T.Vector3(from, top - .006, z)]
  // It sags a little between staples and wanders off the straight line.
  for (let i = 1; i <= clips; i++) {
    const at = from + run * i / clips, off = Math.sin(i * 2.4) * .014
    points.push(new T.Vector3(at - run / clips / 2, top - .012 - (i % 3) * .004, z + off * .4), new T.Vector3(Math.min(at, wall - .02), top, z + off))
  }
  const off = points[points.length - 1].z
  points.push(new T.Vector3(wall, top - .03, off), new T.Vector3(wall, top - .1, off), new T.Vector3(wall, top - .2, off))
  flex ??= new T.MeshStandardMaterial({ map: fine('braid'), color: '#8a7d66', roughness: .8 })
  bakelite ??= new T.MeshStandardMaterial({ map: fine('china'), color: '#5a4a38', roughness: .4 })
  const add = (geometry: T.BufferGeometry, material: T.Material, at?: T.Vector3) => {
    const mesh = new T.Mesh(geometry, material)
    if (at) mesh.position.copy(at)
    mesh.userData = { doc: 'room-tubelight', excludeFromBake: true }
    g.add(mesh)
    return mesh
  }
  const curve = new T.CatmullRomCurve3(points, false, 'centripetal')
  const cord = new T.TubeGeometry(curve, points.length * 8, .0042, 6)
  // One repeat of the braid every few centimetres.
  const uv = cord.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * curve.getLength() / .024)
  add(cord, flex)
  for (let i = 2; i < points.length - 3; i += 2) add(new T.BoxGeometry(.008, .005, .02), bakelite, points[i])
  add(new T.CylinderGeometry(.036, .04, .022, 20).rotateZ(Math.PI / 2), bakelite, new T.Vector3(wall, top - .22, off))
  add(new T.SphereGeometry(.005, 8, 6), flex, new T.Vector3(wall - .012, top - .22, off))
}

// A batten over a landing hangs clear of the peeling paint on two short lengths of conduit, a lock nut at each end.
// The flex runs inside them; on its own it is too thin to be seen holding the fitting up.
const steel = new T.MeshStandardMaterial({ color: '#6b665a', roughness: .5, metalness: .6 })
function stem(g: T.Object3D, x: number, from: number, to: number, z: number) {
  for (const [radius, high, at] of [[.0075, to - from, (from + to) / 2], [.013, .007, from + .0035], [.013, .007, to - .022]]) {
    const piece = new T.Mesh(new T.CylinderGeometry(radius, radius, high, radius > .01 ? 6 : 10), steel)
    piece.position.set(x, at, z)
    piece.userData.excludeFromBake = piece.userData.lampFitting = true
    piece.userData.doc = 'room-tubelight'
    g.add(piece)
  }
}

// The rooms of Mei's floor and of the family home above have their lamps drawn too: on Mei's floor the landing, the
// neighbour's flat and the other washroom (Mei's own are in lamps.ts). They stay lit, as switching.ts only works the
// rooms up to 2/F. Their stair lamps are among the fitted ones, and the family's washroom bulbs are drawn with the toilets.
const familyFloor = 5
let tube: T.MeshBasicMaterial | undefined, landingTube: T.MeshBasicMaterial | undefined

export function floorFittings(g: T.Object3D) {
  for (const lamp of fittedLamps()) lampFitting(g, lamp)
  const landing = rect(floorPlan(meiFloor).find(p => p.name === 'Landing')!)
  for (const lamp of [...floorLamps(meiFloor), ...floorLamps(familyFloor).filter(l => l.place === 'room')]) {
    const [x, y, z] = lamp.at
    if (lamp.place === 'room') {
      // A lit room's tube, or a duller low-wattage one on Mei's landing, which everyone shares.
      const shared = y < floorY(familyFloor) && x > landing.west && x < landing.east && z > landing.north && z < landing.south
      lampFitting(g, lamp, shared ? landingTube ??= new T.MeshBasicMaterial({ color: '#a9b09c' })
        : tube ??= new T.MeshBasicMaterial({ color: '#eef4e4' }))
    // A glass to itself, as its round shading is centred on the one bulb.
    } else if (lamp.place === 'washroom') lampFitting(g, lamp, new T.MeshBasicMaterial({ color: '#ffdfa6' }))
  }
}
