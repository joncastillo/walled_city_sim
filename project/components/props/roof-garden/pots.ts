import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { oldConcrete } from '../rest-studies/finish'

// Planters of a roof garden: fired clay with lime tide marks, glazed pots, shallow bowls, a broken pot and a
// basin used as a lid. Each stands on y = 0.

const made = new Map<string, T.MeshStandardMaterial>()
export function fired(body: string, moss = 1, mark = '') {
  const key = body + moss + mark
  let material = made.get(key)
  if (!material) {
    const r = random(key.length * 37)
    const map = canvasMap(256, 128, c => {
      c.fillStyle = body
      c.fillRect(0, 0, 256, 128)
      for (let i = 0; i < 700; i++) { c.fillStyle = r() < .5 ? 'rgba(50,26,12,.2)' : 'rgba(255,214,176,.13)'; c.fillRect(r() * 256, r() * 128, 1 + r() * 4, 1 + r() * 3) }
      // Lime creeping up from the foot and down from the rim.
      for (let i = 0; i < 240; i++) {
        const low = r() < .7, y = low ? 128 - r() * r() * 70 : r() * r() * 34
        c.fillStyle = `rgba(228,218,194,${.06 + r() * .2})`
        c.fillRect(r() * 256, y, 3 + r() * 16, 1 + r() * 3)
      }
      for (let i = 0; i < 120 * moss; i++) { c.fillStyle = `rgba(62,80,34,${.2 + r() * .35})`; c.beginPath(); c.arc(r() * 256, 128 - r() * r() * 52, 1 + r() * 4, 0, 7); c.fill() }
      if (mark) {
        // A brushed diamond of paint, half worn off.
        for (const x of [64, 192]) {
          c.save(); c.translate(x, 62); c.rotate(Math.PI / 4)
          c.fillStyle = mark; c.fillRect(-20, -20, 40, 40)
          c.restore()
          for (let i = 0; i < 90; i++) { c.fillStyle = body; c.fillRect(x - 30 + r() * 60, 32 + r() * 60, 1 + r() * 5, 1 + r() * 2) }
        }
      }
    })
    material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .5, roughness: .82, side: T.DoubleSide })
    made.set(key, material)
  }
  return material
}

const soil = () => oldConcrete('#46362a', 41)
const lathe = (profile: number[][], start = 0, turn = Math.PI * 2) =>
  new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 36, start, turn)

function earth(g: T.Group, radius: number, y: number, seed: number) {
  const top = new T.Mesh(new T.CircleGeometry(radius, 28).rotateX(-Math.PI / 2), soil())
  top.position.y = y
  g.add(top)
  const r = random(seed), clod = new T.IcosahedronGeometry(1, 0)
  for (let i = 0; i < 26; i++) {
    const a = r() * 6.3, d = Math.sqrt(r()) * radius * .86
    const bit = new T.Mesh(clod, i % 5 ? soil() : oldConcrete('#a39a86', 45))
    bit.scale.setScalar(.004 + r() * .009)
    bit.position.set(Math.cos(a) * d, y + .002, Math.sin(a) * d)
    bit.rotation.set(r() * 3, r() * 3, 0)
    g.add(bit)
  }
}

// A turned flowerpot with a rolled rim on a saucer. 'band' paints the rim another glaze.
export function flowerPot(radius: number, high: number, material: T.Material, seed: number, band?: T.Material) {
  const g = new T.Group()
  g.add(new T.Mesh(lathe([[0, .001], [radius * .86, .001], [radius * .92, .018], [radius * .84, .02], [radius * .8, .012], [0, .012]]), material))
  g.add(new T.Mesh(lathe([[0, .012], [radius * .66, .012], [radius * .7, .02], [radius * .95, high * .82], [radius * .95, high * .83]]), material))
  g.add(new T.Mesh(lathe([[radius * .95, high * .83], [radius * 1.07, high * .85], [radius * 1.09, high * .97], [radius * 1.04, high],
    [radius * .93, high], [radius * .9, high * .96], [radius * .87, high * .84]]), band ?? material))
  earth(g, radius * .9, high * .88, seed)
  return { pot: g, soil: high * .88 }
}

// A shallow clay bowl planted up.
export function bowlPot(radius: number, material: T.Material, seed: number) {
  const g = new T.Group(), high = radius * .55
  g.add(new T.Mesh(lathe([[0, .001], [radius * .5, .001], [radius * .86, high * .45], [radius, high * .92], [radius * .97, high], [radius * .9, high * .97], [radius * .86, high * .8]]), material))
  earth(g, radius * .87, high * .82, seed)
  return { pot: g, soil: high * .82 }
}

// A pot split down one side: the standing shell, its soil slumped out and the pieces beside it.
export function brokenPot(radius: number, high: number, material: T.Material, seed: number) {
  const g = new T.Group(), r = random(seed)
  g.add(new T.Mesh(lathe([[0, .001], [radius * .66, .001], [radius * .72, .012], [radius * .97, high * .84], [radius * 1.09, high * .87], [radius * 1.07, high], [radius * .92, high], [radius * .87, high * .8], [radius * .62, .025], [0, .025]], 1.9, 4.6), material))
  const heap = new T.Mesh(new T.SphereGeometry(radius * .82, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), soil())
  heap.scale.y = .5
  heap.position.y = .02
  g.add(heap)
  for (let i = 0; i < 4; i++) {
    const shard = new T.Mesh(new T.CylinderGeometry(radius, radius, high * (.25 + r() * .25), 5, 1, true, 0, .5 + r() * .4).translate(0, 0, -radius), material)
    shard.rotation.set(Math.PI / 2 + (r() - .5) * .25, r() * 6, 0, 'YXZ')
    shard.position.set(radius * (.55 + r() * .4), .016 + i * .004, (r() - .5) * radius * 1.6)
    g.add(shard)
  }
  return g
}

// A round earthenware lid lying upside down: a low dish with a thick rim and a knob in it.
export function clayLid(radius: number, material: T.Material) {
  const g = new T.Group()
  g.add(new T.Mesh(lathe([[0, .012], [radius * .84, .001], [radius, .03], [radius * .98, .048], [radius * .9, .05], [radius * .86, .032], [radius * .5, .024], [radius * .2, .024], [radius * .16, .046], [0, .05]]), material))
  return g
}
