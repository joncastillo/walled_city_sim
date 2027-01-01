import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import * as ground from '../../../../components/props/ground'
import { tag, docOf } from '../../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { sack } from '../../../../components/props/sack'
import { litterSpill } from '../../../../components/props/litter-spill'
import { rubbishBank } from '../../../../components/props/litter-spill/bank'
import { troddenLitter } from '../../../../components/props/litter-spill/trodden'
import { random, rod } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'
import { crossings, halfWidth } from '../../survey/map'
import { laneHeight } from './grade'
import { dressGlaze, skySlot } from './lane-floor'
import { newsprint } from '../../../../components/props/street-litter/paper'
import { noodleBay, repairShift, workshop } from './plan'
import { center } from './stair-plan'
import { hall } from './upper/plan'
import { restStudies } from './rest-studies'
import { roofClutter } from './roof-clutter'
import { addFlyover } from './airliner-flight'
import { contact } from '../../../../components/props/roof/contact'

// The reusable ground pieces, placed in the 26 m lane where the photographs show them. Everything here is
// flat enough to walk over or sits where nobody can walk. ?ground=off leaves the lane as it was.
export const placed = new URLSearchParams(location.search).get('ground') !== 'off'

// Crumbs of mortar, dough and dirt trodden about the noodle works floor, thickest along the walls of the aisle.
function grit() {
  const all = new T.Group(), r = random(77)
  const skins = ['#77725f', '#3a352a', '#a59c82'].map(color => new T.MeshStandardMaterial({ color, roughness: .85 }))
  for (let i = 0; i < 420; i++) {
    const s = .004 + r() * r() * r() * .034, bit = ground.lump(s, s * .5, s * (.6 + r()), 2200 + i % 24, skins[i % 5 === 0 ? 2 : i % 2])
    const heap = i % 3 === 0
    bit.position.set(heap ? 2.95 + (r() - .5) * .7 : 2 + r() * 2.4, .003, heap ? -2.1 + (r() - .5) * .7 : -2.7 + (r() < .5 ? -1 : 1) * r() ** .6 * .75)
    bit.rotation.y = r() * 6
    all.add(bit)
  }
  return all
}

// Trodden black dirt that fades into the floured floor (P29).
function dirt(wide: number, long: number) {
  const r = random(291)
  const alpha = canvasMap(256, 256, c => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 260; i++) {
      const a = r() * 7, far = r() ** .7 * 100, x = 128 + Math.cos(a) * far, y = 128 + Math.sin(a) * far, size = 5 + r() * r() * 34
      const blot = c.createRadialGradient(x, y, 0, x, y, size)
      blot.addColorStop(0, `rgba(255,255,255,${.12 + r() * .3 * (1 - far / 110)})`); blot.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = blot; c.fillRect(x - size, y - size, size * 2, size * 2)
    }
  })
  alpha.colorSpace = T.NoColorSpace
  const m = new T.Mesh(new T.PlaneGeometry(wide, long).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: '#2c2b27', roughness: .85, transparent: true, depthWrite: false, alphaMap: alpha }))
  const g = new T.Group()
  g.add(m)
  return g
}

// The catching grille over the lane and the bigger things left on it, each resting at the mesh's height there.
function overhead() {
  const all = new T.Group(), r = random(2300), high = 3.2
  // Instanced, so it is left out of batching.
  // Left bare toward one side, as P32 shows the open grid there.
  // Offcuts laid where they do not cross: x, z, length, turn.
  const boards = [[.35, .25, .8, .15], [-.75, .34, .5, -.35]]
  // What the basin, the shelf and those boards cover, so that nothing else stiff is put through them.
  const taken: [number, number, number][] = [[.66, -.26, .22], [-.42, -.28, .3],
    ...boards.flatMap(([x, z, long, turn]) => [-.4, -.2, 0, .2, .4].map((k): [number, number, number] => [x + Math.cos(turn) * k * long, z - Math.sin(turn) * k * long, .09]))]
  const mesh = ground.rubbishGrille(2.7, 1.5, high, 5, (x, z) => Math.hypot(x - .66, z + .26) < .27 || x < -.1 && z < .15 ? 1 : x < .1 ? .7 : .05, taken)
  mesh.userData.live = true
  all.add(mesh)
  const height = ground.grilleHeight(2.7, 1.5, high, 5)
  const at = (piece: T.Object3D, x: number, z: number, up = 0, turn = r() * 6) => {
    // .008 clears the upper run of wire.
    ground.restOn(piece, height, x, z, turn, 0, 0, .008 + up)
    all.add(piece)
  }
  for (let i = 0; i < 14; i++) at(ground.wad(.025 + r() * .04, ['#6a5644', '#8a7a60', '#59636e', '#77706a', '#a8a498'][i % 5], i + 900), .05 + r() * 1.1, (r() - .5) * 1.2)
  for (let i = 0; i < 2; i++) at(ground.litterDrift(.4, .55, 12, 87 + i), [.7, .95][i], [.4, -.35][i])
  // A rack shelf that has been out in the weather.
  const shelf = ground.wireShelf(.5, .38)
  shelf.traverse(o => { if (o instanceof T.Mesh) Object.assign(o.material as T.MeshStandardMaterial, { color: new T.Color('#62503f'), roughness: .68 }) })
  at(shelf, -.42, -.28, 0, .5)
  at(basin(), .66, -.26)
  const wood = ground.oldTimber(31)
  for (const [i, [x, z, long, turn]] of boards.entries()) at(new T.Mesh(ground.brokenEnds(long, .025, .09, 37 + i), wood), x, z, .02, turn)
  return all
}

// A red enamel basin thrown out: walls with thickness, a rolled rim, black where the enamel has chipped.
function basin() {
  const chipped = canvasMap(512, 128, c => {
    const r = random(2311)
    c.fillStyle = '#6f2a20'; c.fillRect(0, 0, 512, 128)
    const blot = (x: number, y: number, far: number, tone: string, strong: number) => {
      const soft = c.createRadialGradient(x, y, 0, x, y, far)
      soft.addColorStop(0, `rgba(${tone},${strong})`); soft.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = soft; c.fillRect(x - far, y - far, far * 2, far * 2)
    }
    // Faded and filmed with grime.
    for (let i = 0; i < 90; i++) blot(r() * 512, 40 + r() * 48, 6 + r() * 20, i % 3 ? '46,34,24' : '150,112,92', .2 + r() * .35)
    // Chips along the rim and the foot, each rusting round a black heart. The rows at the middle of the basin,
    // top and bottom of the sheet, are left alone: a mark there is drawn out into a ray.
    for (let i = 0; i < 70; i++) {
      const x = r() * 512, y = (i % 2 ? 36 : 94) + r() * 18, far = 1 + r() * r() * 7
      blot(x, y, far * 2.2, '112,58,22', .75)
      c.fillStyle = '#17120f'; c.beginPath()
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, d = far * (.45 + r() * .75); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * .7) }
      c.fill()
    }
    for (let i = 0; i < 900; i++) { c.fillStyle = 'rgba(24,16,10,.45)'; c.fillRect(r() * 512, 12 + r() * 104, 1 + r() * 2, 1 + r() * 2) }
  })
  const enamel = new T.MeshStandardMaterial({ map: chipped, roughness: .42, metalness: .15, side: T.DoubleSide })
  const profile = [[0, .006], [.138, .006], [.146, 0], [.158, .006], [.186, .106], [.2, .116], [.202, .124], [.193, .127], [.18, .116], [.151, .018], [0, .016]]
  return new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 40), enamel)
}

// Goods standing against the repair stall's partition; z is measured from just north of it.
function goods() {
  const all = new T.Group()
  const cane = ground.basket(.19, .34)
  cane.position.set(3.72, 0, -.06)
  cane.scale.set(1.35, 1.25, 1.35)
  // Plastic sacks, slumped and creased, heaped beside the tin with one on top of it (P35).
  const white = new T.MeshStandardMaterial({ color: '#b9bab2', roughness: .3, flatShading: true })
  const sacks = new T.Group()
  sack(sacks, [2.5, .17, -.02], [.19, .21, .16], [0, .5, .05], 3)
  sack(sacks, [2.46, .42, .01], [.14, .15, .13], [0, 2.1, -.22], 7)
  sack(sacks, [2.21, .13, -.02], [.14, .15, .13], [0, 1.2, .12], 5)
  sack(sacks, [2.86, .4, .0], [.11, .14, .1], [0, 4, -.08], 11)
  const creased = new T.Vector3()
  sacks.traverse(o => {
    if (!(o instanceof T.Mesh) || o.geometry instanceof T.TorusGeometry) return
    o.material = white
    const at = o.geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      creased.fromBufferAttribute(at, i)
      const k = 1 + .2 * Math.sin(creased.x * 7 + creased.y * 3) * Math.sin(creased.z * 6 - creased.y * 5) + .08 * Math.sin((creased.x + creased.z) * 17)
      at.setXYZ(i, creased.x * k, creased.y, creased.z * k)
    }
    o.geometry.computeVertexNormals()
  })
  const metal = new T.MeshStandardMaterial({ color: '#a7aaa4', roughness: .28, metalness: .75 })
  const tin = new T.Mesh(new T.BoxGeometry(.2, .27, .17), metal)
  tin.position.set(2.86, .135, .02)
  // An invented oil brand.
  const words = [[0x5bcc, 0x8c50], [0x751f, 0x6cb9]].map(codes => String.fromCharCode(...codes))
  const label = new T.Mesh(new T.PlaneGeometry(.15, .2), new T.MeshStandardMaterial({ roughness: .5, map: canvasMap(128, 170, c => {
    c.fillStyle = '#e8dfc4'; c.fillRect(0, 0, 128, 170)
    c.fillStyle = '#a3251c'; c.beginPath(); c.ellipse(64, 50, 44, 26, 0, 0, 7); c.fill(); c.fillRect(8, 116, 112, 34)
    c.fillStyle = '#c79a2e'; c.fillRect(8, 102, 112, 6)
    c.fillStyle = '#e8dfc4'; c.font = 'bold 26px serif'; c.textAlign = 'center'; c.fillText(words[0], 64, 60); c.fillText(words[1], 64, 143)
  }) }))
  label.position.set(2.86, .135, -.067)
  label.rotation.y = Math.PI
  for (let i = 0; i < 4; i++) {
    const plate = new T.Mesh(new T.CylinderGeometry(.13, .11, .022, 26), metal)
    plate.position.set(3.18, .012 + i * .03, -.02)
    all.add(plate)
  }
  // The blue tub at the back of the delivery corner (P35).
  const blue = new T.MeshStandardMaterial({ color: '#1d4f9c', roughness: .3, side: T.DoubleSide })
  const tub = new T.Mesh(new T.CylinderGeometry(.16, .125, .2, 28, 1, true), blue), lip = new T.Mesh(new T.TorusGeometry(.16, .012, 8, 30), blue)
  tub.position.set(3.45, .1, .01)
  lip.position.set(3.45, .2, .01)
  lip.rotation.x = Math.PI / 2
  // Where each thing stands, the floor is darkened under it.
  for (const [x, wide, long] of [[2.4, .66, .42], [2.86, .34, .3], [3.18, .34, .32], [3.45, .42, .36], [3.72, .66, .56]])
    all.add(contact(wide, long, .72, [x, .007, x === 3.72 ? -.06 : 0]))
  all.add(cane, sacks, tin, label, tub, lip)
  return all
}

// Placed at the far wall of the lane's south end (z is measured back from it), inside the blocked strip there.
function washClutter() {
  const all = new T.Group(), r = random(2700)
  const iron = new T.MeshStandardMaterial({ color: '#15130f', roughness: .3, metalness: .7 })
  const rust = new T.MeshStandardMaterial({ color: '#4a2a18', roughness: .5, metalness: .5 })
  const basket = new T.Group()
  for (let i = 0; i < 6; i++) {
    const hoop = new T.Mesh(new T.TorusGeometry(.13 + i * .014, .006, 5, 30), iron)
    hoop.rotation.x = Math.PI / 2
    hoop.position.y = .02 + i * .04
    basket.add(hoop)
  }
  for (let i = 0; i < 18; i++) {
    const a = i / 18 * Math.PI * 2
    rod(basket, [Math.cos(a) * .13, .02, Math.sin(a) * .13], [Math.cos(a) * .2, .22, Math.sin(a) * .2], .005, iron, 5)
  }
  // Right of the can that fills under the end spout, in front of the raised floor (standpipe-yard.ts).
  basket.position.set(1.63, 0, -.36)
  basket.scale.setScalar(.8)
  all.add(basket)
  for (let i = 0; i < 9; i++) {
    const x = -1.25 + r() * 2.3, z = -.1 - r() * .1
    rod(all, [x, .02 + r() * .05, z], [x + (r() - .5) * .6, .02 + r() * .09, z - r() * .16], .008 + r() * .012, i % 2 ? rust : iron, 6)
  }
  // A sodden offcut with eased, knocked edges, its grain dark with water.
  const sodden = ground.oldTimber(2701)
  sodden.color.set('#8c7860'); sodden.roughness = .45
  const plank = new T.Mesh(new RoundedBoxGeometry(.75, .068, .11, 2, .008), sodden)
  plank.position.set(-.55, .0405, -.34)
  plank.rotation.y = .18
  all.add(plank)
  const basin = ground.washBasin(.27)
  basin.position.set(-.76, 0, -.22)
  all.add(basin)
  for (let i = 0; i < 26; i++) {
    const bit = ground.scrap((['can', 'crumbs', 'crumbs', 'stick', 'wrapper'] as const)[i % 5], 2700 + i)
    bit.position.set(-1.25 + r() * 2.4, .006, -.08 - r() * r() * .3)
    bit.rotation.y = r() * 6
    all.add(bit)
  }
  return all
}

// Batching merges by material and drops face groups, so a mesh with a material per face would vanish.
function plain(mesh: T.Mesh) {
  if (!Array.isArray(mesh.material)) return
  mesh.material = mesh.material[0]
  mesh.geometry.clearGroups()
}

export function groundPieces(shell: T.Group) {
  if (!placed) return
  function put(piece: T.Object3D, id: string, x: number, y: number, z: number, yaw = 0) {
    piece.position.set(x, y, z)
    piece.rotation.y = yaw
    // Batching moves geometry in place, so no two meshes may share one.
    piece.traverse(o => { if (o instanceof T.Mesh) { o.geometry = o.geometry.clone(); plain(o) } })
    shell.add(tag(piece, id))
  }

  // Under the taps: small wet setts and a floor drain (P27), the stamped drain mat and black mat (P26).
  const far = crossings[0].at.z + halfWidth
  put(ground.washFloor(2.2, .8, 12, [.6, -.19], [-.34, 1.1]), 'lane-arrival-floor', 0, .001, far - .45)
  put(ground.drainMat(.72, .44), 'lane-arrival-floor', -.74, .0078, far - 1.34, .04)
  // Stand just above the pavement glaze (up to .0076 m), clear of the wash kerb.
  // The three wet patches belong to the rubber between the studs.
  const mat = ground.wetMat(1, .52, 14, [[-.11, .037, .34, .2], [.236, .096, .22, .28], [.047, -.053, .4, .12]])
  put(mat, 'lane-arrival-floor', .45, .0078, far - 1.21, -.06)
  // The concrete round the taps stays soaked and dark, so the setts and mats do not sit on a dry pale floor.
  for (const [i, [x, z, wide, long]] of [[-.55, -1.25, 1.3, .9], [.55, -1.15, 1.5, 1], [0, -.8, 2.3, .7], [.95, -.55, .9, .9]].entries())
    {
      const soak = ground.puddle(wide, long, 61 + i, .4)
      // A wide wet patch scatters the lamp overhead, so it does not show as one hard bright dot.
      // Thin enough that the setts still show through where it laps over them: the last two lie mostly on them.
      soak.traverse(o => { if (o instanceof T.Mesh) Object.assign(o.material as T.MeshStandardMaterial, { roughness: .16, opacity: i < 2 ? .55 : .3 }) })
      put(soak, 'lane-pavement', x, .003 + i * .0002, far + z)
    }
  // Black hoses snaking over the plate and the setts, and a brass rod among them (P26, P27).
  const hoses = new T.Group()
  const rubber = ground.hoseRubber(17)
  const run = (points: number[][], radius: number, material: T.Material) => hoses.add(ground.slackHose(points, radius, material))
  run([[-.92, .09, -.14], [-.88, .03, -.4], [-.82, .019, -.6], [-.9, .019, -.82], [-.86, .019, -1.04]], .011, rubber)
  run([[-.56, .1, -.14], [-.62, .03, -.42], [-.52, .018, -.66], [-.56, .018, -.92], [-.3, .018, -1.0]], .0095, rubber)
  run([[-1.14, .016, -.7], [-.86, .041, -.63], [-.54, .041, -.61], [-.4, .015, -.66]], .009, rubber)
  run([[-1.16, .013, -.76], [-.86, .042, -.77], [-.52, .04, -.76], [-.36, .013, -.93]], .006, new T.MeshStandardMaterial({ color: '#9a7a38', roughness: .2, metalness: .85 }))
  // A thin grey supply pipe lies down across the plate (P26), and more slack hose over the setts (P27).
  rod(hoses, [-.68, .075, -.1], [-.74, .06, -1.02], .012, new T.MeshStandardMaterial({ color: '#8d9290', roughness: .28, metalness: .7 }))
  // It lies slack along the wall side, so the setts and the gully stay in view.
  run([[.95, .09, -.16], [.8, .04, -.21], [.46, .016, -.23], [.16, .016, -.3], [-.1, .016, -.29], [-.32, .016, -.38], [-.5, .016, -.36]], .0095, rubber)
  put(hoses, 'lane-arrival-floor', 0, 0, far)

  // On and beside the black mat (P26): a grey pipe along its back edge, a balled white paper and a
  // plastic slipper left there.
  const beside = new T.Group()
  // Just clear of the front of the wash floor's kerb.
  rod(beside, [.02, .045, -.928], [1.02, .045, -.95], .019, new T.MeshStandardMaterial({ color: '#8f948e', roughness: .25, metalness: .6 }))
  const paper = ground.wad(.045, '#d9d8cf', 812)
  paper.position.set(.14, .026, -1.22)
  beside.add(paper)
  const brown = new T.MeshStandardMaterial({ color: '#4a3020', roughness: .42 })
  const sole = new T.Mesh(new T.CapsuleGeometry(.047, .15, 4, 14).rotateX(Math.PI / 2).scale(1, .24, 1), brown)
  sole.position.set(.27, .034, -1.115)
  sole.rotation.y = -.5
  const strap = new T.Mesh(new T.TorusGeometry(.043, .011, 6, 18, Math.PI), brown)
  strap.position.set(0, .006, .035)
  sole.add(strap)
  beside.add(sole)
  put(beside, 'lane-arrival-floor', 0, 0, far)

  // Instanced pieces are marked live, so that batching leaves their instances alone.
  // Set down so that the beads sit on the faces of the setts, behind the kerb.
  const drops = ground.droplets(1.7, .6, 140, 4)
  drops.userData.live = true
  put(drops, 'lane-arrival-floor', 0, -.0202, far - .45)

  // Litter in the lane takes the pale of the sky slot, as P23 shows it, and does not turn black at night.
  // The skins are shared with other places, so the lane lights its own copies.
  const lit = new Map<T.Material, T.Material>()
  const skyLit = (piece: T.Object3D) => (piece.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial) || o.material.envMap) return
    let made = lit.get(o.material)
    if (!made) {
      const copy = o.material.clone()
      copy.envMap = skySlot(); copy.envMapIntensity = .55
      lit.set(o.material, made = copy)
    }
    o.material = made
  }), piece)

  // Litter drifted to the wall feet (P23). Each drift thickens toward its own -X, which faces the wall.
  // It is trodden and grimed, so it is darker than the loose pieces.
  const grimed = new Map<T.Material, T.MeshStandardMaterial>()
  const dim = (piece: T.Object3D) => (piece.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial)) return
    let made = grimed.get(o.material)
    if (!made) { grimed.set(o.material, made = o.material.clone()); made.color.multiply(new T.Color('#85807a')); made.roughness = Math.max(made.roughness, .55) }
    o.material = made
  }), piece)
  const spillZ = 4.15
  const driftBounds: T.Box3[] = []
  const toSpill = new T.Vector3(0, 0, -spillZ)
  // The first stops short of the fallen sheet's low edge (fallen-services.ts), at x = -.77.
  for (const [i, [side, x, z]] of [[-1, .58, 5.4], [1, .76, 5.6], [-1, .72, 3.1], [1, .74, -5.75], ].entries())
{
    // Crumpled paper and bags are the biggest things in the drifts of P23.
    const drift = ground.litterDrift(.34, 1.15, 48, 11 + i, { size: 1.15, wads: 6, sodden: true })
    // Each scrap follows the floor under it, which dips and rises along the drift.
    for (const scrap of drift.children) scrap.position.y += laneHeight(side * (x - scrap.position.x), z - side * scrap.position.z) - laneHeight(side * x, z)
    // The one beside the fallen sheet is grimed, so it does not show brighter than the sheet.
    put(i ? skyLit(drift) : dim(skyLit(drift)), 'lane-litter', side * x, laneHeight(side * x, z), z, side < 0 ? 0 : Math.PI)
    if (Math.abs(z - spillZ) < 2) {
      drift.updateMatrixWorld(true)
      for (const scrap of drift.children) driftBounds.push(new T.Box3().setFromObject(scrap, true).translate(toSpill))
    }
  }
  // P23 also heaps rubbish at the far end: banked by the shop front, short of the repair door and clear
  // of the drain pipe. The heap and its place are invented to that reading.
  const bank = rubbishBank(.34, .7, 7)
  put(skyLit(bank), 'lane-litter', .57, laneHeight(.57, -4.78), -4.78, Math.PI)
  // The spill right across the middle of the alley (P23), between two of the heaved slabs. Each piece
  // follows the floor under it.
  const spill = litterSpill(1.15, .95, 3, driftBounds)
  for (const piece of spill.children) piece.position.y += laneHeight(piece.position.x, spillZ + piece.position.z) - laneHeight(0, spillZ)
  put(skyLit(spill), 'lane-litter', 0, laneHeight(0, spillZ), spillZ)
  // Standing water and a broken corner of slab along the walls (P24).
  // The shop fronts stand out to about .85 m from the middle, so these lie in the walkway: water is flat.
  const pools = [
    [-.42, 1.15, .6, 1.3], [.36, -.35, .5, 1], [-.3, 3.9, .55, 1.1], [.34, 6.3, .5, .9], [-.12, -6.45, .5, .8],
  ].map(([x, z, wide, long], i) => {
    const pool = ground.puddle(wide, long, 21 + i, 1.3)
    put(pool, 'lane-pavement', x, laneHeight(x, z) + .004, z)
    return pool
  })
  const corner = brokenCorner()
  put(corner, 'lane-broken-slab', -.7, 0, 1.9, .2)
  // Feet carry the spill up and down the alley, so it joins the drifts and does not stop in one band. This
  // is a reading of P23, with no recorded extent.
  shell.updateMatrixWorld(true)
  const trailZ = 4.4
  const toTrail = new T.Vector3(0, 0, -trailZ)
  const solid = [...pools, corner].map(o => new T.Box3().setFromObject(o).translate(toTrail))
  shell.traverse(o => {
    // Include soft sheets and the spill's loose shreds as well as rigid pieces.
    if (o.userData.lie || (o.parent === spill && o instanceof T.Mesh))
      solid.push(new T.Box3().setFromObject(o, true).translate(toTrail))
  })
  const trail = troddenLitter(1.44, 4.6, 5, (x, z) => laneHeight(x, trailZ + z), solid)
  put(skyLit(trail), 'lane-litter', 0, 0, trailZ)
  // North of the toilet the walls close in to .7 m and the floor steps up. Each scrap sits on its own
  // step, and stays paler than the rest because hardly any light reaches this end.
  for (const [i, [side, z]] of [[-1, -7.55], [1, -8.2], [-1, -9.1], [1, -9.7]].entries()) {
    const x = side * .5, drift = ground.litterDrift(.3, 1.1, 30, 31 + i, { sodden: true })
    for (const scrap of drift.children) scrap.position.y += laneHeight(x - side * scrap.position.x, z - side * scrap.position.z) - laneHeight(x, z) + .012
    put(dim(drift), 'lane-litter', x, laneHeight(x, z), z, side < 0 ? 0 : Math.PI)
  }

  // The dark, smooth wet concrete of a delivery workshop (P35), across the whole floor of the repair stall.
  const stallNorth = noodleBay.north + repairShift, stallSouth = workshop.partition
  const concrete = ground.workshopFloor(noodleBay.rear - noodleBay.inner, stallSouth - stallNorth, 4)
  put(concrete, 'lane-side-floor', (noodleBay.inner + noodleBay.rear) / 2, .003, (stallNorth + stallSouth) / 2)

  // What stands on that floor (P35): a cane basket, tied white sacks, an oil tin with a paper label and
  // a stack of aluminium plates, along the partition where nobody walks.
  put(goods(), 'lane-side-floor', 0, 0, workshop.partition - .2)

  // Rubbish catching grille slung over the lane (P32): sagging iron mesh with what has landed on it.
  put(overhead(), 'lane-litter', 0, 0, 4.55)

  // Clutter against the wall behind the taps (P27): a wire basket, old pipes and a sodden plank.
  put(washClutter(), 'lane-arrival-floor', 0, 0, far)

  // Broken mortar and a raised slab under the bench at the noodle works (P29).
  // By the near end of the wrapping table, its broken face to the door.
  const works = ground.flouredFloor(1.1, .6, 6, false)
  works.scale.set(1.2, 1.25, 1.2)
  put(works, 'lane-litter', 3.2, .002, -1.98, -Math.PI / 2)
  put(grit(), 'lane-litter', 0, 0, 0)
  put(dirt(1.7, 1.5), 'lane-litter', 3.05, .013, -2.05)

  roofClutter(put)
  if (tier !== 'low') addFlyover(shell)
  restStudies(put)

}

// The landing sits where almost no light falls, so it gives back a little of its own tiles. Used by the old stair.
export function lightLanding(piece: T.Object3D) {
  piece.traverse(o => {
    if (!(o instanceof T.Mesh) || !(o.material instanceof T.MeshStandardMaterial) || !o.material.map) return
    o.material = o.material.clone()
    o.material.emissive.set('#d0d0c0'); o.material.emissiveMap = o.material.map; o.material.emissiveIntensity = tier === 'low' ? .11 : .055
  })
}

// The broken corner of slab by the wall (P24), its crumbs lying round it.
function brokenCorner() {
  const all = new T.Group(), r = random(909), { slab, chips, bed } = ground.brokenConcrete(skySlot())
  const plate = new T.Mesh(ground.brokenPlate(.3, .5, .042, 9), slab)
  all.add(plate)
  const cover = ground.footprint([plate])
  // The bed is kept narrow here, short of the shop front.
  all.add(ground.brokenBed([plate], 909, bed, .06))
  for (let i = 0; i < 60; i++) {
    const s = .004 + r() * r() * .022, along = r() - .5, side = r() < .5 ? -1 : 1
    const x = i % 3 ? side * (.13 + r() * r() * .07) : along * .28, z = i % 3 ? along * .5 : side * (.23 + r() * r() * .1)
    if (cover.under(x, z, s * 1.2) !== undefined) continue
    const chip = ground.shard(s, s * .7, s * (.6 + r() * .4), 960 + i, chips)
    chip.position.set(x, -.0015, z)
    chip.rotation.y = r() * 6
    all.add(chip)
  }
  return all
}

// Folds a smooth wad into the sharp creases of screwed-up paper.
function crease(geometry: T.BufferGeometry, seed: number) {
  const p = geometry.attributes.position, at = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    at.fromBufferAttribute(p, i)
    const fold = Math.abs(ground.noise(at.x * 55 + at.y * 30 + seed, at.z * 55 - at.y * 35) - .5)
    at.x *= .93 + fold * .25; at.z *= .93 + fold * .25
    if (at.y > 0) at.y *= .85 + fold * .6
    p.setXYZ(i, at.x, at.y, at.z)
  }
  geometry.computeVertexNormals()
}

// Balls of grimy paper and a trodden sheet of newspaper left on a slab (P24), each resting on what is under it.
function paperOn(slab: T.Group, cover: ReturnType<typeof ground.footprint>, wide: number, long: number, seed: number) {
  const r = random(seed)
  // The height of the slabs, or the floor, below a point given in the slab's own frame.
  // The wider reach bridges a narrow crack, so nothing dips into it.
  const top = (x: number, z: number) => cover.under(x, z, .018) ?? .004
  const reserved: [number, number, number][] = []
  // Two lie on the slab and one has rolled off beside it.
  for (let k = 0; k < 3; k++) {
    const x = -wide * (k < 2 ? .14 + r() * .24 : .58), z = (k - 1) * long * .24 + r() * .06
    const ball = ground.wad(.036 - k * .006, k ? '#98958a' : '#857f6f', seed + k)
    ball.traverse(o => { if (o instanceof T.Mesh) crease(o.geometry, seed + k) })
    ball.position.set(x, 0, z)
    ball.rotation.y = r() * 6
    // Stiff paper keeps its creases and stands higher than a soft bag.
    ball.scale.y = 2
    ball.traverse(o => { if (o instanceof T.Mesh) Object.assign(o.material as T.MeshStandardMaterial, { flatShading: true, envMap: skySlot(), envMapIntensity: .5 }) })
    // Settle the lowest crease against the concrete, including where a wad straddles a break.
    ball.updateMatrix()
    const at = new T.Vector3()
    let lift = -Infinity
    ball.traverse(o => {
      if (!(o instanceof T.Mesh)) return
      const p = o.geometry.attributes.position
      for (let i = 0; i < p.count; i++) {
        at.fromBufferAttribute(p, i).applyMatrix4(ball.matrix)
        lift = Math.max(lift, top(at.x, at.z) - at.y)
      }
    })
    ball.position.y = lift + .0005
    reserved.push([x, z, (.036 - k * .006) * 2])
    slab.add(ball)
  }
  // Pressed flat and soaked, it takes the shape of what it lies on.
  const geo = new T.PlaneGeometry(.27, .2, 18, 14).rotateX(-Math.PI / 2).rotateY(r() * 6)
  const p = geo.attributes.position, x = wide * (.08 + r() * .2), z = -long * (.05 + r() * .25)
  for (let k = 0; k < p.count; k++) {
    const px = x + p.getX(k), pz = z + p.getZ(k)
    p.setXYZ(k, px, top(px, pz) + .0025 + .004 * Math.abs(Math.sin(px * 61 + pz * 37) * Math.sin(pz * 53)), pz)
  }
  geo.computeVertexNormals()
  // Lit like the wet slab under it: without the sky it would show as a black hole at night.
  const { map } = newsprint(seed % 2)
  slab.add(new T.Mesh(geo, new T.MeshStandardMaterial({ map, color: '#cfc9bd', roughness: .55, alphaTest: .5, side: T.DoubleSide, envMap: skySlot(), envMapIntensity: .5 })))
  reserved.push([x, z, .17])
  return reserved
}

// The lane floor as P22 and P24 show it: pale grey concrete under a film of water that throws back the
// sky slot and the lamps. It reuses the floor already there and changes only how it takes the light.
const floors = new Set(['lane-steps', 'lane-wet-grit', 'lane-broken-slab', 'lane-arrival-floor', 'lane-side-floor'])
export function wetLane(shell: T.Group, pavement: T.Mesh) {
  if (!placed) return
  const sky = ground.lampSmears(), done = new Set<T.Material>()
  function wet(material: T.Material | T.Material[], tone: number, gloss: number, shine: number) {
    // A floor that brings its own water and warm reflections keeps them.
    if (!(material instanceof T.MeshStandardMaterial) || done.has(material) || material.userData.ownWet) return
    done.add(material)
    // A touch warm of neutral, as the old concrete in P22 is.
    material.color.multiply(new T.Color(tone, tone * .96, tone * .9))
    material.roughness *= gloss
    // A surface that brought its own reflection keeps it.
    if (material.envMap) return
    material.envMap = sky
    material.envMapIntensity = shine
  }
  wet(pavement.material, 1.55, .55, .5)
  // Once the paving has its wet tint, so the glaze over it starts from the same.
  dressGlaze(shell, pavement)
  // The cement lips of the drain stand wet and pale beside its black water (P22).
  shell.traverse(o => {
    if (o instanceof T.Mesh && docOf(o) === 'lane-gutter' && o.material instanceof T.MeshStandardMaterial && !o.material.transparent) wet(o.material, 1.45, .7, .8)
  })
  shell.traverse(o => { if (o instanceof T.Mesh && floors.has(docOf(o) ?? '')) wet(o.material, 1.7, .9, .5) })

  // The cover in the road with the crescent ridges of P22, in place of the plainer one.
  for (const part of shell.children.filter(o => docOf(o) === 'lane-drain-cover')) shell.remove(part)
  const cover = ground.ironCover(.235)
  cover.position.set(.27, .004, -2.75)
  cover.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    o.geometry = o.geometry.clone()
    wet(o.material, 1.3, 1, .9)
  })
  shell.add(tag(cover, 'lane-drain-cover'))
  // Its broken cement collar and the rubble off it.
  const rubbleRing = ground.coverRubble(.235, .42, 208)
  rubbleRing.position.set(.27, .016, -2.75)
  shell.add(tag(rubbleRing, 'lane-wet-grit'))

  // Stained, pitted and wet in patches, the broken faces showing their stones (P24).
  const { slab: concrete, chips: rubble, bed } = ground.brokenConcrete(skySlot())
  const surface = ground.dampPlateMaterial(concrete)

  // Heaved plates lying askew in the walkway (P24), big and small and unevenly spaced, most of them a thick
  // snapped one with a thinner piece slumped beside it. Under eight centimetres, so Mei steps over them.
  // The broadest break lies south of the litter spill. Sizes are estimates in metres.
  // x, z, width, length, yaw, height, then the loose piece's width, depth, offset and yaw.
  const heaved = [
    [.01, 5.34, 1.12, 1.13, .16, .078, .72, .29, .14, -.13],
    [-.03, 3.05, .82, .8, -.2, .064, .77, .32, -.04, .07],
    [.24, 2.02, .46, .62, .5, .05, .25, .25, .1, .3],
    [-.07, .32, .94, .88, .1, .072, .75, .35, -.09, -.1],
    [.22, -.68, .4, .5, -.5, .044, 0, 0, 0, 0],
    [-.08, -5.9, .6, .74, .24, .06, .42, .3, .08, .2],
  ]
  for (const [i, [x, z, wide, long, yaw, high, width, depth, shift, turn]] of heaved.entries()) {
    const slab = new T.Group(), r = random(610 + i)
    slab.position.set(x, .003, z)
    slab.rotation.y = yaw
    // The first is the thick block of P24, heaved clear of the floor along its near edge.
    const block = i === 0
    const plate = new T.Mesh(ground.dampPlate(wide, long * .68, high, 140 + i, block ? .03 : 0), surface)
    plate.position.z = -long * .14
    const parts = [plate]
    slab.add(plate)
    if (width) {
      const flat = new T.Mesh(ground.dampPlate(width, depth, .03, 170 + i), surface)
      flat.position.set(shift, 0, long * .23 + depth / 2)
      flat.rotation.y = turn
      // Slid away from the thick piece until a finger's width is clear between them.
      const thick = ground.footprint([plate]), p = flat.geometry.attributes.position, at = new T.Vector3()
      const runsInto = () => {
        flat.updateMatrix()
        for (let k = 0; k < p.count; k++) {
          at.fromBufferAttribute(p, k).applyMatrix4(flat.matrix)
          if (thick.under(at.x, at.z, .012) !== undefined) return true
        }
        return false
      }
      while (runsInto()) flat.position.z += .01
      parts.push(flat)
      slab.add(flat)
    }
    // Fragments broken off: packed along the breaks and strewn close round the foot, a few large and many small,
    // none running into a slab or each other. The ball of paper that rolled off keeps its place.
    const cover = ground.footprint(parts), placed: [number, number, number][] = [[-wide * .58, long * .24 + .03, .07]]
    // Lumps of the slab knocked right off and left lying where they fell: thick, sharp, each still wearing its
    // trowelled skin. They stand clear of the slabs, of each other and of the paper that rolled off.
    const lumps: T.Mesh[] = []
    const radii: number[] = []
    for (let c = 0; c < 40 && lumps.length < 3 + i % 3; c++) {
      const across = .07 + r() * r() * .12, deep = across * (.6 + r() * .3)
      const lump = new T.Mesh(ground.dampPlate(across, deep, .022 + r() * .026, 320 + i * 41 + c), surface)
      const side = r() < .5 ? -1 : 1, atEnd = r() < .35
      lump.position.set(atEnd ? (r() - .5) * wide : side * (wide * .5 + r() * .08), 0,
        atEnd ? -long * .5 - r() * .09 : (r() - .5) * long * .8)
      lump.rotation.y = r() * 6
      const reach = Math.hypot(across, deep) / 2
      const x = lump.position.x, z = lump.position.z
      // The lane's shop fronts stand out beyond .85 m from the middle.
      const out = Math.abs(slab.position.x + x * Math.cos(yaw) + z * Math.sin(yaw)) + reach
      if (out > .8 || cover.under(x, z, reach + .012) !== undefined || Math.hypot(x + wide * .58, z - long * .24 - .03) < reach + .05) continue
      if (lumps.some((o, j) => Math.hypot(x - o.position.x, z - o.position.z) < reach + radii[j] + .012)) continue
      radii.push(reach)
      lumps.push(lump)
      slab.add(lump)
    }
    const all = ground.footprint([...parts, ...lumps])
    // Stack water, crushed mortar and slab above the paving. The bed peaks at 5.5 mm before scaling.
    const mortar = ground.brokenBed([...parts, ...lumps], 610 + i, bed, .055)
    mortar.scale.y = .3
    mortar.position.y = -.002
    slab.add(mortar)
    const feet = parts.flatMap(part => {
      const p = part.geometry.attributes.position, found: T.Vector3[] = []
      for (let k = 0; k < p.count; k += 3) if (p.getY(k) < .004) found.push(new T.Vector3().fromBufferAttribute(p, k).applyMatrix4(part.matrix))
      return found
    })
    // Follow the actual broken edge. Reserve room for each wedge before scattering the fine grit.
    if (block) for (let c = 0; c < 5; c++) {
      const cx = (c - 2) * wide * .16, size = .018 + r() * .018
      const radius = size * 1.35
      let edge = -Infinity
      const rim = plate.geometry.attributes.position
      for (let k = 0; k < rim.count; k++) {
        if (Math.abs(rim.getX(k) - cx) < radius + .012) edge = Math.max(edge, rim.getZ(k) + plate.position.z)
      }
      if (!Number.isFinite(edge)) continue
      const cz = edge + radius + .021
      if (all.under(cx, cz, radius + .009) !== undefined) continue
      const wedge = ground.shard(size, size * .84, size * .72, 880 + c, rubble)
      wedge.position.set(cx, .0005, cz)
      wedge.rotation.y = r() * 6
      slab.add(wedge)
      placed.push([cx, cz, radius])
    }
    for (let c = 0; c < 260; c++) {
      const s = .006 + r() * r() * r() * .034, joint = c < 70
      const from = feet[Math.floor(r() * feet.length)], way = r() * 6.3, out = s + r() * r() * .1
      const cx = joint ? (r() - .5) * wide : from.x + Math.cos(way) * out
      const cz = joint ? long * .22 + (r() - .5) * .14 : from.z + Math.sin(way) * out
      const radius = s * 1.5
      if (all.under(cx, cz, radius + .009) !== undefined) continue
      if (placed.some(([px, pz, ps]) => Math.hypot(cx - px, cz - pz) < radius + ps)) continue
      placed.push([cx, cz, radius])
      const chunk = ground.shard(s, s * (.45 + r() * .5), s * (.6 + r() * .4), 700 + i * 300 + c, rubble)
      chunk.position.set(cx, .0005, cz)
      chunk.rotation.y = r() * 6
      slab.add(chunk)
    }
    // Leave the space occupied by the paper clear of grit.
    const reserved = i === 0 || i === 2 || i === 5 ? paperOn(slab, cover, wide, long, 940 + i * 10) : []
    for (let c = 0; c < 40; c++) {
      const s = .0025 + r() * r() * .006, cx = (r() - .5) * wide, cz = (r() - .5) * long
      const y = cover.under(cx, cz, s * 1.5)
      if (y === undefined || y < .012 || reserved.some(([x, z, radius]) => Math.hypot(x - cx, z - cz) < radius + s * 1.5)) continue
      reserved.push([cx, cz, s * 1.5])
      const bit = ground.shard(s, s * .7, s, 2400 + i * 50 + c, rubble)
      bit.position.set(cx, y + .0004, cz)
      bit.rotation.y = r() * 6
      slab.add(bit)
    }
    // Water lying against the low side.
    const pool = ground.puddle(wide * 1.1, long * .42, 230 + i, .5)
    pool.position.set((r() - .5) * .2, -.0065, long * .46) // The sheet starts 4 mm above its origin.
    slab.add(pool)
    shell.add(tag(slab, 'lane-broken-slab'))
  }
}
