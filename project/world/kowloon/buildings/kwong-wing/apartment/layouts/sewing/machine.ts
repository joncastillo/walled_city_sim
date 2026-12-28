// 1C, looking from the stool towards -Z. Dimensions in metres, estimated
// from the shared P65 study. The rear wheel must clear the japanned arm.
import * as T from 'three'
import { flat, Parts } from '../../../../../../../components/props/parts'
import { bench, iron } from '../../../../../../../components/household/sewing-machine/finishes'
import { contactShadow } from '../../../../../../../components/vehicles/contact-shadow'
import { dressTape } from './tape'
import { reels } from './reels'

const brass = () => flat('#a88c4a', .3, .75)

// stand() gives this flat its own geometry. Parts has already joined the
// triangles by finish. Keep the spool, stand, drawer pulls and treadle belt.
function removeRearWheel(machine: T.Object3D) {
  for (const mesh of machine.children) {
    if (!(mesh instanceof T.Mesh)) continue
    const m = mesh.material
    const wood = m === flat('#8a6238', .5)
    const rivets = m === brass()
    const leather = m === flat('#6e4626', .6)
    if (!wood && !leather && m !== iron() && !rivets) continue
    const geometry: T.BufferGeometry = mesh.geometry
    const p = geometry.attributes.position
    if (geometry.index) continue
    const keep: number[] = []
    for (let i = 0; i < p.count; i += 3) {
      const x = p.getX(i), y = p.getY(i)
      let rear = y > .75 && x > 0
      if (wood) rear = x > .025
      if (leather) rear = y > 1
      if (rivets) rear = y > .89 && x > .025 && x < .11
      if (!rear) keep.push(i, i + 1, i + 2)
    }
    if (keep.length === p.count) continue
    for (const [name, a] of Object.entries(geometry.attributes)) {
      const values = new Float32Array(keep.length * a.itemSize)
      for (let i = 0; i < keep.length; i++) {
        const start = keep[i] * a.itemSize
        for (let j = 0; j < a.itemSize; j++) values[i * a.itemSize + j] = a.array[start + j]
      }
      geometry.setAttribute(name, new T.BufferAttribute(values, a.itemSize))
    }
    geometry.computeBoundingBox()
    geometry.computeBoundingSphere()
  }
}

function windingWheel(parts: Parts) {
  const x = .05, y = 1.132, z = -.145
  const wood = bench('#95603a'), steel = iron()
  // Offset the pedestal to leave the plane of the spokes free.
  parts.turned(steel, [
    [0, .7603], [.032, .7603], [.032, .766], [.029, .769], [.023, .77],
    [.017, .779], [.015, .794], [.01, y - .034], [.012, y - .03], [.012, y - .024], [0, y - .024],
  ], [x + .052, 0, z])
  const across = (finish: T.Material, profile: [number, number][], sides = 32) => {
    const shape = new T.LatheGeometry(profile.map(([r, d]) => new T.Vector2(r, d)), sides)
    parts.add(finish, shape.rotateZ(-Math.PI / 2), [x, y, z])
  }
  across(steel, [[0, .026], [.024, .026], [.024, .069], [.021, .072], [0, .072]])
  across(brass(), [[0, -.035], [.009, -.034], [.014, -.03], [.014, -.025], [.009, -.023], [.009, .0258], [0, .0258]])
  across(wood, [[.01, -.022], [.024, -.022], [.028, -.018], [.028, .018], [.024, .022], [.01, .022], [.01, -.022]])
  // Rolled iron tyre and a rebated timber rim with a narrow polished bead.
  across(wood, [[.121, -.01], [.124, -.014], [.13, -.014], [.132, -.012], [.139, -.012],
    [.139, .012], [.132, .012], [.13, .014], [.124, .014], [.121, .01], [.121, -.01]], 64)
  across(steel, [[.1392, -.012], [.142, -.012], [.144, -.01], [.144, .01], [.142, .012],
    [.1392, .012], [.1392, -.012]], 64)
  for (let i = 0; i < 4; i++) {
    const angle = Math.PI / 2 * i + .68
    const spoke = new T.LatheGeometry([
      [.006, .0282], [.009, .032], [.009, .036], [.007, .038], [.005, .052],
      [.008, .09], [.007, .105], [.006, .11], [.009, .115], [.009, .1204],
    ].map(([r, h]) => new T.Vector2(r, h)), 12)
    parts.add(wood, spoke.rotateX(angle), [x, y, z])
  }
}

export function fitMachine(machine: T.Object3D) {
  removeRearWheel(machine)
  dressTape(machine)
  const parts = new Parts()
  windingWheel(parts)
  reels(parts)
  machine.add(parts.group())
  for (const x of [-.34, .34]) for (const z of [-.215, .215]) {
    const shadow = contactShadow(.108, .143)
    shadow.position.set(x, -.001, z)
    machine.add(shadow)
  }
}
