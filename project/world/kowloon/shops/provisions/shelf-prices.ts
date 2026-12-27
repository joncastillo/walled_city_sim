import { paintedMap } from '../../../../materials/painted'
import * as T from 'three'
import { box, random, wire } from '../../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { tag } from '../../../../../engine/tag'

export const shelfPrices: Record<string, [string, string]> = {
  'shop-tea': ['\u9999\u7247\u8336', '$3 \u5305'], 'shop-mung-beans': ['\u7da0\u8c46', '$2.5 \u65a4'],
  'shop-peanuts': ['\u82b1\u751f', '$4 \u5305'], 'shop-potato-chips': ['\u85af\u7247', '6\u6beb'],
  'shop-milk': ['\u7149\u5976', '$2 \u7f50'],
}

// One price slip on the lip of the shelf under the first of each line in a cabinet. The cabinet's front is -X.
export function shelfPrice(cabinet: T.Object3D, id: string, y: number, z: number, done: Set<string>) {
  const price = shelfPrices[id]
  if (!price || done.has(id)) return
  done.add(id)
  const slip = shelfTag(...price, .105)
  slip.position.set(-.1862, y - .006, z)
  slip.rotation.set(0, -Math.PI / 2, slip.rotation.z, 'YXZ')
  cabinet.add(tag(slip, id))
}

// Roast nuts twisted up in paper cones, ready on the counter.
export function nutCones(room: T.Group) {
  const r = random(2741)
  const paper = new T.MeshLambertMaterial({ color: '#c3a878', side: T.DoubleSide })
  const nut = new T.MeshLambertMaterial({ color: '#b98a52' })
  const cone = (x: number, y: number, z: number) => {
    const g = new T.Group()
    const wrap = new T.Mesh(new T.CylinderGeometry(.034, .004, .1, 14, 1, true), paper)
    wrap.position.y = .05
    g.add(wrap)
    for (let i = 0; i < 16; i++) {
      const shell = new T.Mesh(new T.CapsuleGeometry(.0065, .01, 3, 7), nut)
      shell.position.set((r() - .5) * .044, .096 + r() * .014, (r() - .5) * .044)
      shell.rotation.set(r() * 3, r() * 3, r() * 3)
      g.add(shell)
    }
    g.position.set(x, y, z)
    room.add(tag(g, 'shop-peanuts'))
  }
  // Along the keeper's edge, clear of the cash box and the jar.
  for (const x of [3.42, 3.49, 3.56]) cone(x, .888, 1.648)
}

// Chips hang by their corners from a string under the top shelf.
export function chipString(room: T.Group) {
  const r = random(2743)
  const string = new T.Group()
  wire(string, [[2.55, 2.04, .43], [3.0, 1.99, .43], [3.45, 2.04, .43]], .0018, '#c9b990')
  const foil = ['#d8a62a', '#b8382a', '#d8a62a', '#2f6a8a', '#b8382a', '#d8a62a'].map(color => new T.MeshPhongMaterial({ color, shininess: 80 }))
  for (const [i, skin] of foil.entries()) {
    const x = 2.64 + i * .145, sag = 1.99 + Math.abs(x - 3) * .11
    const bag = new T.Mesh(new T.BoxGeometry(.095, .125, .03, 6, 8, 2), skin), p = bag.geometry.attributes.position
    for (let v = 0; v < p.count; v++) {
      const u = p.getX(v) / .0475, w = p.getY(v) / .0625
      p.setZ(v, p.getZ(v) * (.12 + .88 * Math.sqrt(Math.max(0, 1 - w ** 6))) * (1 - .4 * u * u) + .0016 * Math.sin(u * 9 + w * 13))
    }
    bag.geometry.computeVertexNormals()
    bag.position.set(x, sag - .075, .43)
    bag.rotation.set(0, (r() - .5) * .3, (r() - .5) * .16)
    string.add(bag)
    // The printed front stands a hair proud of the foil.
    const printedFace = new T.Mesh(new T.PlaneGeometry(.086, .108), new T.MeshPhongMaterial({ map: paintedMap('chipbag', 'color'), shininess: 70 }))
    printedFace.position.z = .0172
    bag.add(printedFace)
    box(string, [x, sag - .008, .432], [.012, .026, .008], '#8a7a58')
  }
  string.userData.doc = 'shop-potato-chips'
  room.add(string)
}
