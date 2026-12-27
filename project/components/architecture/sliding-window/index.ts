// A painted timber window with two sliding sashes, seen from the room: an outer frame on two tracks, grimy glass,
// a meeting stile with its catch and the paint worn through where hands pull. It faces +Z (into the room), its
// origin at the middle of the opening's foot on the wall face, and lies wholly within the reveal behind z = 0.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

function paintMap(colour: string, seed: number) {
  // Half a metre of old gloss: brush drag, chips through to the undercoat and bare wood, grime.
  return canvasMap(256, 256, c => {
    const r = random(seed)
    c.fillStyle = colour
    c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 700; i++) {
      c.fillStyle = r() < .5 ? `rgba(215,220,195,${r() * .1})` : `rgba(20,24,16,${r() * .16})`
      c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 4 + r() * 30)
    }
    for (let i = 0; i < 70; i++) {
      const x = r() * 256, y = r() * 256, size = 1 + r() * r() * 5
      c.fillStyle = r() < .55 ? '#8f9076' : '#4c3a26'
      c.beginPath()
      c.ellipse(x, y, size, size * (.35 + r() * .5), r() * 3, 0, 7)
      c.fill()
    }
  })
}

function glassMap(seed: number) {
  // Dust settles to the foot; rain and kitchen grease leave runs and finger smears.
  return canvasMap(256, 384, c => {
    const r = random(seed)
    const foot = c.createLinearGradient(0, 0, 0, 384)
    foot.addColorStop(0, 'rgba(120,125,110,.45)'); foot.addColorStop(.55, 'rgba(105,110,100,.3)'); foot.addColorStop(1, 'rgba(105,88,58,.95)')
    c.fillStyle = foot
    c.fillRect(0, 0, 256, 384)
    for (let i = 0; i < 60; i++) {
      c.fillStyle = `rgba(185,180,160,${.08 + r() * .25})`
      c.fillRect(r() * 256, r() * 300, 1 + r() * 2, 20 + r() * 110)
    }
    for (let i = 0; i < 1400; i++) {
      c.fillStyle = `rgba(70,55,35,${r() * .6})`
      c.fillRect(r() * 256, 384 - r() * r() * 384, 1 + r() * 2, 1 + r() * 2)
    }
  })
}

export type SlidingWindow = { width: number, height: number, open?: number, colour?: string, seed?: number }

/** open, 0 to 1, is how far the inner sash is slid across the other. */
export function slidingWindow({ width, height, open = .35, colour = '#56705f', seed = 1 }: SlidingWindow) {
  const g = new T.Group()
  const paint = new T.MeshStandardMaterial({ map: paintMap(colour, seed), roughness: .5 })
  const brass = new T.MeshStandardMaterial({ color: '#8a6d34', roughness: .42, metalness: .75 })
  const glass = new T.MeshStandardMaterial({ map: glassMap(seed + 5), transparent: true, opacity: .36, roughness: .12, depthWrite: false })
  const add = (geometry: T.BufferGeometry, material: T.Material, x: number, y: number, z: number) => {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.receiveShadow = true
    g.add(mesh)
    return mesh
  }
  const timber = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const geometry = new T.BoxGeometry(w, h, d), uv = geometry.attributes.uv, at = geometry.attributes.position
    // Metres, along the length of each piece, so the grain and chips keep one size.
    for (let i = 0; i < uv.count; i++) {
      const along = w > h ? at.getX(i) : at.getY(i), across = w > h ? at.getY(i) : at.getX(i)
      uv.setXY(i, (across + at.getZ(i) + x) * 2, (along + y) * 2)
    }
    return add(geometry, paint, x, y, z)
  }
  const frame = .035, deep = -.042
  for (const side of [-1, 1]) timber(frame, height, .048, side * (width - frame) / 2, height / 2, deep)
  for (const y of [frame / 2, height - frame / 2]) timber(width - frame * 2, frame, .048, 0, y, deep)
  // The track beads.
  for (const z of [-.019, -.041, -.064]) timber(width - frame * 2, .009, .004, 0, frame + .0045, z)

  const clear = width - frame * 2, tall = height - frame * 2, stile = .04
  const wide = clear / 2 + stile / 2
  const sash = (centre: number, z: number) => {
    for (const side of [-1, 1]) timber(stile, tall, .018, centre + side * (wide - stile) / 2, frame + tall / 2, z)
    for (const [y, h] of [[frame + .03, .06], [frame + tall - .022, .044], [frame + tall * .56, .022]]) timber(wide - stile * 2, h, .017, centre, y, z)
    add(new T.PlaneGeometry(wide - stile * 1.6, tall - .08), glass, centre, frame + tall / 2 + .008, z)
  }
  const outer = -(clear - wide) / 2
  sash(outer, -.052)
  const inner = -outer - open * (clear - wide)
  sash(inner, -.03)
  // A pull and catch on the inner sash's meeting stile.
  const x = inner - (wide - stile) / 2
  add(new T.BoxGeometry(.012, .085, .004), brass, x, height * .47, -.019)
  add(new T.TorusGeometry(.017, .0035, 6, 14, Math.PI).rotateZ(-Math.PI / 2).rotateY(Math.PI / 2), brass, x, height * .47, -.017)
  for (const y of [-.036, .036]) add(new T.SphereGeometry(.0035, 8, 6), brass, x, height * .47 + y, -.017)
  return g
}
