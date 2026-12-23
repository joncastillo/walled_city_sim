import { sections } from '../shared/said'
import * as T from 'three'
import { fine } from '../../../../materials/fine'
import { jarLid } from '../../../../components/retail/jar-lid'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, rod, wire } from '../../../../engine/objects'

// Many small identical things become one instanced mesh each, to keep draw calls low on phones.
export function scatter(parent: T.Object3D, geometry: T.BufferGeometry, material: T.MeshStandardMaterial,
  frame: T.Object3D, items: { at: [number, number, number], scale?: [number, number, number], tilt?: number, color: string }[]) {
  const dummy = new T.Object3D(), tint = new T.Color(), parts: T.BufferGeometry[] = []
  items.forEach(item => {
    dummy.position.set(...item.at)
    dummy.rotation.set(0, 0, item.tilt ?? 0)
    dummy.scale.set(...(item.scale ?? [1, 1, 1]))
    dummy.updateMatrix()
    const part = geometry.clone().applyMatrix4(dummy.matrix.clone().premultiply(frame.matrix))
    tint.set(item.color)
    const colors = new Float32Array(part.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    part.setAttribute('color', new T.BufferAttribute(colors, 3))
    parts.push(part)
  })
  const paint = material.clone()
  paint.vertexColors = true
  const mesh = new T.Mesh(mergeGeometries(parts), paint)
  parent.add(mesh)
  return mesh
}

// Small things people buy by the piece: eggs, boiled sweets, and snack packets clipped on a hooked rail.
export function snacks(room: T.Group, top: number) {
  const said = sections(room)
  const pulp = new T.MeshStandardMaterial({ color: '#b6a07a', roughness: .95 })
  const tones = ['#e8dcc0', '#e2d3b2', '#c99a6a', '#d6b78a']
  const eggMaterial = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .55 })
  const eggs: Parameters<typeof scatter>[4] = []
  // Egg trays on a shelf in the back room, out of the way of feet and elbows.
  const shelfY = 1.18, wood = new T.MeshStandardMaterial({ color: '#4a3020', roughness: .85 })
  box(room, [4.98, shelfY, .26], [.74, .035, .3], wood)
  for (const x of [4.66, 5.3]) rod(room, [x, shelfY - .24, .12], [x, shelfY - .02, .37], .012, wood, 8)
  for (const [n, [x, up]] of [[4.82, 0], [5.15, 0], [4.82, .035]].entries()) {
    const frame = new T.Object3D()
    frame.position.set(x, shelfY + up, .26)
    frame.rotation.y = .04 * (n - 1)
    frame.updateMatrix()
    box(room, [x, shelfY + .03 + up, .26], [.3, .024, .25], pulp).rotation.y = .04 * (n - 1)
    const local: typeof eggs = []
    for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) {
      const k = i * 5 + j + n * 7
      // The lower tray under another one shows no eggs.
      if (n === 0 || k % 19 === 7) continue
      local.push({ at: [-.125 + i * .05, .065, -.1 + j * .05], scale: [.82, 1.15, .82], tilt: ((k * 13) % 5 - 2) * .04, color: tones[(k * 7) % 4] })
    }
    if (local.length) scatter(room, new T.SphereGeometry(.024, 8, 6), eggMaterial, frame, local)
  }

  said('shop-eggs')
  // A lidded glass jar of boiled sweets in red, yellow, green and white.
  const colours = ['#c8281e', '#e0b020', '#3a9a48', '#e9e4d6']
  const jar = new T.Object3D()
  jar.position.set(3.33, top, 1.6)
  jar.updateMatrix()
  const candy: typeof eggs = []
  for (let i = 0; i < 90; i++) {
    const a = i * 2.4, r = Math.sqrt((i * 37 % 90) / 90) * .06
    candy.push({ at: [Math.cos(a) * r, .03 + Math.floor(i / 22) * .033, Math.sin(a) * r], scale: [1, .7, 1], color: colours[i % 4] })
  }
  scatter(room, new T.SphereGeometry(.014, 14, 10), new T.MeshStandardMaterial({ color: '#ffffff', map: fine('china'), roughness: .25 }), jar, candy)
  const glass = new T.MeshPhongMaterial({ color: '#d8e0d6', transparent: true, opacity: .22, depthWrite: false, shininess: 80 })
  rod(room, [3.33, top, 1.6], [3.33, top + .17, 1.6], .075, glass, 20)
  const lid = jarLid(.072, .028)
  lid.position.set(3.33, top + .168, 1.6)
  room.add(lid)

  said('shop-sweet-jar')
  // Snack packets clipped to a rail on S hooks, hung high on the north wall.
  const rail = new T.Group()
  rod(rail, [-.4, 0, 0], [.4, 0, 0], .006, '#6a6a64', 8)
  for (const x of [-.4, .4]) rod(rail, [x, 0, 0], [x, 0, -.03], .005, '#6a6a64', 6)
  const art = ['#d9372b', '#e0a520', '#2f7d4a', '#2d5fa8', '#d9372b', '#e4d9b4', '#e0a520']
  art.forEach((c, i) => {
    const x = -.34 + i * .115
    wire(rail, [[x, 0, 0], [x + .012, -.012, 0], [x, -.026, .003], [x - .008, -.018, .006]], .0022, '#6a6a64')
    box(rail, [x, -.035, 0], [.03, .014, .012], '#2a2723')
    const pack = box(rail, [x, -.13, 0], [.085, .19, .022], new T.MeshStandardMaterial({ color: c, roughness: .45, metalness: .25 }))
    pack.rotation.z = ((i * 5) % 3 - 1) * .03
    box(rail, [x, -.225, 0], [.088, .008, .016], '#c9c4b4')
  })
  rail.position.set(3.0, 1.95, .36) // On the front edge of the shelves, not among the cartons on them.
  room.add(rail)
  said('shop-snack-packets')
}
