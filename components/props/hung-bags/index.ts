import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random, rod, wire } from '../../../engine/objects'

// A wad of new plastic carrier bags hung by their handles on a wire hook, as a shopkeeper keeps them to hand.
// The origin is where the hook's plate meets the wall; the wall is behind (-Z) and the bags hang down to about
// -0.46 m, 0.27 m wide and 6 cm proud.

const COLS = 14, BODY = 22, HANDLE = 12, WIDE = .26, ARMPIT = .68

// One bag: a body up to the armpits, then two handle straps either side of a U-shaped neck.
function bagGeometry(long: number, layer: number, r: () => number) {
  const parts: T.BufferGeometry[] = []
  // The wad creases as one, so layers share their folds and differ only a little: none cuts through another.
  const phase = 2.1 + r() * .25, lean = (r() - .5) * .09, curl = .7 + r() * .06
  const shape = (u: number, v: number): [number, number, number] => {
    // The handles draw in to the hook; the body below falls open to nearly its flat width.
    const t = Math.max(0, (v - ARMPIT) / (1 - ARMPIT))
    const gather = v < ARMPIT ? .98 - .2 * (v / ARMPIT) ** 3 : .78 - .66 * t ** .8
    const drop = (1 - v) * long
    // Gusset folds run down from the neck and fade toward the hem.
    const fold = (Math.sin(u * 7.5 + phase) * .011 + Math.sin(u * 16 + phase * 2 + v * 5) * .0035) * (.35 + v * v)
    const crease = Math.sin(v * 23 + u * 3 + phase) * .0012
    const hem = Math.max(0, .3 - v) ** 2 * (curl - .3) * .22 * (1 + u * Math.sin(phase))
    return [u * WIDE / 2 * gather + lean * drop * .45, -drop - (v < .02 ? Math.abs(Math.sin(u * 5 + phase)) * .006 : 0),
      .016 + layer * .0044 * (1 - .75 * t) + fold * (1 - .8 * t) + crease + hem]
  }
  const sheet = (rows: number, at: (a: number, b: number) => [number, number]) => {
    const g = new T.PlaneGeometry(1, 1, COLS, rows), p = g.attributes.position, uv = g.attributes.uv
    const shade = new Float32Array(p.count * 3)
    for (let i = 0; i < p.count; i++) {
      const [u, v] = at(uv.getX(i), uv.getY(i))
      p.setXYZ(i, ...shape(u, v))
      uv.setXY(i, (u + 1) / 2, v)
      // Valleys and the crowded neck hold shadow; the dim shop alone gives the film little shape.
      const ridge = Math.sin(u * 7.5 + phase)
      const tone = Math.min(1, .74 + .26 * ridge * (.4 + v * .6) + .12 * (1 - v)) * (1 - .3 * Math.max(0, v - .8) / .2) * (layer % 2 ? .86 : 1)
      shade.set([tone, tone, tone], i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(shade, 3))
    g.computeVertexNormals()
    parts.push(g)
  }
  sheet(BODY, (a, b) => [a * 2 - 1, b * ARMPIT])
  for (const side of [-1, 1]) sheet(HANDLE, (a, b) => {
    const inner = .56 * Math.sqrt(1 - (1 - b) ** 2), outer = 1 - .08 * b
    const across = side > 0 ? a : 1 - a
    return [side * (inner + (outer - inner) * across), ARMPIT + b * (1 - ARMPIT)]
  })
  return mergeGeometries(parts)
}

let film: T.MeshStandardMaterial[] | undefined, cast: T.MeshBasicMaterial | undefined

function materials() {
  if (film) return film
  const r = random(4177)
  const creases = canvasMap(256, 384, c => {
    c.fillStyle = '#808080'; c.fillRect(0, 0, 256, 384)
    for (let i = 0; i < 170; i++) {
      c.strokeStyle = i % 2 ? 'rgba(255,255,255,.5)' : 'rgba(0,0,0,.45)'
      c.lineWidth = .6 + r() * 2
      let x = r() * 256, y = r() * 384
      c.beginPath(); c.moveTo(x, y)
      for (let k = 0; k < 3; k++) { x += (r() - .5) * 34; y += 8 + r() * 30; c.lineTo(x, y) }
      c.stroke()
    }
    // The flat fold lines from the factory press.
    c.fillStyle = '#c8c8c8'
    for (const x of [46, 208]) c.fillRect(x, 0, 2, 384)
  }, false)
  film = ['#b6241b', '#a41c17', '#c02e1f'].map(color => new T.MeshStandardMaterial({
    color, emissive: color, emissiveIntensity: .04, roughness: .27, bumpMap: creases, bumpScale: 3, side: T.DoubleSide, vertexColors: true,
  }))
  return film
}

export function hungBags({ count = 9, seed = 37, long = .42 } = {}) {
  const g = new T.Group(), r = random(seed), skins = materials()
  const stock: T.BufferGeometry[][] = skins.map(() => [])
  for (let i = 0; i < count; i++) {
    const bag = bagGeometry(long * (.93 + r() * .1), i, r)
    // Fanned a little about the hook, and the handles caught at slightly different heights.
    bag.rotateZ((r() - .5) * .2)
    bag.translate((r() - .5) * .006, -.006 - r() * .022, 0)
    stock[i % skins.length].push(bag)
  }
  stock.forEach((list, i) => { if (list.length) g.add(new T.Mesh(mergeGeometries(list), skins[i])) })
  // The soft shadow the wad casts on the wall, a little below it.
  cast ??= new T.MeshBasicMaterial({
    transparent: true, depthWrite: false, map: canvasMap(128, 192, c => {
      c.filter = 'blur(11px)'
      c.fillStyle = 'rgba(0,0,0,.55)'
      c.beginPath(); c.moveTo(56, 26); c.lineTo(72, 26); c.lineTo(108, 80); c.lineTo(104, 166); c.lineTo(26, 164); c.lineTo(22, 80); c.fill()
    }),
  })
  const shadow = new T.Mesh(new T.PlaneGeometry(.34, long + .11), cast)
  shadow.position.set(.014, -long / 2 - .03, .002)
  g.add(shadow)
  // A rusty plate nailed to the wall, the wire hook through the handles and its turned-up end.
  rod(g, [0, 0, 0], [0, 0, .006], .016, '#4a3a2a', 10)
  rod(g, [0, 0, .006], [0, 0, .01], .006, '#6a5a44', 8)
  wire(g, [[0, 0, .006], [0, -.004, .045], [0, -.022, .068], [0, -.012, .082], [0, .006, .08]], .0028, '#8a8478')
  return g
}
