import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../engine/objects'
import { textureURL } from '../../../../engine/quality'
import { canvasMap } from '../../../materials/canvas-map'
import { shopReflection } from '../../../materials/shop-reflection'
import { jarLid } from '../jar-lid'

const maps = import.meta.glob<string>('./textures/*.webp', { eager: true, query: '?url', import: 'default' })

export type Dried = 'dates' | 'peel'
const made = new Map<string, T.Material>()
const kept = (key: string, build: () => T.Material) => made.get(key) ?? (made.set(key, build()), made.get(key)!)

const radius = .07
// The room left inside the glass at a height: the wall is straight up to the shoulder, then draws in to the neck.
const inside = (y: number) => radius - .0035 - Math.max(0, Math.min(1, (y - .146) / .03)) * .013

function tinted(geo: T.BufferGeometry, colour: (i: number) => T.Color) {
  const data = new Float32Array(geo.attributes.position.count * 3)
  for (let i = 0; i < geo.attributes.position.count; i++) colour(i).toArray(data, i * 3)
  geo.setAttribute('color', new T.BufferAttribute(data, 3))
  return geo
}

// Skin for the pieces, painted grey to shade each piece's own colour and to raise its surface.
// Dates get meandering shrink creases. Peel gets oil pits on the left half and pith strings on the right.
function skinOf(kind: Dried) {
  const r = random(kind === 'dates' ? 31 : 47)
  return canvasMap(256, 128, c => {
    c.fillStyle = '#e4e4e4'
    c.fillRect(0, 0, 256, 128)
    c.lineCap = 'round'
    if (kind === 'dates') for (let n = 0; n < 30; n++) {
      let x = n / 30 * 256 + r() * 6, y = r() * 90
      const width = 1.5 + r() * 3.5
      const points = [[x, y]]
      for (let k = 0; k < 7; k++) points.push([x += (r() - .5) * 13, y += 5 + r() * 7])
      // A dark furrow with a bright ridge beside it, repeated across the seam.
      for (const [shift, tone, wide] of [[0, '#6a6a6a90', width], [width * .8, '#ffffff70', width * .5]] as const)
        for (const over of [-256, 0, 256]) {
          c.strokeStyle = tone; c.lineWidth = wide; c.beginPath()
          points.forEach(([px, py], k) => k ? c.lineTo(px + shift + over, py) : c.moveTo(px + shift + over, py))
          c.stroke()
        }
    } else {
      for (let n = 0; n < 700; n++) {
        c.fillStyle = n % 4 ? '#55555590' : '#ffffff80'
        c.beginPath(); c.arc(r() * 126, r() * 128, .8 + r() * 2.2, 0, 6.3); c.fill()
      }
      for (let n = 0; n < 240; n++) {
        const x = 132 + r() * 110, y = r() * 128
        c.strokeStyle = n % 3 ? '#99999960' : '#ffffff80'; c.lineWidth = .7 + r() * 1.8
        c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 6, y + (r() - .5) * 16, x + 8 + r() * 10, y + (r() - .5) * 12); c.stroke()
      }
    }
  })
}

// One dried red date: an uneven oval, shrunk into deep folds that run from the dark stalk pit.
function date(r: () => number) {
  const geo = new T.SphereGeometry(.011, 14, 10), p = geo.attributes.position
  const turn = r() * 6, long = 1.3 + r() * .3, fat = .88 + r() * .2, folds: number[] = []
  const skin = new T.Color(['#701a10', '#842512', '#4e120c', '#8c3416'][Math.floor(r() * 4)])
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), h = y / .0105
    const fold = Math.pow(Math.abs(Math.sin(a * 2.5 + turn + Math.sin(h * 3 + turn) * .9)), .5) * (1 - h * h * .5)
    const k = fat * (.78 + .22 * fold + .07 * Math.sin(a * 3 + h * 5 + turn * 2))
    folds.push(fold)
    p.setXYZ(i, x * k, y * long - Math.pow(Math.max(0, h), 10) * .003, z * k)
  }
  geo.computeVertexNormals()
  const dark = new T.Color('#2a0a06'), stalk = new T.Color('#3a2410'), c = new T.Color()
  return tinted(geo, i => p.getY(i) > .0108 * long - .0031 ? stalk : c.copy(dark).lerp(skin, .35 + .65 * folds[i]))
}

// A piece of dried tangerine peel: thick, curled and twisted, with a ragged lobed edge. The skin is
// pitted orange brown and the inside is pale, stringy pith.
function peel(r: () => number) {
  const nu = 8, nv = 6, wide = .017 + r() * .006, tall = .0095 + r() * .005
  const bend = .013 + r() * .014, twist = (r() - .5) * 26, thick = .0016, lobe = r() * 6
  const front: T.Vector3[] = []
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const u = i / (nu - 1) * 2 - 1, v = j / (nv - 1) * 2 - 1
    const rim = i === 0 || j === 0 || i === nu - 1 || j === nv - 1
    const ragged = rim ? .9 + .14 * Math.sin(Math.atan2(v, u) * 3 + lobe) + (r() - .5) * .12 : 1
    const x = u * Math.sqrt(1 - v * v * .55) * wide * ragged, y = v * Math.sqrt(1 - u * u * .55) * tall * ragged
    const turn = x / bend
    front.push(new T.Vector3(Math.sin(turn) * bend, y, (1 - Math.cos(turn)) * bend + x * y * twist + (r() - .5) * .0007))
  }
  const uv: number[] = []
  const position: number[] = [], colour: number[] = [], index: number[] = [], c = new T.Color()
  const skin = new T.Color(['#823a12', '#63280d', '#984e18', '#4a1f0c'][Math.floor(r() * 4)])
  const pith = new T.Color(['#a8773f', '#94652f', '#b98c55'][Math.floor(r() * 3)])
  const add = (at: T.Vector3, tone: T.Color, shade: number, s = .75, t = .5) => {
    uv.push(s, t)
    position.push(at.x, at.y, at.z)
    c.copy(tone).multiplyScalar(shade).toArray(colour, colour.length)
    return position.length / 3 - 1
  }
  const behind = (at: T.Vector3) => at.clone().setZ(at.z + thick)
  for (const inner of [false, true]) {
    const base = position.length / 3
    front.forEach((at, k) => add(inner ? behind(at) : at, inner ? pith : skin, inner ? .82 + r() * .3 : r() < .2 ? .55 : .9 + r() * .25,
      (inner ? .53 : .02) + .44 * (k % nu) / (nu - 1), Math.floor(k / nu) / (nv - 1)))
    for (let j = 0; j < nv - 1; j++) for (let i = 0; i < nu - 1; i++) {
      const a = base + j * nu + i, b = a + 1, d = a + nu, e = d + 1
      if (inner) index.push(a, b, d, b, e, d)
      else index.push(a, d, b, b, d, e)
    }
  }
  // The torn edge, anticlockwise seen from the pith side.
  const edge = [
    ...Array.from({ length: nu - 1 }, (_, i) => i), ...Array.from({ length: nv - 1 }, (_, j) => j * nu + nu - 1),
    ...Array.from({ length: nu - 1 }, (_, i) => nv * nu - 1 - i), ...Array.from({ length: nv - 1 }, (_, j) => (nv - 1 - j) * nu),
  ]
  edge.forEach((from, k) => {
    const a = front[from], b = front[edge[(k + 1) % edge.length]]
    const n = add(a, pith, .7), m = add(b, pith, .7), o = add(behind(a), pith, .9), q = add(behind(b), pith, .9)
    index.push(n, m, o, m, q, o)
  })
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colour, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(index)
  geo.computeVertexNormals()
  return geo
}

// The dried goods, heaped unevenly. Only the pieces against the glass and on top can be seen, so only those are made.
function heap(kind: Dried, r: () => number) {
  const dates = kind === 'dates', list: T.BufferGeometry[] = []
  const rise = dates ? .0165 : .0105, start = r() * 6
  for (let y = .019, layer = 0; y < .14; y += rise, layer++) {
    const top = y + rise >= .14
    for (let ring = top ? 0 : 1; ring <= 1; ring += .5) {
      const reach = (radius - (dates ? .017 : .015)) * ring, count = ring ? Math.round(reach * (dates ? 290 : 330)) : 1
      for (let i = 0; i < count; i++) {
        const a = (i + layer * .5) / count * Math.PI * 2 + r() * .3, out = -a - Math.PI / 2
        const piece = dates ? date(r) : peel(r)
        // Dates roll onto their sides; peel lies every way, some with the pith outward.
        if (dates) piece.rotateZ(Math.PI / 2 + (r() - .5) * 1.8).rotateY(out + (r() - .5) * .9)
        else piece.rotateZ(r() * 6.3).rotateX((r() - .5) * 1.3).rotateY(out + (r() - .5) * .8 + (r() < .3 ? Math.PI : 0))
        const slump = top ? Math.sin(a * 2 + start) * .006 * ring : 0
        piece.translate(Math.cos(a) * reach, y + slump + (r() - .5) * .008, Math.sin(a) * reach)
        // Nothing comes through the glass or its foot: a piece that would is pressed flat against it.
        const p = piece.attributes.position
        for (let k = 0; k < p.count; k++) {
          const h = Math.max(.0068 + r() * .0004, p.getY(k)), far = Math.hypot(p.getX(k), p.getZ(k))
          const s = Math.min(1, inside(h) / far)
          p.setXYZ(k, p.getX(k) * s, h, p.getZ(k) * s)
        }
        list.push(piece)
      }
    }
  }
  const merged = mergeGeometries(list)
  list.forEach(one => one.dispose())
  return merged
}

// Clear bottle glass: almost unseen face on, brighter and denser where it turns away, with the room's lamps in it.
function glass() {
  const material = new T.MeshPhongMaterial({ color: '#b9d2c6', transparent: true, opacity: .07, depthWrite: false,
    shininess: 220, specular: '#9a9a9a', envMap: shopReflection(), combine: T.AddOperation, reflectivity: .22 })
  material.onBeforeCompile = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
      float rim = pow(1. - abs(dot(normal, normalize(vViewPosition))), 2.5);
      float shine = max(max(outgoingLight.r, outgoingLight.g), outgoingLight.b);
      diffuseColor.a = clamp(opacity + .55 * rim + .4 * max(0., shine - .12), 0., .85);
      #include <opaque_fragment>`)
  }
  material.customProgramCacheKey = () => 'jar-glass'
  return material
}

// The soft dark patch where the foot sits on the counter.
function contact() {
  const map = canvasMap(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 20, 32, 32, 32)
    g.addColorStop(0, '#000000b0')
    g.addColorStop(.45, '#00000070')
    g.addColorStop(1, '#00000000')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  return new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false })
}

// The red tin lid: paint rubbed through to the metal on its edges, and dust dulling the top.
function lidOf(r: () => number) {
  const lid = jarLid(.064, .03, kept('lid', () => new T.MeshStandardMaterial({ vertexColors: true, roughness: .42, metalness: .45,
    envMap: shopReflection(), envMapIntensity: .7 })))
  const p = lid.geometry.attributes.position, c = new T.Color()
  const paint = new T.Color('#8a2418'), bare = new T.Color('#8d877a'), dust = new T.Color('#8a6a52'), from = r() * 6
  tinted(lid.geometry, i => {
    const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), far = Math.hypot(p.getX(i), p.getZ(i))
    const edge = y > .026 && far > .058 || y < .0065
    const rub = Math.sin(a * 2 + from) * .8 + Math.sin(a * 13 - from * 3) * .5 + Math.sin(a * 37 + y * 900 + far * 700) * .5
    c.copy(paint).multiplyScalar(.92 + .08 * Math.sin(a * 3 + from))
    if (edge && rub > .8) c.lerp(bare, Math.min(.75, (rub - .8) * .9))
    if (y > .024 && far < .056) c.lerp(dust, .18 + .1 * Math.sin(a * 2 + from) * far / .056)
    return c
  })
  return lid
}

// A glass sweet jar of dried goods with a pressed tin lid and a red paper label. Base at the origin, label faces -Z.
export function driedJar(kind: Dried, seed = 1) {
  const g = new T.Group(), r = random(seed * 7919)
  g.add(new T.Mesh(heap(kind, r), kept(kind, () => {
    const map = skinOf(kind)
    return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2, vertexColors: true, roughness: kind === 'dates' ? .42 : .78 })
  })))
  // Moulded in one piece: a rounded heel, straight wall, sloping shoulder and two thread beads under the lid.
  const profile = [[0, .004], [.6, .0025], [.86, .001], [.95, .003], [.99, .008], [1, .016], [1, .146], [.985, .154], [.945, .162],
    [.89, .169], [.84, .173], [.82, .176], [.872, .1785], [.822, .181], [.868, .1845], [.82, .187], [.82, .19]]
  g.add(new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x * radius, y)), 48), kept('glass', glass)))
  const shade = new T.Mesh(new T.CircleGeometry(.084, 32).rotateX(-Math.PI / 2), kept('contact', contact))
  // Just clear of the worn sheet on the counter.
  shade.position.y = .0007
  g.add(shade)
  const lid = lidOf(r)
  lid.position.y = .183
  lid.rotation.y = r() * 6.3
  g.add(lid)
  const label = kept('label' + kind, () => {
    const file = 'prop-label-' + kind + '.webp', map = new T.TextureLoader().load(textureURL(file, maps['./textures/' + file]))
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    return new T.MeshStandardMaterial({ map, roughness: .8, side: T.DoubleSide })
  })
  // Pasted round the glass, a little crooked.
  const paper = new T.Mesh(new T.CylinderGeometry(radius + .0008, radius + .0008, .067, 16, 1, true, Math.PI - .36, .72), label)
  paper.position.y = .086
  paper.rotation.y = (r() - .5) * .25
  g.add(paper)
  return g
}
