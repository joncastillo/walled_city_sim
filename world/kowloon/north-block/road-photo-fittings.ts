import * as T from 'three'
import { person, type Clothes, type PersonName } from '../../../components/characters/people'
import { road } from './road-plan'
import { kit, tone } from './road-kit'
import { redBag } from './road-red-bag'
import { washing } from './road-washing'
import { waiting } from './road-man-waiting'

// More things copied from the two 1980s photographs of Tung Tau Tsuen Road (scene database P03 and P06): a dentist's
// name in six white squares up a post, tubular railings along the kerb at the junction, washing on poles from the
// estate's upper floors, and two people on the city pavement. Sizes are judged by eye against people in the
// photographs. Where each one stands along the road is invented.
type Block = { x: number, z: number, hw: number, hd: number }

function drawn(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void, repeat?: [number, number]) {
  const canvas = document.createElement('canvas')
  canvas.width = w; canvas.height = h
  draw(canvas.getContext('2d')!)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace; map.anisotropy = 8
  if (repeat) { map.wrapS = map.wrapT = T.RepeatWrapping; map.repeat.set(...repeat) }
  return map
}

// Six white squares, one black brush character each, up a steel post beside a shop (P06, left of the KENT sign). The
// characters are read by eye from a small photograph as a Lee family dental clinic and may be wrong.
const stackName = '\u{674e}\u{6c0f}\u{7259}\u{79d1}\u{8a3a}\u{6240}'
export function nameStack() {
  const g = new T.Group(), k = kit(g), steel = tone('#6f7473', .5, 2), side = .42, first = 3.1
  k.tube(steel, 0, (first + side * 6 + .3) / 2, 0, .035, .04, first + side * 6 + .3)
  for (const [i, sign] of [...stackName].entries()) {
    const face = new T.MeshStandardMaterial({ roughness: .7, map: drawn(128, 128, c => {
      c.fillStyle = '#ece8dc'; c.fillRect(0, 0, 128, 128)
      // Rain streaks from the top edge and a rust bleed at the fixing.
      for (let s = 0; s < 9; s++) { c.fillStyle = 'rgba(70,62,50,' + (.05 + (s * 7 + i * 3) % 5 * .025) + ')'; c.fillRect((s * 37 + i * 19) % 124, 0, 3, 30 + (s * 53 + i * 11) % 80) }
      c.fillStyle = 'rgba(120,70,40,.35)'; c.fillRect(0, 56, 9, 12)
      c.strokeStyle = '#3a3a38'; c.lineWidth = 5; c.strokeRect(2, 2, 124, 124)
      c.fillStyle = '#17171a'; c.font = '500 86px "SignBrushEstate", "DFKai-SB", "KaiTi", serif'; c.textAlign = 'center'; c.textBaseline = 'middle'
      c.fillText(sign, 64, 68)
    }) })
    const y = first + (5 - i) * side + side / 2
    // The squares face along the road, both ways, and hang off the post on a short strap.
    const board = k.box(face, 0, y, -.3, .025, side - .02, side - .02)
    board.name = 'square-' + i
    k.box(steel, 0, y, -.05, .02, .03, .1)
    // Tied back to the shop front: a flat strap from the post to the wall behind each square.
    k.box(steel, 0, y + side * .4, .17, .025, .018, .34)
    k.box(steel, 0, y + side * .4, .34, .07, .05, .012)
  }
  return g
}

// One 2 m length of kerb railing, as P03 shows at the junction. On the city side: dark green paint, square posts, a
// top and a middle rail, and on some lengths a white board filling the lower half. Under the estate: a lighter, thinner
// rail of grey tube.
export function railing(city: boolean, boarded: boolean, turnedEnd = false) {
  const g = new T.Group(), k = kit(g)
  const coat = new T.MeshStandardMaterial({ roughness: .6, map: drawn(64, 128, c => {
    c.fillStyle = city ? '#2d4a3d' : '#8c918f'; c.fillRect(0, 0, 64, 128)
    // Rust breaking through at the joints and feet, and paint worn pale on the top.
    for (let i = 0; i < 26; i++) { c.fillStyle = i % 3 ? 'rgba(122,62,28,.5)' : 'rgba(215,220,210,.25)'; c.fillRect((i * 23) % 62, (i * 37) % 126, 2 + i % 5, 1 + i % 4) }
    c.fillStyle = 'rgba(96,48,22,.55)'; c.fillRect(0, 112, 64, 16)
  }) })
  const post = city ? .05 : .034, rails = city ? [.52, 1.0] : [.5, .95]
  for (const x of [-.96, 0, .96]) {
    if (city) k.box(coat, x, .52, 0, post, 1.04, post); else k.tube(coat, x, .5, 0, post / 2, post / 2, 1)
    k.box(coat, x, .012, 0, .12, .024, .12)
  }
  for (const y of rails) {
    if (city) k.box(coat, 0, y, 0, 1.92, .045, .045)
    else { const rail = k.tube(coat, 0, y, 0, .017, .017, 1.92); rail.rotation.z = Math.PI / 2 }
  }
  // The board is painted sheet, off white, dirty along its foot.
  if (boarded) k.box(new T.MeshStandardMaterial({ roughness: .85, map: drawn(128, 64, c => {
    c.fillStyle = '#dcd9ce'; c.fillRect(0, 0, 128, 64)
    const dirt = c.createLinearGradient(0, 64, 0, 30); dirt.addColorStop(0, 'rgba(70,62,50,.45)'); dirt.addColorStop(1, 'rgba(70,62,50,0)'); c.fillStyle = dirt; c.fillRect(0, 30, 128, 34)
    for (let i = 0; i < 6; i++) { c.fillStyle = 'rgba(90,80,64,.18)'; c.fillRect(8 + i * 21, 0, 2, 64) }
  }) }), 0, .29, 0, 1.84, .44, .018)
  if (city) {
    // As on P03: a capping strip along the top, domed post caps, bolt heads at the joints and a grimed gutter edge.
    const worn = tone('#6f8578', .45, 2), bolt = tone('#6b4a32', .7, 2)
    k.box(worn, 0, 1.03, 0, 1.94, .016, .07)
    for (const x of [-.96, 0, .96]) {
      k.add(new T.SphereGeometry(.036, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), worn, x, 1.042, 0)
      for (const y of rails) for (const s of [-1, 1]) k.add(new T.SphereGeometry(.009, 6, 4), bolt, x, y, s * .028)
    }
  }
  if (boarded) {
    const edge = tone('#8d897c', .6, 2)
    for (const y of [.075, .505]) k.box(edge, 0, y, 0, 1.86, .018, .03)
    for (const x of [-.88, -.3, .3, .88]) for (const y of [.12, .46]) for (const s of [-1, 1]) k.add(new T.SphereGeometry(.008, 6, 4), edge, x, y, s * .011)
  }
  if (turnedEnd) {
    // The run ends by turning in toward the pavement on a quarter bend, as at the corner in P03.
    for (const y of rails) { const bend = k.add(new T.TorusGeometry(.4, city ? .024 : .017, 6, 10, Math.PI / 2), coat, .96, y, .4); bend.rotation.x = Math.PI / 2; bend.rotation.z = -Math.PI / 2 }
    if (city) k.box(coat, 1.36, .52, .4, post, 1.04, post); else k.tube(coat, 1.36, .5, .4, post / 2, post / 2, 1)
  }
  return g
}

// The four people copied from the photographs.
// P03: someone in a dark jacket carrying a red bag along the city pavement, and a man in a white shirt at the kerb.
// P06: a man squatting at the kerb beside the hydrant and another standing at a shop front in a white shirt.
// [name, x on the block's road, z, turn, figure, clothes, what they do]
export const photoPeople: [string, number, number, number, PersonName, Clothes, boolean | 'squat' | 'stand'][] = [
  ['road-man-squatting', 30.8, road.kerb + .75, .5, 'porter', { top: '#c9c4b4', bottom: '#3c3a36', vest: 'trousers' }, 'squat'],
  ['road-man-at-shop', 27.4, road.kerb + 2.9, Math.PI + .12, 'barber', { top: '#e6e3da', bottom: '#2f3036', rolled: true }, 'stand'],
  ['road-walker-red-bag', 33.5, road.kerb + 1.5, Math.PI / 2, 'mum', { top: '#2f3138', bottom: '#35363b', jacket: '#1d2029' }, true],
  ['road-man-white-shirt', 39.6, road.kerb + .75, .35, 'clerk', { top: '#e9e6dc', bottom: '#34363c', rolled: true, ownSkin: true, shoes: '#24170f' }, false],
]

// Build one of them. Call settle once the holder stands in the scene, so the pose is taken where the figure is.
export function photoPerson(name: string) {
  const [, , , , who, clothes, bag] = photoPeople.find(p => p[0] === name)!
  const body = person(who, clothes), holder = new T.Group()
  holder.add(body.model)
  const bones = body.bones
  if (bag === 'squat') {
    // Down on his heels, knees wide, forearms resting on them.
    bones.hips.position.y -= .46
    for (const side of ['L', 'R'] as const) {
      // Turning about x, a positive angle swings a limb forward (-z, the way he faces).
      bones[`hip${side}`].rotation.x = 1.85; bones[`hip${side}`].rotation.z = side === 'L' ? -.22 : .22
      bones[`knee${side}`].rotation.x = -2.35
      bones[`ankle${side}`].rotation.x = .5
    }
    bones.torso.rotation.x = -.3
    bones.head.rotation.x = -.15
    // Busy hands, as in P06: forearms drawn in over the knees, sorting something from an enamel bowl.
    for (const side of ['L', 'R'] as const) { bones[`arm${side}`].rotation.x = .75; bones[`arm${side}`].rotation.z = side === 'L' ? .16 : -.16; bones[`elbow${side}`].rotation.x = .7 }
    const bowl = new T.Mesh(new T.CylinderGeometry(.13, .085, .075, 20, 1, true), new T.MeshStandardMaterial({ color: '#d8d6c8', roughness: .35, side: T.DoubleSide }))
    bowl.position.set(0, .04, -.42)
    holder.add(bowl)
    for (let i = 0; i < 26; i++) {
      const bean = new T.Mesh(new T.SphereGeometry(.014, 6, 4).scale(2.2, .6, .8), tone(i % 3 ? '#5c7a34' : '#8a9a4c', .7, 2))
      bean.position.set(Math.sin(i * 2.4) * (i < 14 ? .08 : .2), i < 14 ? .045 + i % 3 * .008 : .012, -.42 + Math.cos(i * 1.7) * (i < 14 ? .08 : .17))
      bean.rotation.y = i
      holder.add(bean)
    }
  } else if (bag === 'stand') {
    // Weight on one leg.
    // His back to the road, looking into the shop, arms hanging easy (P06).
    bones.hipL.rotation.z = -.06; bones.armR.rotation.z = -.05; bones.elbowR.rotation.x = .22; bones.elbowL.rotation.x = .15
  } else if (name === 'road-man-white-shirt') {
    waiting(body, holder)
  } else {
    // Mid stride: one leg forward, the other back, arms swinging against them.
    bones.hipL.rotation.x = -.32; bones.hipR.rotation.x = .26; bones.kneeR.rotation.x = -.3
    bones.armL.rotation.x = .22; bones.armR.rotation.x = -.2; bones.elbowL.rotation.x = .2; bones.elbowR.rotation.x = .25
    // Heel first on the leading foot, up on the toe behind, and low enough that the soles meet the paving.
    bones.ankleL.rotation.x = .26; bones.ankleR.rotation.x = -.06
    bones.hips.position.y -= .022
    bones.torso.rotation.x = -.05
    if (bag) {
      bones.armR.rotation.x = -.06; bones.armR.rotation.z = .1; bones.elbowR.rotation.x = .1
      body.close('R', .85)
      const carried = redBag()
      carried.position.set(0, -.082, -.006)
      bones.handR.add(carried)
    }
  }
  return { holder, settle: () => {
    holder.updateMatrixWorld(true); body.update(0, .5)
    // The bag hangs plumb from the fist, however the arm is held.
    const carried = holder.getObjectByName('red-bag')
    if (carried) {
      carried.quaternion.copy(carried.parent!.getWorldQuaternion(new T.Quaternion()).invert()).multiply(holder.getWorldQuaternion(new T.Quaternion()))
      carried.updateMatrixWorld(true)
    }
  } }
}

export function roadPhotoFittings(root: T.Group, blockers: Block[], low: boolean) {
  const group = new T.Group(), left: string[] = (globalThis as { roadFittingsLeftOut?: string[] }).roadFittingsLeftOut = []
  group.name = 'road-photo-fittings'
  // Stand a thing at the first clear spot from x eastward, clear of alley B's mouth, or leave it out and report it.
  const stand = (model: T.Object3D, name: string, x: number, z: number, hw: number, hd: number, yaw = 0) => {
    for (let step = 0; step < 10; step++) {
      const px = x + step * .6
      if (Math.abs(px) < 3.2 || blockers.some(b => Math.abs(b.x - px) < b.hw + hw + .05 && Math.abs(b.z - z) < b.hd + hd + .05)) continue
      blockers.push({ x: px, z, hw, hd })
      model.position.set(px, z > road.kerb && z < 0 || z < road.farKerb ? .09 : 0, z)
      model.rotation.y = yaw
      model.name = name
      group.add(model)
      return true
    }
    left.push(name + ' near x ' + x)
    return false
  }
  // Tight to the buildings, as in P06.
  stand(nameStack(), 'road-dentist-name-stack', 24.8, -.42, .06, .3)
  // Railings: three lengths on the city kerb west of the junction signals and three under the estate. Each length is
  // its own object so the run follows the road's turn. The gaps the stand rule leaves are where people cross.
  for (let i = 0; i < (low ? 2 : 3); i++) {
    const last = i === (low ? 1 : 2)
    stand(railing(true, i > 0, last), 'road-railing-city-' + i, 31.4 + i * 1.92, road.kerb + .16, .95, .04)
    stand(railing(false, false, last), 'road-railing-estate-' + i, 28 + i * 1.92, road.farKerb - .16, .95, .04)
  }
  group.add(washing(low))
  for (const [name, x, z, turn] of low ? [] : photoPeople) {
    const { holder, settle } = photoPerson(name)
    if (stand(holder, name, x, z, .26, .26, turn)) settle()
  }
  root.add(group)
}
