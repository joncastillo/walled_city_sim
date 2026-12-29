import { sections } from '../shared/said'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { box, paint, rod, wire } from '../../../../../engine/objects'
import { paintedMap } from '../../../../materials/painted'
import { sweetJar } from '../../../../components/props/sweet-jar'
import { snackPacket } from '../../../../components/retail/snack-packet'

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
  const eggMaterial = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .55, map: paintedMap('eggshell', 'color') })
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
  const jar = sweetJar(8)
  jar.position.set(3.3, top, 1.625)
  room.add(jar)

  said('shop-sweet-jar')
  // Snack packets clipped to a rail on S hooks, hung high on the north wall. The rail is screwed to the two front
  // uprights of the third cabinet: their faces are at z .337, its posts at x 3.61 and 4.47.
  const rail = new T.Group(), steel = '#6a6a64'
  rod(rail, [-.385, 0, 0], [.505, 0, 0], .006, steel, 8)
  for (const x of [-.37, .49]) {
    rod(rail, [x, 0, 0], [x, 0, -.03], .005, steel, 6)
    box(rail, [x, 0, -.0312], [.022, .05, .0024], steel)
    for (const y of [-.017, .017]) rod(rail, [x, y, -.0305], [x, y, -.0282], .0038, '#3a3833', 8)
  }
  // One continuous metal section. The lower clip grips two seals with its
  // bridge in the 8 mm space between them. Dimensions here are in mm.
  const jaw = (double: boolean) => {
    const profile = new T.Shape()
    profile.moveTo(.3, -10)
    profile.lineTo(1.6, -10)
    profile.lineTo(3.2, -2)
    if (double) {
      profile.lineTo(3.2, 2)
      profile.lineTo(1.6, 10)
      profile.lineTo(.3, 10)
      profile.lineTo(2, 1)
      profile.lineTo(-2, 1)
      profile.lineTo(-.3, 10)
      profile.lineTo(-1.6, 10)
      profile.lineTo(-3.2, 2)
    } else {
      profile.lineTo(3.2, 4)
      profile.lineTo(-3.2, 4)
    }
    profile.lineTo(-3.2, -2)
    profile.lineTo(-1.6, -10)
    profile.lineTo(-.3, -10)
    profile.lineTo(-2, -1)
    profile.lineTo(2, -1)
    profile.closePath()
    const metal = new T.ExtrudeGeometry(profile, { depth: 20, bevelEnabled: false })
    return metal.translate(0, 0, -10).scale(.001, .001, .001).rotateY(Math.PI / 2)
  }
  const single = jaw(false), double = jaw(true), spring = paint('#8a877c')
  // Each string turns together so that the jaws stay parallel to both seals.
  for (let i = 0; i < 7; i++) {
    const x = -.34 + i * .114
    wire(rail, [
      [x, .001, -.009], [x, .007, -.006], [x, .009, 0], [x, .007, .006],
      [x, 0, .009], [x, -.012, .005], [x, -.021, 0], [x, -.0278, 0],
    ], .0022, steel)
    const pack = snackPacket(i * 5 + 1, i + 1)
    pack.position.set(x, -.036, 0)
    pack.rotation.set(0, ((i * 3) % 5 - 2) * .07, ((i * 5) % 3 - 1) * .035)
    rail.add(pack)
    const clip = new T.Mesh(single, spring)
    clip.position.y = .004
    pack.add(clip)
    if (i % 3) continue
    const link = new T.Mesh(double, spring)
    link.position.y = -.174
    const under = snackPacket(i * 5 + 1, i + 9)
    under.position.y = -.178
    pack.add(link, under)
  }
  // On the front edge of the shelves, past the string of chips so neither hides the other. Low enough that
  // the labels of the sauce bottles on the shelf above show from the aisle.
  rail.position.set(3.98, 1.86, .37)
  room.add(rail)
  said('shop-snack-packets')
}
