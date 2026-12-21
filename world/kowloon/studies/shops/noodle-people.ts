import { tag } from '../../../../engine/tag'
import { sections } from '../../kwong-ming/workshop/said'
import { T, box, rod, plaster, place, label, random, shell, glow, light, wire, tube, drum, type Shop } from './kit'
import { glossy } from '../../../../materials/shop-reflection'
import { aged } from '../../../../materials/oxidation'
import { reclaimed } from '../../../../materials/reclaimed'
import { canvasMap } from '../../../../materials/canvas-map'
import { flourFloor } from '../../../../components/props/flour-bag'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { grimy, floured, wallWear, sheetMap } from './flour-wear'
import { flourDust } from '../../kwong-ming/workshop/flour-dust'
import { loadRubbish } from '../../../../components/props/rubbish'
import { bag } from './crumple'
import { bobbed } from './child'
import { wallFan } from '../../../../components/household/wall-fan'
import { telephone } from '../../../../components/props/telephone'
import { person, loadPeople, loadCrowd } from '../../../../components/characters/people'

// The three figures of the noodle workshop: the maker, the helper and the child.
export async function noodleFigures() {
  await loadPeople()
  await loadCrowd()
  await loadRubbish()
}

// Flour and grease worked into one garment of a shared figure, found by its flat colour.
function soil(model: T.Object3D, colour: string, seed: number) {
  model.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) || part.material.color.getHexString() !== colour) return
    const worn = grimy('#' + colour, seed, { flour: .3, dirt: .28 }).map!
    worn.wrapS = worn.wrapT = T.RepeatWrapping
    worn.repeat.set(2, 2)
    part.material = part.material.clone()
    part.material.map = worn
    part.material.color.set('#ffffff')
  })
}

export function cast(g: T.Group) {
  const hand = new T.Vector3()
  const pose = (who: ReturnType<typeof person>, x: number, z: number, yaw: number, lean: number, nod: number, hands: [number, number, number][]) => {
    who.model.position.set(x, 0, z)
    who.model.rotation.y = yaw
    g.add(who.model)
    who.bones.torso.rotation.x = lean
    who.bones.head.rotation.x = nod
    who.model.updateMatrixWorld(true)
    for (const [i, side] of (['L', 'R'] as const).entries()) {
      who.reach(side, g.localToWorld(hand.set(...hands[i])))
      who.close(side, .5)
    }
    who.update(0, .5)
    who.model.updateMatrixWorld(true)
  }
  // The maker ties a paper packet at the table, a cigarette in the corner of the mouth.
  const maker = person('porter', { top: '#b3a08a', bottom: '#98907c' })
  // The cap goes on while the man still stands upright, then travels with the head.
  maker.model.position.set(.26, 0, -2.14)
  maker.model.rotation.y = -1.95
  g.add(maker.model)
  maker.model.updateMatrixWorld(true)
  const crown = g.worldToLocal(maker.bones.head.getWorldPosition(new T.Vector3()))
  // A soft flat cap of mottled grey, pulled down over the brow.
  const cap = grimy('#34343b', 74, { flour: .3, dirt: .4 }), hat = place(g, new T.Group(), crown.x - .012, crown.y + .128, crown.z, -1.95)
  const top = place(hat, new T.Mesh(new T.SphereGeometry(.108, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), cap), 0, 0, 0)
  top.scale.set(1.12, .86, 1.22)
  top.position.z = -.008
  const peak = place(hat, new T.Mesh(new T.CylinderGeometry(.075, .075, .012, 20, 1, false, Math.PI / 2, Math.PI), cap), 0, .006, -.085)
  peak.scale.z = .85
  peak.rotation.x = -.12
  hat.rotation.x = .12
  hat.updateMatrixWorld(true)
  maker.bones.head.attach(hat)
  maker.model.scale.setScalar(1.08)
  pose(maker, .26, -2.0, -1.95, -.2, -.3, [[.72, .98, -2.24], [.74, .98, -1.97]])
  tag(maker.model, 'shop-noodle-maker').userData.live = true
  soil(maker.model, 'b3a08a', 91)
  soil(maker.model, '98907c', 92)
  const waist = g.worldToLocal(maker.bones.hips.getWorldPosition(new T.Vector3()))
  const apron = new T.PlaneGeometry(.34, .56, 10, 12), folds = apron.attributes.position
  for (let i = 0; i < folds.count; i++) folds.setZ(i, .02 * Math.sin(folds.getX(i) * 52) * (.5 - folds.getY(i) / .56) - (folds.getX(i) / .17) ** 2 * .07)
  apron.computeVertexNormals()
  const linen = grimy('#c4bba4', 94, { flour: .5, dirt: .9, grain: true })
  linen.side = T.DoubleSide
  tag(place(g, new T.Mesh(apron, linen), waist.x + .145, waist.y - .24, waist.z, Math.PI / 2 - .12), 'shop-noodle-maker')
  const mouth = g.worldToLocal(maker.bones.chin.getWorldPosition(new T.Vector3()))
  const smoke = sections(g)
  rod(g, [mouth.x + .004, mouth.y + .014, mouth.z + .002], [mouth.x + .068, mouth.y - .014, mouth.z + .026], .0042, '#e8e4d8', 6)
  smoke('shop-noodle-maker')
  const parcel = place(g, new T.Mesh(new RoundedBoxGeometry(.15, .1, .2, 4, .045), plaster('#a67f4e', 76, .5)), .76, .975, -2.1, .2)
  tag(parcel, 'shop-noodle-packets')
  // A second worker at the back bench.
  const helper = person('clerk', { top: '#c2a25c', bottom: '#2c2c34' })
  soil(helper.model, 'c2a25c', 93)
  const stripes = canvasMap(64, 64, c => {
    c.fillStyle = '#22222c'
    c.fillRect(0, 0, 64, 64)
    c.fillStyle = '#8d8a84'
    for (let y = 0; y < 64; y += 16) c.fillRect(0, y, 64, 4)
  })
  stripes.wrapS = stripes.wrapT = T.RepeatWrapping
  stripes.repeat.set(5, 5)
  helper.model.traverse(part => {
    if (!(part instanceof T.Mesh) || !(part.material instanceof T.MeshStandardMaterial) || part.material.color.getHexString() !== '2c2c34') return
    part.material = part.material.clone()
    part.material.map = stripes
    part.material.color.set('#ffffff')
  })
  tag(helper.model, 'shop-noodle-helper').userData.live = true
  helper.model.scale.setScalar(.9)
  pose(helper, -.98, -3.55, 1.75, -.34, -.2, [[-1.38, .9, -3.45], [-1.38, .9, -3.7]])
  // The child standing at the corner of the table, the photograph's foreground.
  const child = person('mei', { top: '#b0261c', bottom: '#7c2b3e' })
  tag(child.model, 'shop-noodle-child').userData.live = true
  child.model.scale.setScalar(.9)
  child.bones.head.scale.setScalar(1.22)
  child.model.position.set(.04, 0, -1.34)
  child.model.rotation.y = 2.45
  bobbed(g, child)
  child.bones.head.rotation.y = .5
  child.bones.head.rotation.z = -.09
  child.bones.head.rotation.y = .8
  child.bones.head.rotation.z = -.2
  pose(child, .04, -1.34, 2.45, -.08, -.42, [[.3, .6, -1.36], [-.18, .5, -1.3]])
  dress(g, child)
}

// A sleeve or trouser leg that bends smoothly through its joints and narrows towards the end.
function limb(points: T.Vector3[], radius: (t: number) => number, material: T.Material) {
  const path = new T.CatmullRomCurve3(points, false, 'catmullrom', .35), shape = new T.TubeGeometry(path, 24, 1, 14), at = shape.attributes.position, p = new T.Vector3()
  for (let j = 0; j <= 24; j++) {
    const u = j / 24, centre = path.getPointAt(u)
    for (let k = 0; k <= 14; k++) {
      const i = j * 15 + k
      p.fromBufferAttribute(at, i).sub(centre).multiplyScalar(radius(u) * (1 + .09 * Math.sin(u * 41 + k * .9) * Math.sin(k * 2.1 + u * 13))).add(centre)
      at.setXYZ(i, p.x, p.y, p.z)
    }
  }
  shape.computeVertexNormals()
  return new T.Mesh(shape, material)
}

// The child's padded jacket: red over olive yellow with a zip and striped sleeves, laid over the posed figure.
function dress(g: T.Group, child: ReturnType<typeof person>) {
  const at = (name: string) => g.worldToLocal((child.bones as unknown as Record<string, T.Object3D>)[name].getWorldPosition(new T.Vector3()))
  const cloth = (draw: (c: CanvasRenderingContext2D) => void) => new T.MeshStandardMaterial({ roughness: .86, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    draw(c)
    const s = random(53)
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = s() < .6 ? '#1a0c0616' : '#f4e8d00e'
      c.fillRect(s() * 256, s() * 256, 2 + s() * 14, 1 + s() * 4)
    }
  }) })
  // Canvas rows run from the neck (top) to the hem; the middle column is the chest.
  const front = cloth(c => {
    c.fillStyle = '#a3281c'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#b08a22'
    c.beginPath()
    c.moveTo(0, 130)
    c.lineTo(128, 70)
    c.lineTo(256, 130)
    c.lineTo(256, 256)
    c.lineTo(0, 256)
    c.fill()
    c.fillStyle = '#d8d0bc'
    c.fillRect(126, 0, 4, 256)
    c.fillStyle = '#7c1a14'
    c.fillRect(0, 236, 256, 20)
  })
  const sleeve = cloth(c => {
    c.fillStyle = '#a3281c'
    c.fillRect(0, 0, 256, 256)
    c.fillStyle = '#ddd4c0'
    for (const y of [56, 76]) c.fillRect(0, y, 256, 5)
    c.fillStyle = '#7c1a14'
    c.fillRect(232, 0, 24, 256)
  })
  const hips = at('hips'), neck = at('head'), up = neck.clone().sub(hips), length = up.length()
  const profile = [[.098, -.02], [.108, .1], [.1, .35], [.11, .66], [.112, .8], [.085, .9], [.04, .95]].map(([r, v]) => new T.Vector2(r, v * length))
  const body = new T.LatheGeometry(profile, 28), p = body.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * (1 + .03 * Math.sin(p.getY(i) * 70 + p.getZ(i) * 40)), p.getY(i), p.getZ(i) * .74)
  body.computeVertexNormals()
  const coat = tag(place(g, new T.Mesh(body, front), hips.x, hips.y, hips.z), 'shop-noodle-child')
  coat.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), up.normalize()).multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), child.model.rotation.y + Math.PI))
  for (const side of ['L', 'R']) {
    const shoulder = at(`arm${side}`), elbow = at(`elbow${side}`), wrist = elbow.clone().lerp(at(`grip${side}`), .84)
    const top = shoulder.clone().lerp(neck.clone().setY(shoulder.y), .25)
    tag(place(g, limb([top, shoulder, elbow, wrist], u => .046 - .019 * u + (u > .9 ? .004 : 0), sleeve), 0, 0, 0), 'shop-noodle-child')
  }
  const collar = place(g, new T.Mesh(new T.TorusGeometry(.043, .016, 8, 20), front), neck.x, neck.y - .035, neck.z)
  collar.rotation.x = Math.PI / 2
  tag(collar, 'shop-noodle-child')
}

