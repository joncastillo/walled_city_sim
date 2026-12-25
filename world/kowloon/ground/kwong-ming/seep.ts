import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { shadeLift } from '../../../../components/architecture/self-light'
import { coupling } from '../../../../components/plumbing/pipe-fittings'
import { random, rod } from '../../../../engine/objects'
import { lightGraphics } from '../../../../engine/quality'
import { tag } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { aged } from '../../../../materials/oxidation'

// Water from a broken waste stub: damp stain, rust, runs, lime salts and green growth at the foot. Invented.
// Metres. The stain fills WIDE by TOP on the wall; the stub stays under the 2.36 ceiling of the covered way.
const WIDE = .54, TOP = 2.31, STUB = 2.24, W = 384, H = 1536
// The wall's damp course stands proud here: below this height the stain and growth ride over it.
const PLINTH = .235, PROUD = .0165, FLAT = .004
// Where salt has bloomed: height, side of the stain and length of each patch.
const BLOOMS = [[1.66, -1, .2], [1.45, 1, .12], [1.1, 1, .34], [.86, -1, .26], [.56, 1, .2], [.36, -1, .16]] as const
const out = (y: number) => T.MathUtils.lerp(PROUD, FLAT, T.MathUtils.smoothstep(y, PLINTH, PLINTH + .02))

// How far the damp has crept to each side at a height. It leans, and bulges where the render is porous.
function reach(y: number, side: number) {
  const down = T.MathUtils.clamp((STUB - y) / STUB, 0, 1), phase = side * 2.3, near = Math.min(1, down * 4)
  const wander = .026 * Math.sin(y * 7.3 + phase) + .016 * Math.sin(y * 17 + phase * 3) + .007 * Math.sin(y * 47 + phase)
  const bulge = side > 0 ? .085 * Math.exp(-(((y - .98) / .2) ** 2)) : .06 * Math.exp(-(((y - .4) / .24) ** 2))
  const half = .04 + .1 * Math.pow(down, .8) + wander * near + bulge
  const lean = .028 * Math.sin(y * 2.6 + .5) * near
  return T.MathUtils.clamp(half + side * lean, .016, .262)
}

// Colour and gloss are painted together, so water shines only where it lies and salt stays dead matt.
function paint() {
  let map!: T.CanvasTexture
  // The colour pass runs inside the gloss pass, so both are still full size while they are painted.
  const roughness = canvasMap(W, H, gloss => {
    gloss.fillStyle = '#e6e6e6'
    gloss.fillRect(0, 0, W, H)
    map = canvasMap(W, H, c => {
      const r = random(733)
      const px = (x: number) => W / 2 + x / WIDE * W, py = (y: number) => (1 - y / TOP) * H
      const dot = (into: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string) => {
        into.fillStyle = fill
        into.beginPath()
        into.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2)
        into.fill()
      }
      // Successive wettings, each inside the last, each leaving its own brown tide line.
      for (const [scale, start, fill, shine] of [[1.12, STUB - .02, 'rgba(58,48,30,.2)', '#b4b4b4'], [.9, STUB, 'rgba(26,28,20,.3)', '#808080'],
        [.56, STUB + .02, 'rgba(12,16,13,.34)', '#4c4c4c']] as const) {
        const edge: [number, number][] = []
        for (const side of [-1, 1]) for (let i = 0; i <= 90; i++) {
          const y = side < 0 ? start * (1 - i / 90) : start * i / 90
          edge.push([px(side * (reach(y, side) * scale + (r() - .5) * .007)), py(y)])
        }
        for (const into of [c, gloss]) {
          into.beginPath()
          for (const [x, y] of edge) into.lineTo(x, y)
          into.closePath()
          into.fillStyle = into === c ? fill : shine
          into.fill()
        }
        c.strokeStyle = 'rgba(82,60,30,.34)'
        c.lineWidth = 2.5
        c.stroke()
      }
      // Blotchy soaking and black mould specks inside the stain.
      for (let i = 0; i < 2600; i++) {
        const y = r() * STUB, x = (r() - .5) * 1.9 * reach(y, r() < .5 ? -1 : 1), size = .6 + r() ** 4 * 7
        dot(c, px(x), py(y), size, size * (.7 + r()), r() < .8 ? 'rgba(10,14,10,' + (.12 + r() * .3) + ')' : 'rgba(128,116,88,.2)')
      }
      // The limewash blisters and drops off where it stays wet: grey render, shaded under the upper lip.
      for (const [x, y, size] of [[-.06, 1.52, 26], [.075, 1.04, 19], [-.09, .66, 33], [.03, .48, 15]]) {
        let drift = 1
        const loop = Array.from({ length: 30 }, (_, i) => {
          const a = i / 30 * Math.PI * 2
          drift = T.MathUtils.clamp(drift + (r() - .5) * .3, .65, 1.25)
          const far = size * drift * (.92 + r() * .16)
          return [px(x) + Math.cos(a) * far, py(y) + Math.sin(a) * far * 1.3]
        })
        const flake = (dy: number, fill: string) => {
          c.fillStyle = fill
          c.beginPath()
          for (const [u, v] of loop) c.lineTo(u, v + dy)
          c.fill()
        }
        flake(3, 'rgba(178,170,142,.55)')
        flake(-4, 'rgba(12,10,7,.75)')
        flake(0, '#57544a')
        for (let i = 0; i < size * 5; i++) dot(c, px(x) + (r() - .5) * size * 1.2, py(y) + (r() - .5) * size * 1.5, 1 + r() * 2, 1 + r() * 2, r() < .5 ? '#77725f' : '#36342c')
      }
      // One thread of water or rust, wandering down and thinning, with the bead it stopped at.
      const run = (x: number, from: number, to: number, wide: number, tone: string, a: number, shine?: string) => {
        const left: [number, number][] = [], right: [number, number][] = [], top = py(from), end = py(to)
        let at = px(x), drift = 0
        for (let v = top; v < end; v += 7) {
          drift = drift * .75 + (r() - .5) * 2.4
          at += drift
          const thin = wide * (1 - .7 * (v - top) / (end - top)) * (.8 + r() * .4) / 2
          left.push([at - thin, v]); right.unshift([at + thin, v])
        }
        for (const [into, fill] of [[c, 'rgba(' + tone + ',' + a + ')'], [gloss, shine]] as const) {
          if (!fill) continue
          into.fillStyle = fill
          into.beginPath()
          for (const [u, v] of [...left, ...right]) into.lineTo(u, v)
          into.fill()
        }
        dot(c, at, end, wide * .34, wide * .6, 'rgba(' + tone + ',' + a + ')')
      }
      for (let i = 0; i < 13; i++) run((r() - .5) * .12, STUB - r() * .15, .1 + r() * 1.5, 2 + r() * r() * 9, '7,11,10', .36, '#1c1c1c')
      // Rust off the iron, heaviest just under the collar.
      for (let i = 0; i < 16; i++) {
        const from = STUB - .01 - r() * .05
        run((r() - .5) * .085, from, from - .15 - r() * r() * 1.1, 2 + r() * 8, r() < .5 ? '116,58,18' : '82,40,14', .22 + r() * .26)
      }
      for (let i = 0; i < 160; i++) dot(c, px((r() - .5) * .11 * r()), py(STUB + .03 - r() * r() * .22), 2 + r() * 7, 2 + r() * 9, 'rgba(108,50,16,.2)')
      // Lime carried out of the mortar dries in thin pale streaks.
      for (let i = 0; i < 5; i++) run((r() - .5) * .07, STUB - .03 - r() * .1, 1.25 + r() * .6, 3 + r() * 6, '172,160,128', .24)
      // Salt blooms where the edge dries out: fine crystals in broken patches, never a whole line.
      for (const [y, side, long] of BLOOMS) {
        const x = side * reach(y, side)
        for (let k = 0; k < long * 2600; k++) {
          const off = (r() - .5) * r(), along = (r() - .5) * long * (1 - Math.abs(off))
          const u = px(x + side * (reach(y + along, side) - reach(y, side)) + off * .085), v = py(y + along)
          const size = .5 + r() ** 4 * 3.6
          dot(c, u, v, size, size, 'rgba(' + (r() < .3 ? '204,198,180' : '150,142,118') + ',' + (.18 + r() * .5) + ')')
          dot(gloss, u, v, size + 1, size + 1, '#ffffff')
        }
      }
      // Black mould and green slime climbing from the splash zone: colonies of specks, densest at the floor.
      for (let i = 0; i < 230; i++) {
        const y = r() ** 2.2 * .52, x = (r() - .5) * 2 * reach(y, r() < .5 ? -1 : 1), spread = 4 + r() * 15
        const tone = ['38,58,26,', '60,78,32,', '14,22,13,'][i % 3]
        for (let k = 0; k < 34; k++) {
          const u = px(x) + (r() - .5) * r() * spread * 3, v = py(y) + (r() - .5) * r() * spread * 2.4, size = .5 + r() ** 3 * 3.2
          dot(c, u, v, size, size * (.6 + r() * .7), 'rgba(' + tone + (.2 + r() * .45) + ')')
          if (i % 3 === 2) dot(gloss, u, v, size, size, '#6a6a6a')
        }
      }
    })
  })
  roughness.colorSpace = T.NoColorSpace
  map.wrapS = map.wrapT = roughness.wrapS = roughness.wrapT = T.ClampToEdgeWrapping
  return { map, roughness }
}

// Small lumps lying on the wall, joined into one mesh. at() gives each one's offset along the wall and height.
function crust(side: number, z: number, count: number, seed: number, flat: number, at: (r: () => number) => [number, number, number]) {
  const r = random(seed), parts: T.BufferGeometry[] = []
  for (let i = 0; i < count; i++) {
    const [along, y, size] = at(r), lump = new T.IcosahedronGeometry(size, 0)
    lump.scale(flat, .7 + r() * .7, .7 + r() * .7).rotateX(r() * 6.3).translate(side * (1.5 - out(y) - size * flat * .5), y, z + along)
    parts.push(lump)
  }
  const merged = mergeGeometries(parts)
  for (const part of parts) part.dispose()
  return merged
}

// A lime icicle: knobbly, tapering to a wet point.
function drip(long: number, wide: number, r: () => number) {
  const profile = Array.from({ length: 7 }, (_, i) => {
    const t = i / 6
    return new T.Vector2(i === 6 ? 0 : wide * (1 - .82 * t) * (.8 + r() * .4), -long * t)
  }).reverse()
  return new T.LatheGeometry(profile, 8)
}

// side: 1 for the east wall, -1 for the west. Returns where water leaves the broken pipe.
export function seep(scene: T.Scene, side: number, z: number) {
  const add = <O extends T.Object3D>(o: O) => { scene.add(tag(o, 'lane-seep')); return o }
  const { map, roughness } = paint()
  const skin = new T.PlaneGeometry(WIDE, TOP, 1, 110), at = skin.attributes.position
  for (let i = 0; i < at.count; i++) at.setZ(i, out(at.getY(i) + TOP / 2))
  skin.computeVertexNormals()
  // The salt blooms and rust hold a little light of their own, or the whole run is lost in the shade.
  const wet = new T.Mesh(skin, new T.MeshStandardMaterial({ map, roughnessMap: roughness, transparent: true, depthWrite: false,
    roughness: 1, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .2 }))
  wet.position.set(side * 1.5, TOP / 2, z)
  wet.rotation.y = -side * Math.PI / 2
  add(wet)

  // The stub: a cast-iron branch sagging out of the wall, its socket cracked away to a jagged mouth.
  const iron = aged('#5d4636'), radius = .033, long = .115
  const pipe = new T.Group()
  pipe.position.set(side * 1.5, STUB, z)
  // Local y runs out of the wall and a little down.
  pipe.rotation.z = side * (Math.PI / 2 + .2)
  add(pipe)
  rod(pipe, [0, 0, 0], [0, .014, 0], radius * 1.7, iron, 18)
  coupling(pipe, [0, .03, 0], 'y', radius, iron)
  const r = random(734)
  const shell = new T.CylinderGeometry(radius, radius, long, 24, 1, true), rim = shell.attributes.position
  const teeth = Array.from({ length: 24 }, () => r() * r() * .034)
  for (let i = 0; i < rim.count; i++) if (rim.getY(i) > 0) rim.setY(i, long / 2 - teeth[i % 25 % 24])
  shell.computeVertexNormals()
  const bored = iron.clone() as T.MeshStandardMaterial
  bored.side = T.DoubleSide
  const tube = new T.Mesh(shell, bored)
  tube.position.y = long / 2
  pipe.add(tube)
  // Black bore, set back inside the broken end.
  rod(pipe, [0, .076, 0], [0, .078, 0], radius * .9, new T.MeshStandardMaterial({ color: '#0b0907', roughness: .35 }), 18)
  shadeLift(pipe, .12)

  pipe.updateMatrixWorld(true)
  const lime = new T.MeshStandardMaterial({ color: '#8d8267', roughness: .4 })
  // Stubby lime icicles hang unevenly from the underside of the broken lip.
  for (const [along, length, wide] of [[.107, .048, .008], [.1, .019, .006], [.088, .012, .007], [.07, .027, .005], [.03, .014, .007]]) {
    const under = pipe.localToWorld(new T.Vector3(0, along, 0))
    const nub = new T.Mesh(drip(length, wide, r), lime)
    nub.position.set(under.x, under.y - radius * (along < .08 ? 1.18 : .94), z + (r() - .5) * .034)
    shadeLift(add(nub), .1)
  }

  const fewer = lightGraphics ? .4 : 1
  // Salt standing proud along the drying edges, in the same patches as the paint.
  const salt = new T.Mesh(crust(side, z, Math.round(420 * fewer), 735, .38, r => {
    const [y, edge, length] = BLOOMS[Math.floor(r() * BLOOMS.length)], along = (r() - .5) * length
    const x = edge * reach(y + along, edge) + (r() - .5) * r() * .06
    return [side * x, y + along, .0012 + r() ** 3 * .0045]
  }), new T.MeshStandardMaterial({ color: '#968f79', roughness: 1, flatShading: true }))
  shadeLift(add(salt), .14)
  // Cushions of moss on the damp course and in the joint with the paving.
  const moss = new T.Mesh(crust(side, z, Math.round(520 * fewer), 736, .5, r => {
    const y = .004 + r() ** 3 * .2
    return [(r() - .5) * .34 * (1 - y * 2) + .025 * Math.sin(y * 90), y, .003 + r() ** 3 * .011 * (1 - y * 3)]
  }), new T.MeshStandardMaterial({ color: '#3d5724', roughness: .72, flatShading: true }))
  shadeLift(add(moss), .14)

  const mouth = pipe.localToWorld(new T.Vector3(0, long - .012, 0))
  mouth.y -= radius
  return mouth
}
