import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod } from '../../../../engine/objects'

// The painted timber door frame at the left of the bay: jamb, stop bead, inner post and head, with an iron latch
// and lock. It stands on a wall at z = 0 and uses the bay's own coordinates. The colours are inferred: the
// photograph is black and white.

// Old brown gloss on softwood: grain showing through, chips down to bare wood, hand grease and floor splash.
// `along` is the height in pixels of a sheet 128 wide, so that the grain runs the length of the timber.
export function timber(seed: number, along: number) {
  return canvasMap(128, along, c => {
    const r = random(seed)
    c.fillStyle = '#4d4034'; c.fillRect(0, 0, 128, along)
    for (let i = 0; i < 170; i++) {
      let x = r() * 128
      c.strokeStyle = i % 3 ? 'rgba(24,17,10,' + (.12 + r() * .3) + ')' : 'rgba(150,126,94,' + (.08 + r() * .14) + ')'
      c.lineWidth = .6 + r() * 2.2
      const from = r() * along, to = from + 60 + r() * along * .5
      c.beginPath(); c.moveTo(x, from)
      for (let y = from + 24; y < to; y += 24) c.lineTo(x += (r() - .5) * 2.4, y)
      c.stroke()
    }
    // Chips, mostly along the arrises, each with a lifted pale lip over a dark floor.
    for (let i = 0; i < 90; i++) {
      const x = i % 3 ? (r() < .5 ? r() * r() * 26 : 128 - r() * r() * 26) : r() * 128
      const y = along * (i % 2 ? r() : .55 + r() * .45), size = 2 + r() * r() * 11
      const chip = (dy: number, fill: string) => {
        c.fillStyle = fill; c.beginPath()
        for (let k = 0; k < 9; k++) { const d = size * (.6 + r() * .6); c.lineTo(x + Math.cos(k * .698) * d * .7, y + dy + Math.sin(k * .698) * d * 1.7) }
        c.fill()
      }
      chip(1.5, 'rgba(18,12,8,.7)'); chip(0, ['#8a7356', '#756049', '#6a6050'][i % 3])
    }
    const foot = c.createLinearGradient(0, along * .72, 0, along)
    foot.addColorStop(0, 'rgba(116,104,82,0)'); foot.addColorStop(1, 'rgba(116,104,82,.55)')
    c.fillStyle = foot; c.fillRect(0, along * .72, 128, along * .28)
    for (let i = 0; i < 1500; i++) { c.fillStyle = i % 4 ? 'rgba(14,10,6,.3)' : 'rgba(190,176,146,.22)'; c.fillRect(r() * 128, along - r() * r() * along, 1 + r() * 2, 1 + r() * 2) }
  })
}

export function doorPost(o: T.Object3D, seed: number) {
  const add = (g: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) => {
    const part = new T.Mesh(g, m)
    part.position.set(x, y, z)
    o.add(part)
    return part
  }
  const wood = (k: number, along: number) => {
    const map = timber(seed + k, along)
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.6, roughness: .62, userData: { weathered: true } })
  }
  const block = (x: number, y: number, z: number, w: number, h: number, d: number, m: T.Material) =>
    add(new RoundedBoxGeometry(w, h, d, 2, .0035), m, x, y, z)
  block(-.46, -.175, .02, .09, 1.09, .04, wood(0, 1024))
  // The stop bead is nailed along the inner edge of the jamb, and the nail heads have rusted through the paint.
  block(-.424, -.175, .044, .018, 1.088, .01, wood(1, 1024))
  block(-.33, -.175, .012, .05, 1.09, .022, wood(2, 1024))
  const head = block(-.405, .388, .028, .034, .2, .056, wood(3, 512))
  head.rotation.z = Math.PI / 2
  const rust = new T.MeshStandardMaterial({ color: '#4a2e20', roughness: .75, metalness: .35 })
  const iron = new T.MeshStandardMaterial({ color: '#4b443c', roughness: .5, metalness: .65 })
  const brass = new T.MeshStandardMaterial({ color: '#8a7040', roughness: .42, metalness: .75 })
  const nail = new T.SphereGeometry(.0028, 8, 6)
  for (let y = -.66; y < .34; y += .19) add(nail, rust, -.424, y, .049).scale.z = .5
  // Back plate, lock case with its keyhole, and above them a staple and a hasp turned back.
  block(-.462, -.33, .043, .048, .17, .008, rust)
  for (const y of [-.402, -.258]) for (const x of [-.476, -.448]) rod(o, [x, y, .046], [x, y, .0485], .0036, iron, 8)
  block(-.461, -.35, .055, .038, .072, .018, iron)
  rod(o, [-.461, -.335, .063], [-.461, -.335, .0665], .0095, brass, 16)
  rod(o, [-.461, -.335, .0665], [-.461, -.335, .067], .0028, '#0d0a08', 10)
  rod(o, [-.461, -.335, .0668], [-.461, -.345, .0668], .0011, '#0d0a08', 6)
  add(new T.TorusGeometry(.009, .0024, 8, 16), iron, -.461, -.283, .049).rotation.y = Math.PI / 2
  block(-.461, -.234, .0425, .018, .05, .004, iron)
  // Saddles that hold the conduit beside the frame.
  for (const y of [.25, -.12, -.6]) {
    block(-.385, y, .0535, .05, .012, .004, rust)
    for (const s of [-1, 1]) rod(o, [-.385 + s * .022, y, 0], [-.385 + s * .022, y, .0545], .0026, rust, 6)
  }
}
