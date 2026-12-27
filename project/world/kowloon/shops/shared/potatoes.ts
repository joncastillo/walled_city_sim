import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, rod } from '../../../../../engine/objects'
import { tier } from '../../../../../engine/quality'
import { priceCard } from '../../../../components/retail/price-card'
import { canvasMap } from '../../../../materials/canvas-map'

// Metres of skin covered by one repeat of the freckle picture.
const TILE = .07

let finish: { skin: T.Material, eye: T.Material, soil: T.Material } | undefined

// Freckles, corky netting and dry earth in near-white, so each tuber's own vertex colours give the skin its tone.
function skinMap() {
  const r = random(1913)
  return canvasMap(256, 256, c => {
    c.fillStyle = '#e2dacb'
    c.fillRect(0, 0, 256, 256)
    // Every mark is repeated across the edges, so the picture tiles without a join.
    const wrapped = (x: number, y: number, draw: (x: number, y: number) => void) => {
      for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) draw(x + dx, y + dy)
    }
    const blot = (count: number, colours: string[], low: number, span: number) => {
      for (let i = 0; i < count; i++) {
        const size = low + r() * span
        wrapped(r() * 256, r() * 256, (x, y) => {
          const g = c.createRadialGradient(x, y, 0, x, y, size)
          g.addColorStop(0, colours[i % colours.length]); g.addColorStop(1, colours[i % colours.length].slice(0, 7) + '00')
          c.fillStyle = g; c.fillRect(x - size, y - size, size * 2, size * 2)
        })
      }
    }
    // Fine broken cracks in the skin.
    c.lineWidth = .8
    for (let i = 0; i < 420; i++) {
      const a = r() * 6.3, l = 2 + r() * 6, bend = (r() - .5) * 4
      c.strokeStyle = i % 3 ? '#8c735060' : '#fffaea90'
      wrapped(r() * 256, r() * 256, (x, y) => {
        c.beginPath(); c.moveTo(x, y)
        c.quadraticCurveTo(x + Math.cos(a) * l / 2 + bend, y + Math.sin(a) * l / 2 - bend, x + Math.cos(a) * l, y + Math.sin(a) * l)
        c.stroke()
      })
    }
    // Lenticels: small brown dots, a few of them raised and scabbed.
    for (let i = 0; i < 700; i++) {
      const size = i % 40 ? .5 + r() * 1.1 : 2 + r() * 2
      wrapped(r() * 256, r() * 256, (x, y) => {
        c.fillStyle = '#fff4dc80'; c.beginPath(); c.arc(x, y - .7, size, 0, 7); c.fill()
        c.fillStyle = '#69492890'; c.beginPath(); c.arc(x, y, size, 0, 7); c.fill()
      })
    }
    // Small smears of earth only: broad patches would break where the projection changes side.
    blot(110, ['#5c412880', '#6e553860', '#fff6e060'], 1.5, 5)
  })
}

// One eye: a short dark pit under a curved brow, with the pale lip of skin above it.
function eyeMap() {
  return canvasMap(64, 64, c => {
    const arc = (colour: string, width: number, y: number, radius: number) => {
      c.strokeStyle = colour; c.lineWidth = width; c.lineCap = 'round'
      c.beginPath(); c.arc(32, y, radius, Math.PI * 1.2, Math.PI * 1.8); c.stroke()
    }
    const halo = c.createRadialGradient(32, 34, 2, 32, 34, 20)
    halo.addColorStop(0, '#4a2e16c8'); halo.addColorStop(1, '#53361c00')
    c.fillStyle = halo; c.fillRect(0, 0, 64, 64)
    arc('#d2b07a70', 2, 48, 23)
    arc('#4a2e16e8', 4, 50, 22)
    c.fillStyle = '#2e1c0ce8'; c.beginPath(); c.ellipse(32, 35, 9, 3.5, 0, 0, 7); c.fill()
    for (const [x, y] of [[28, 34], [35, 35], [32, 32]]) { c.fillStyle = '#94764ac0'; c.beginPath(); c.arc(x, y, 1.7, 0, 7); c.fill() }
  })
}

function finishes() {
  if (finish) return finish
  const map = skinMap()
  return finish = {
    skin: new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .7, vertexColors: true, roughness: .8, envMapIntensity: .25,
      emissive: '#8a6a40', emissiveMap: map, emissiveIntensity: .05 }),
    eye: new T.MeshStandardMaterial({ map: eyeMap(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, roughness: .85 }),
    soil: new T.MeshStandardMaterial({ color: '#584028', roughness: 1, flatShading: true }),
  }
}

const smooth = (low: number, high: number, v: number) => T.MathUtils.smoothstep(v, low, high)
const direction = (r: () => number) => new T.Vector3(r() - .5, r() - .5, r() - .5).normalize()

// One tuber lying along x: egg or kidney shaped, lumpy, with a flattened side, eyes and a stem scar.
// It comes back already turned by `turn`, centred on the origin, with its eyes as a second shape.
function tuber(r: () => number, turn: T.Quaternion, depth: number) {
  const long = .031 + r() * .013, high = .021 + r() * .006, wide = .024 + r() * .007
  const taper = (r() - .5) * .3, bend = (r() - .3) * .24, flat = direction(r)
  const a = r() * 6, b = r() * 6, c = r() * 6
  // Eyes crowd towards the rose end.
  const eyes = Array.from({ length: 6 + Math.floor(r() * 4) }, (_, i) => {
    const e = direction(r)
    if (i < 4) e.x = Math.abs(e.x) + .7
    return e.normalize()
  })
  const stem = new T.Vector3(-1, 0, 0)
  const surface = (d: T.Vector3) => {
    let k = 1 + .085 * Math.sin(d.x * 3.1 + a) * Math.sin(d.z * 3.7 + b) + .055 * Math.sin(d.y * 4.3 + d.x * 2.2 + c) +
      .022 * Math.sin(d.x * 8 + b) * Math.sin(d.y * 7 + c) * Math.sin(d.z * 9 + a)
    k -= .1 * smooth(.7, 1, d.dot(flat)) + .07 * smooth(.95, 1, d.dot(stem))
    for (const e of eyes) k -= .055 * smooth(.965, 1, d.dot(e))
    const girth = k * (1 + taper * d.x)
    return new T.Vector3(d.x * long * k, d.y * high * girth, d.z * wide * girth + bend * wide * (d.x * d.x - .4))
  }

  const ball = new T.IcosahedronGeometry(1, depth)
  ball.deleteAttribute('uv'); ball.deleteAttribute('normal')
  const welded = mergeVertices(ball), at = welded.attributes.position
  const colours = new Float32Array(at.count * 3), d = new T.Vector3()
  // Tan, russet and pale yellow skins, lifted to make up for the grey of the freckle picture.
  const skin = new T.Color(['#b9925a', '#a27a4a', '#c6a56a', '#ad8556'][Math.floor(r() * 4)]).multiplyScalar(1.3)
  const earth = new T.Color('#5e4228'), green = new T.Color('#8c8a46'), flesh = new T.Color('#e8d69c')
  const dirt = direction(r), scuff = direction(r), sunned = r() < .15 ? direction(r) : undefined, cut = r() < .2
  for (let i = 0; i < at.count; i++) {
    d.fromBufferAttribute(at, i).normalize()
    const tone = skin.clone()
    tone.multiplyScalar(1 + .12 * Math.sin(d.x * 5 + c) * Math.sin(d.y * 4 + a) + .07 * Math.sin(d.z * 11 + b))
    if (sunned) tone.lerp(green, .7 * smooth(.3, .95, d.dot(sunned)))
    tone.lerp(earth, .75 * smooth(.45, .9, d.dot(dirt) + .2 * Math.sin(d.x * 13 + a) * Math.sin(d.z * 12 + c)))
    // A nick from the digging fork shows the flesh.
    if (cut) tone.lerp(flesh, smooth(.955, .98, d.dot(scuff)))
    for (const e of eyes) tone.multiplyScalar(1 - .3 * smooth(.97, 1, d.dot(e)))
    tone.multiplyScalar(1 - .5 * smooth(.96, 1, d.dot(stem)))
    tone.toArray(colours, i * 3)
    at.setXYZ(i, ...surface(d).toArray())
  }
  welded.setAttribute('color', new T.BufferAttribute(colours, 3))
  welded.computeVertexNormals()

  // Project the freckles from whichever side each facet faces, so nothing pinches or stretches.
  const body = welded.toNonIndexed(), p = body.attributes.position
  const uv = new Float32Array(p.count * 2), corner = [0, 1, 2].map(() => new T.Vector3()), face = new T.Triangle(), n = new T.Vector3()
  const du = r(), dv = r()
  for (let i = 0; i < p.count; i += 3) {
    corner.forEach((v, j) => v.fromBufferAttribute(p, i + j))
    face.set(corner[0], corner[1], corner[2]).getNormal(n)
    const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z)
    corner.forEach((v, j) => {
      const [s, t] = x > y && x > z ? [v.z, v.y] : y > z ? [v.x, v.z] : [v.x, v.y]
      uv[(i + j) * 2] = s / TILE + du
      uv[(i + j) * 2 + 1] = t / TILE + dv
    })
  }
  body.setAttribute('uv', new T.BufferAttribute(uv, 2))
  body.applyQuaternion(turn)

  // Each eye is a small patch that follows the skin just above it.
  const marks = eyes.map(e => {
    const side = new T.Vector3(0, 1, 0).cross(e).normalize(), up = e.clone().cross(side)
    const patch = new T.PlaneGeometry(1, 1, 4, 4), q = patch.attributes.position, size = .34 + r() * .14
    for (let i = 0; i < q.count; i++) {
      d.copy(e).addScaledVector(side, q.getX(i) * size).addScaledVector(up, q.getY(i) * size).normalize()
      const on = surface(d)
      q.setXYZ(i, ...on.addScaledVector(d, depth > 5 ? .0005 : .0009).toArray())
    }
    patch.computeVertexNormals()
    patch.applyQuaternion(turn)
    return patch
  })

  // Skin that faces down, or sits low in the pile, gets less of the light.
  const normal = body.attributes.normal, colour = body.attributes.color
  for (let i = 0; i < colour.count; i++) {
    const shade = .55 + .45 * smooth(-.9, .5, normal.getY(i))
    colour.setXYZ(i, colour.getX(i) * shade, colour.getY(i) * shade, colour.getZ(i) * shade)
  }
  body.computeBoundingBox()
  return { body, marks, box: body.boundingBox! }
}

// A heap of potatoes in one tray, with the earth shaken off them. `at` is the tray floor; the tray is .375 by .3 m.
export function potatoHeap(g: T.Group, x: number, y: number, z: number) {
  const r = random(8087), { skin, eye, soil } = finishes()
  const depth = tier === 'low' ? 4 : 7
  // `up` is the height of the middle of each layer; the lowest layer rests on the boards.
  const lay = (px: number, up: number, pz: number) => {
    const turn = new T.Quaternion().setFromEuler(new T.Euler((r() - .5) * 2, r() * 6.3, (r() - .5) * .45, 'YZX'))
    const { body, marks, box } = tuber(r, turn, depth)
    // The ginger sieve rides .09 above the floor at the other end, so nothing under it stands higher.
    const under = px > -.06 ? .089 - box.max.y : 1
    const py = up ? Math.min(up, under) : -box.min.y - .001
    for (const [shape, material] of [[body, skin], ...marks.map(mark => [mark, eye] as const)] as const) {
      const piece = new T.Mesh(shape, material)
      piece.position.set(x + px, y + py, z + pz)
      g.add(piece)
    }
  }
  // Three layers, the crown at the end away from the ginger sieve.
  for (const [across, deep, up, over] of [[5, 4, 0, 0], [4, 3, .056, -.012], [2, 2, .085, -.098]])
    for (let i = 0; i < across; i++) for (let j = 0; j < deep; j++)
      lay(over + (i - (across - 1) / 2) * .065 + (r() - .5) * .012, up && up + (r() - .5) * .008,
        (j - (deep - 1) / 2) * .064 + (r() - .5) * .014)
  // Clods and grit on the boards, thickest along the walls where it gathers.
  const clod = new T.DodecahedronGeometry(1)
  for (let i = 0; i < 160; i++) {
    let px = (r() - .5) * .34, pz = (r() - .5) * .27
    if (i % 3 === 0) pz = Math.sign(pz) * (.13 + r() * .006)
    const size = i % 23 ? .001 + r() * .0028 : .005 + r() * .003
    const crumb = new T.Mesh(clod, soil)
    crumb.position.set(x + px, y + size * .4 - .001, z + pz)
    crumb.scale.set(size, size * .6, size * (.7 + r() * .5))
    crumb.rotation.y = r() * 6.3
    g.add(crumb)
  }
  // The card's stick stands against the front boards, tied to the top one with two turns of wire.
  const card = priceCard('\u85af\u4ed4', '$1.5 \u65a4', .085, .062)
  card.position.set(x - .1, y + .068, z - .167)
  card.rotation.y = Math.PI
  g.add(card)
  for (const up of [.082, .104]) rod(g, [x - .109, y + up, z - .1708], [x - .091, y + up + .002, z - .1708], .0011, '#4a3a2c', 5)
}
