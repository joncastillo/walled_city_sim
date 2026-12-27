// A worn cement inner sill with what years of leaks leave on the wall round it. It faces +z (into the room), is
// centred on x = 0 with the sill's top at y = 0 and the wall's room face at z = 0. All of it is inferred. Metres.
import * as T from 'three'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { asCloth } from '../../../materials/grain'

// The section, as [z, y] from inside the reveal, over the rounded nosing and the drip groove, back to the wall.
const section: [number, number][] = [
  [-.03, .002], [.012, .002], [.04, .002], [.05, .0005], [.056, -.004], [.06, -.011], [.06, -.022], [.057, -.032],
  [.052, -.036], [.047, -.036], [.045, -.03], [.04, -.03], [.038, -.04], [.012, -.042], [-.03, -.042],
]
// How far round the section each point lies, 0 to 1. The sill's picture is painted to these.
const round = section.reduce<number[]>((at, [z, y], i) => [...at, i ? at[i - 1] + Math.hypot(z - section[i - 1][0], y - section[i - 1][1]) : 0], [])
  .map((v, _, all) => v / all[all.length - 1])
// Metres of sill that one width of the picture covers.
const tile = 1.2

let shared: ReturnType<typeof materials> | undefined
function materials() {
  const r = random(911)
  const stone = canvasMap(1024, 128, c => {
    c.fillStyle = '#827d70'; c.fillRect(0, 0, 1024, 128)
    // A band of the picture, from one point of the section to another.
    const band = (from: number, to: number, colour: string) => { c.fillStyle = colour; c.fillRect(0, round[from] * 128, 1024, (round[to] - round[from]) * 128) }
    const dots = (count: number, from: number, to: number, size: number, colours: string[]) => {
      for (let i = 0; i < count; i++) {
        c.fillStyle = colours[i % colours.length]
        c.fillRect(r() * 1024, (round[from] + r() * (round[to] - round[from])) * 128, .6 + r() * size, .6 + r() * size)
      }
    }
    for (let i = 0; i < 160; i++) {
      c.fillStyle = i % 2 ? 'rgba(62,54,38,.13)' : 'rgba(176,170,152,.11)'
      c.beginPath(); c.ellipse(r() * 1024, r() * 128, 6 + r() * 34, 3 + r() * 12, 0, 0, 7); c.fill()
    }
    // Sand and grit in the cement.
    dots(3200, 0, 14, 1.6, ['rgba(48,42,32,.45)', 'rgba(196,190,170,.35)', 'rgba(110,84,56,.35)'])
    // Black where water stands against the frame, and the underside that is never wiped.
    band(0, 1, 'rgba(30,26,16,.55)'); band(10, 14, 'rgba(40,30,18,.45)')
    // The nosing is rubbed pale and then greased by hands and aprons.
    band(3, 6, 'rgba(184,174,148,.28)')
    for (let i = 0; i < 26; i++) {
      c.fillStyle = 'rgba(72,52,28,.2)'
      c.beginPath(); c.ellipse(r() * 1024, round[5] * 128, 8 + r() * 30, 4 + r() * 10, 0, 0, 7); c.fill()
    }
    // Flour settled on the flat in soft drifts, with a few crumbs in them.
    for (let i = 0; i < 14; i++) {
      const x = r() * 1024, y = (round[1] + r() * (round[3] - round[1])) * 128, wide = 14 + r() * 60
      for (let k = 0; k < 90; k++) {
        c.fillStyle = 'rgba(226,219,198,' + (.08 + r() * .22) + ')'
        c.fillRect(x + (r() - .5) * (r() + .2) * wide * 2, y + (r() - .5) * r() * 26, .6 + r() * 1.4, .6 + r() * 1.2)
      }
    }
    // Drips over the front, and a few cracks right across.
    for (let i = 0; i < 46; i++) {
      c.fillStyle = 'rgba(70,46,22,' + (.08 + r() * .2) + ')'
      c.beginPath(); c.ellipse(r() * 1024, round[5] * 128, .8 + r() * 2.5, (.2 + r() * .8) * (round[9] - round[5]) * 128, (r() - .5) * .3, 0, 7); c.fill()
    }
    c.strokeStyle = 'rgba(36,28,18,.7)'; c.lineWidth = 1.1
    for (let i = 0; i < 4; i++) {
      let x = 90 + r() * 850
      c.beginPath(); c.moveTo(x, 0)
      for (let y = 14; y <= round[8] * 128; y += 14) c.lineTo(x += (r() - .5) * 13, y)
      c.stroke()
    }
  })
  const rag = new T.MeshStandardMaterial({ color: '#8a826c', roughness: .96 })
  asCloth(rag)
  return { stone: new T.MeshStandardMaterial({ map: stone, bumpMap: stone, bumpScale: .6, roughness: .82 }), rag }
}

// The stone itself, run out along x, hollowed a little in the middle and chipped along its nosing.
function slab(long: number, seed: number) {
  const r = random(seed * 17 + 3), steps = Math.ceil(long / .025), n = section.length
  const position: number[] = [], uv: number[] = [], index: number[] = []
  const chips = Array.from({ length: 2 + Math.round(long * 3) }, () => [(r() - .5) * long, .012 + r() * .03, .003 + r() * .006])
  chips.push([-long / 2, .035, .009], [long / 2, .025, .007])
  const shift = r()
  for (let j = 0; j <= steps; j++) {
    const x = -long / 2 + long * j / steps
    const bite = chips.reduce((most, [at, wide, deep]) => Math.max(most, deep * Math.max(0, 1 - Math.abs(x - at) / wide)), 0)
    const worn = .004 * Math.exp(-((x / (long * .28)) ** 2))
    section.forEach(([z, y], i) => {
      const nose = i >= 3 && i <= 7 ? 1 : 0
      position.push(x, y - (i >= 1 && i <= 4 ? worn * Math.min(1, i / 2) : 0) - nose * bite * (i < 6 ? .7 : 0), z - nose * bite)
      uv.push(x / tile + shift, 1 - round[i])
    })
  }
  for (let j = 0; j < steps; j++) for (let i = 0; i < n - 1; i++) {
    const a = j * n + i, b = a + 1, c = a + n, d = c + 1
    index.push(a, b, c, b, d, c)
  }
  // The two sawn ends.
  const faces = T.ShapeUtils.triangulateShape(section.map(([z, y]) => new T.Vector2(z, y)), [])
  for (const [j, out] of [[0, -1], [steps, 1]]) {
    const start = position.length / 3
    for (const [i, [z, y]] of section.entries()) {
      position.push(...position.slice((j * n + i) * 3, (j * n + i) * 3 + 3))
      uv.push(z * 3 + shift, .5 + y * 4)
    }
    for (const [a, b, c] of faces) {
      const [p, q, s] = [section[a], section[b], section[c]]
      // In the z, y plane a turn to the left faces -x.
      const left = (q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0]) > 0
      index.push(start + a, start + (left === (out < 0) ? b : c), start + (left === (out < 0) ? c : b))
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(index)
  return toCreasedNormals(shape, .9)
}

// The wall round one window: brown runs and rust under the sill, grime up the jambs, mould and cracks at the head.
// The picture is clear over the opening itself.
const margin = .09, below = .5, fine = 320
function stains(width: number, height: number, seed: number) {
  const r = random(seed * 53 + 11), wide = width + margin * 2, tall = height + margin + below
  const map = canvasMap(Math.round(wide * fine), Math.round(tall * fine), c => {
    // Draw in metres: x from the middle of the opening, y up from the sill's top.
    c.setTransform(fine, 0, 0, -fine, wide / 2 * fine, (height + margin) * fine)
    const blot = (x: number, y: number, rx: number, ry: number, rgb: string, alpha: number) => {
      c.save(); c.translate(x, y); c.scale(rx, ry)
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 1)
      g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(.55, `rgba(${rgb},${alpha * .6})`); g.addColorStop(1, `rgba(${rgb},0)`)
      c.fillStyle = g; c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    // A run that wanders down from (x, y), thinning and fading, with a darker bead where it stopped.
    const run = (x: number, y: number, long: number, thick: number, rgb: string, alpha: number) => {
      const parts = 14
      c.lineCap = 'butt'
      for (let i = 0; i < parts; i++) {
        const next = x + (r() - .5) * .006
        c.strokeStyle = `rgba(${rgb},${alpha * (1 - i / parts * .75)})`
        c.lineWidth = thick * (1 - i / parts * .6)
        c.beginPath(); c.moveTo(x, y); c.lineTo(next, y -= long / parts); c.stroke()
        x = next
      }
      blot(x, y, thick * .7, thick, rgb, alpha * .6)
    }
    const half = width / 2
    // Damp spread under the sill, then the runs over it, longest off the two ends.
    for (let i = 0; i < width * 14; i++) blot((r() - .5) * width, -.05 - r() * .05, .04 + r() * .1, .03 + r() * .07, '92,70,38', .24)
    for (let i = 0; i < width * 34; i++) run((r() - .5) * width, -.038, .03 + r() * r() * .34, .002 + r() * .007, '84,56,28', .18 + r() * .3)
    for (const end of [-1, 1]) {
      blot(end * (half + .02), -.09, .06, .11, '74,54,30', .4)
      for (let i = 0; i < 4; i++) run(end * (half + .015 + r() * .035), -.04, .12 + r() * .3, .004 + r() * .007, '70,44,22', .3 + r() * .25)
      // Rust bleeding from the iron pin that holds each end of the sill.
      blot(end * (half - .03), -.05, .014, .012, '96,40,10', .8)
      for (let i = 0; i < 2; i++) run(end * (half - .03) + (r() - .5) * .012, -.048, .09 + r() * .24, .003 + r() * .004, '138,66,20', .55)
      // Hands on the jambs, and mould in the cold top corners.
      for (let i = 0; i < 9; i++) blot(end * (half + .01 + r() * .03), .15 + r() * .5, .02 + r() * .03, .04 + r() * .08, '78,58,34', .2)
      for (let i = 0; i < 110; i++) {
        const x = end * (half + .045 - r() * r() * width * .4), y = height + .004 + r() * r() * .08
        blot(x, y, .003 + r() * .008, .003 + r() * .006, '30,36,20', .25 + r() * .45)
      }
    }
    // The joint where the frame has shrunk from the plaster.
    c.strokeStyle = 'rgba(40,30,18,.55)'; c.lineWidth = .006
    c.strokeRect(-half - .002, 0, width + .004, height + .002)
    // A crack off one top corner.
    const side = r() > .5 ? 1 : -1
    let x = side * half, y = height
    c.lineWidth = .0028; c.strokeStyle = 'rgba(36,28,18,.75)'
    c.beginPath(); c.moveTo(x, y)
    for (let i = 0; i < 7; i++) c.lineTo(x += side * (.004 + r() * .016), y += .004 + r() * .018)
    c.stroke()
    c.clearRect(-half, 0, width, height)
  })
  const face = new T.Mesh(new T.PlaneGeometry(wide, tall), new T.MeshStandardMaterial({
    map, roughness: .9, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3,
  }))
  face.position.set(0, (height + margin - below) / 2, .0015)
  return face
}

/** width and height are the opening's. rag leaves a twisted cloth along the foot of the sash to stop the rain. */
export function windowSill({ width = 1.2, height = 1.25, seed = 1, rag = false } = {}) {
  const m = shared ??= materials(), g = new T.Group()
  const stone = new T.Mesh(slab(width + .1, seed), m.stone)
  stone.castShadow = stone.receiveShadow = true
  const wall = stains(width, height, seed)
  wall.receiveShadow = true
  g.add(stone, wall)
  if (rag) {
    const r = random(seed * 29 + 5), long = Math.min(.46, width * .5), from = width / 2 - long - .03
    const path = new T.CatmullRomCurve3(Array.from({ length: 7 }, (_, i) => new T.Vector3(from + long * i / 6, .009 + r() * .004, .011 + (r() - .5) * .012)))
    const roll = new T.TubeGeometry(path, 48, .011, 10), at = roll.attributes.position
    // Wrung into a twist and squashed where it lies, thinner at both ends.
    for (let i = 0; i <= 48; i++) for (let k = 0; k <= 10; k++) {
      const n = i * 11 + k, mid = path.getPointAt(i / 48), swell = (.1 + .9 * Math.sqrt(Math.max(0, Math.sin(Math.PI * i / 48)))) * (1 + .22 * Math.sin(k / 10 * Math.PI * 4 + i * .7))
      at.setXYZ(n, mid.x + (at.getX(n) - mid.x) * swell, mid.y + (at.getY(n) - mid.y) * swell * .75, mid.z + (at.getZ(n) - mid.z) * swell)
    }
    roll.computeVertexNormals()
    const cloth = new T.Mesh(roll, m.rag)
    cloth.castShadow = cloth.receiveShadow = true
    g.add(cloth)
  }
  return g
}
