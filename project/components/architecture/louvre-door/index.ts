import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { rubble, stoneFinish, wornSill } from '../../props/worn-stone'
import { chalkCode } from '../../signs/chalk-writing'

// A louvred iron door with a chalk-numbered middle panel, and the barred fixed screen beside it (P23).
// It faces +z, stands on y = 0; the door is centred on x = 0 and the screen lies to its left.
export type LouvreDoor = { height?: number, door?: number, screen?: number, seed?: number }

// Blue-green paint over iron: rust breaks through in ragged islands, an orange stain creeps round each and runs
// down below it. A second sheet holds the relief (red) and the shine (green): paint lips up, rust sits low and dull.
// The sheet wraps on both edges, so a long stile can repeat it at true scale.
function iron(seed: number, base: string, rust = 1, w = 256, h = 512, mark?: (c: CanvasRenderingContext2D) => void) {
  const mask = new Uint8ClampedArray(w * h * 4)
  const map = canvasMap(w, h, c => {
    const r = random(seed)
    c.fillStyle = base; c.fillRect(0, 0, w, h)
    const wrapped = (x: number, y: number, draw: (x: number, y: number) => void) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) draw(x + dx, y + dy) }
    for (let i = 0; i < w * h / 1450; i++) {
      const R = 5 + r() * r() * w * .2, colour = ['rgba(8,10,14,.4)', 'rgba(150,190,205,.17)', 'rgba(126,58,26,' + .4 * rust + ')'][i % 3]
      wrapped(r() * w, r() * h, (x, y) => {
        const g = c.createRadialGradient(x, y, 0, x, y, R)
        g.addColorStop(0, colour); g.addColorStop(1, 'rgba(40,40,40,0)')
        c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
      })
    }
    // Runs of dirty water: each starts at a point, wanders a little and thins away.
    for (let i = 0; i < w * h / 1100; i++) {
      const tone = i % 3 ? '8,8,10' : '132,62,26', alpha = i % 3 ? .1 + r() * .22 : r() * .48 * rust, wide = .6 + r() * r() * 2.6, long = 14 + r() * r() * h * .26, bend = (r() - .5) * 5
      wrapped(r() * w, r() * h, (x, y) => {
        const g = c.createLinearGradient(0, y, 0, y + long)
        g.addColorStop(0, 'rgba(' + tone + ',' + alpha + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
        c.fillStyle = g; c.beginPath(); c.moveTo(x - wide, y); c.quadraticCurveTo(x, y - wide * 1.6, x + wide, y)
        c.quadraticCurveTo(x + bend + wide * .5, y + long * .5, x + bend, y + long); c.quadraticCurveTo(x + bend - wide * .5, y + long * .5, x - wide, y); c.fill()
      })
    }
    for (let i = 0; i < w * h / 160; i++) { c.fillStyle = i % 2 ? 'rgba(6,6,8,.45)' : 'rgba(180,205,215,.2)'; c.fillRect(r() * w, r() * h, 1.5, 1.5) }
    const grid = Array.from({ length: 4096 }, () => r())
    // Value noise in cells about cw by ch pixels, a whole number of them to the sheet.
    const noise = (x: number, y: number, cw: number, ch = cw) => {
      const nx = Math.max(1, Math.round(w / cw)), ny = Math.max(1, Math.round(h / ch)), u = x * nx / w, v = y * ny / h
      const xi = Math.floor(u), yi = Math.floor(v), tx = u - xi, ty = v - yi, fx = tx * tx * (3 - 2 * tx), fy = ty * ty * (3 - 2 * ty)
      const at = (i: number, j: number) => grid[(((j % ny) + ny) % ny * 67 + ((i % nx) + nx) % nx * 29 + nx) % 4096]
      return (at(xi, yi) * (1 - fx) + at(xi + 1, yi) * fx) * (1 - fy) + (at(xi, yi + 1) * (1 - fx) + at(xi + 1, yi + 1) * fx) * fy
    }
    const px = c.getImageData(0, 0, w, h), clean = px.data.slice(), run = new Float32Array(w)
    // The first quarter turn only carries the runs over from the foot of the sheet to its head.
    for (let row = -(h >> 2); row < h; row++) for (let x = 0; x < w; x++) {
      const y = (row + h) % h, n = noise(x, y, 34, 58) * .62 + noise(x, y, 9, 13) * .26 + noise(x, y, 3) * .12, i = (y * w + x) * 4
      // Sound paint on the blades breaks through less often than the old coat on the frame.
      const cut = .695 + .05 * Math.max(0, 1 - rust) - .03 * rust + (noise(x, y, 1.6) - .5) * .06
      let high = 150 + (r() - .5) * 14, shine = 118 + noise(x, y, 17, 23) * 50
      if (n > cut) {
        const deep = Math.min(1, (n - cut) * 9), pit = (r() - .5) * 34, hot = Math.max(0, noise(x, y, 5) - .55) * 2
        // Old brown scale, ochre where it is fresh, nearly black in the pits; the paint's edge fades into it.
        const scale = noise(x + 91, y + 51, 13, 17), soft = Math.min(1, .45 + (n - cut) * 40), black = noise(x, y, 2.2) > .7 ? .55 : 1
        const red = (112 - deep * 52 + scale * 30 + hot * 34) * black + pit, green = (68 - deep * 32 + scale * 16 + hot * 17) * black + pit * .65, blue = (43 - deep * 19 + scale * 6) * black + pit * .4
        px.data[i] += (red - px.data[i]) * soft; px.data[i + 1] += (green - px.data[i + 1]) * soft; px.data[i + 2] += (blue - px.data[i + 2]) * soft
        high = 112 + pit * 1.6 + hot * 40 - deep * 24; shine = 240
        run[x] = Math.min(1, run[x] + .09)
      } else {
        const halo = Math.max(0, (n - cut + .07) / .07)
        // A run thins as it falls, and only some columns carry it far.
        run[x] *= .965 + .03 * noise(x, 0, 2.5, h)
        const stain = Math.min(.8, halo * halo * .75 + run[x] * noise(x, y, 3.5, 90) * .7) * Math.min(1, rust)
        px.data[i] += (138 - px.data[i]) * stain; px.data[i + 1] += (80 - px.data[i + 1]) * stain; px.data[i + 2] += (40 - px.data[i + 2]) * stain
        // Paint lifts in a pale lip just short of the break.
        if (n > cut - .022) { const chip = 20 + r() * 34; px.data[i] += chip; px.data[i + 1] += chip; px.data[i + 2] += chip * .8; high = 225 }
      }
      if (row >= 0) { mask[i] = high; mask[i + 1] = shine; mask[i + 3] = 255 }
      else px.data.set(clean.subarray(i, i + 3), i)
    }
    c.putImageData(px, 0, 0)
    mark?.(c)
  })
  const data = canvasMap(w, h, c => {
    const sheet = c.createImageData(w, h)
    sheet.data.set(mask)
    c.putImageData(sheet, 0, 0)
  })
  data.colorSpace = T.NoColorSpace
  return new T.MeshStandardMaterial({ map, bumpMap: data, bumpScale: 2.2, roughnessMap: data, roughness: 1, metalness: .25 })
}

// Grey-brown mud that rain and passing feet throw up the iron: solid in the bottom few centimetres, then in spots.
function muddy(material: T.MeshStandardMaterial) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 mudAt;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nmudAt = (modelMatrix * vec4(transformed, 1.)).xyz;')
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 mudAt;
      float mudNoise(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        float n = dot(i, vec3(1., 57., 113.));
        #define MUD(k) fract(sin(n + k) * 43758.5453)
        return mix(mix(mix(MUD(0.), MUD(1.), f.x), mix(MUD(57.), MUD(58.), f.x), f.y), mix(mix(MUD(113.), MUD(114.), f.x), mix(MUD(170.), MUD(171.), f.x), f.y), f.z);
      }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      float mudLow = 1. - smoothstep(.02, .5, mudAt.y + (mudNoise(mudAt * 14.) - .5) * .16);
      float mudSpot = mudNoise(mudAt * 90.) * .65 + mudNoise(mudAt.zxy * 230.) * .35;
      float mud = clamp(smoothstep(.75, 1.05, mudLow + (mudNoise(mudAt * 37.) - .5) * .5) + mudLow * smoothstep(.6, .8, mudSpot), 0., 1.) * .68;
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .095, .065) * (.7 + .6 * mudNoise(mudAt * 190.)), mud);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 1., mud);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - mud;')
  }
  material.customProgramCacheKey = () => 'louvre-door-mud'
  return material
}

// Cast concrete that repeats without a seam: every blot is drawn again across the edges of the sheet.
function concrete(seed: number) {
  const map = canvasMap(512, 512, c => {
    const r = random(seed)
    c.fillStyle = '#8b857a'; c.fillRect(0, 0, 512, 512)
    const wrap = (x: number, y: number, R: number, draw: (x: number, y: number) => void) => {
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) if (x + dx > -R && x + dx < 512 + R && y + dy > -R && y + dy < 512 + R) draw(x + dx, y + dy)
    }
    const blot = (colour: string, x: number, y: number, R: number) => wrap(x, y, R, (x, y) => {
      const g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, colour); g.addColorStop(1, 'rgba(90,82,70,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    })
    for (let i = 0; i < 110; i++) blot(['rgba(42,34,24,.34)', 'rgba(188,180,162,.28)', 'rgba(70,74,60,.24)'][i % 3], r() * 512, r() * 512, 8 + r() * r() * 110)
    for (let i = 0; i < 9000; i++) { c.fillStyle = ['rgba(30,26,20,.45)', 'rgba(226,220,204,.3)', 'rgba(96,78,58,.4)'][i % 3]; c.fillRect(r() * 512, r() * 512, 1 + r() * 2, 1 + r() * 2) }
    // Blow holes left in the casting.
    for (let i = 0; i < 260; i++) {
      const x = r() * 512, y = r() * 512, R = .8 + r() * r() * r() * 7
      wrap(x, y, R + 2, (x, y) => {
        c.fillStyle = 'rgba(214,206,188,.55)'; c.beginPath(); c.ellipse(x, y + R * .45, R, R * .8, 0, 0, 7); c.fill()
        c.fillStyle = 'rgba(32,26,18,.8)'; c.beginPath(); c.ellipse(x, y, R, R * .75, 0, 0, 7); c.fill()
      })
    }
  })
  return new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 2.4, roughness: .9 })
}

// A cast post with its corners knocked off: the arrises are bitten back unevenly, more at barrow height.
function post(o: T.Object3D, at: [number, number, number], [w, h, d]: [number, number, number], finish: T.Material, seed: number) {
  const r = random(seed)
  const geometry = new T.BoxGeometry(w, h, d, 19, 180, 16), p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv
  const bites = Array.from({ length: 26 }, (_, i) => [i % 4, (i < 14 ? r() * .45 - .5 : r() - .5) * h, .02 + r() * .07, .006 + r() * .016])
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    const corner = (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0)
    let cut = .004 + .0015 * Math.sin(y * 71 + corner * 2) + .001 * Math.sin(y * 193 + corner)
    for (const [c, by, long, deep] of bites) if (c === corner) cut += deep * Math.max(0, 1 - Math.abs(y - by) / long) * (.75 + .25 * Math.sin(y * 260 + c))
    const reach = cut * 1.6, near = Math.max(0, 1 - Math.max(w / 2 - Math.abs(x), d / 2 - Math.abs(z)) / reach)
    const ax = Math.abs(n.getX(i)), az = Math.abs(n.getZ(i))
    uv.setXY(i, (ax > .5 ? z + .31 : x + at[0]) / .5, (Math.abs(n.getY(i)) > .5 && az < .5 ? z : y + at[1]) / .5)
    p.setXYZ(i, x - Math.sign(x) * cut * near, y, z - Math.sign(z) * cut * near)
  }
  geometry.computeVertexNormals()
  const m = new T.Mesh(geometry, finish)
  m.position.set(...at)
  o.add(m)
}

export function louvreDoor(o: T.Object3D, { height = 2.45, door = .62, screen = .8, seed = 31 }: LouvreDoor = {}) {
  const r = random(seed)
  // Each part has rounded arrises and takes its own window of the paint sheet, so no two rust alike.
  const slab = (at: [number, number, number], size: [number, number, number], finish: T.Material, window?: [number, number]) => {
    const round = Math.min(.006, Math.min(...size) * .3)
    const geometry = new RoundedBoxGeometry(...size, 2, round)
    if (finish === frame) {
      // Half a metre of sheet across and a metre down, on whichever face, from a different spot for each part.
      const p = geometry.attributes.position, n = geometry.attributes.normal, uv = geometry.attributes.uv, u = r(), v = r()
      for (let i = 0; i < uv.count; i++) {
        const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i)), side = ax > ay && ax > az, flat = ay > ax && ay > az
        // A rail's streaks still run down it, so only the face decides which way the sheet lies.
        uv.setXY(i, u + (side ? p.getZ(i) : p.getX(i)) / .5, v + (flat ? p.getZ(i) : p.getY(i)) / 1)
      }
    } else if (window) {
      const uv = geometry.attributes.uv, [w, h] = window, u = r() * (1 - w), v = r() * (1 - h)
      for (let i = 0; i < uv.count; i++) uv.setXY(i, u + uv.getX(i) * w, v + uv.getY(i) * h)
    }
    const m = new T.Mesh(geometry, finish)
    m.position.set(...at)
    o.add(m)
    return m
  }
  // Concrete keeps one grain size on every face, half a metre to the sheet.
  const cast = (at: [number, number, number], size: [number, number, number], finish: T.Material) => {
    const m = slab(at, size, finish), p = m.geometry.attributes.position, n = m.geometry.attributes.normal, uv = m.geometry.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) + at[0], y = p.getY(i) + at[1], z = p.getZ(i) + at[2]
      const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i))
      uv.setXY(i, (ax > ay && ax > az ? z : x) / .5, (ay > ax && ay > az ? z : y) / .5)
    }
    return m
  }
  const frame = muddy(iron(seed, '#44667a', .6, 384, 768)), slat = muddy(iron(seed + 1, '#5c8694', .2, 512, 128)), dark = new T.MeshStandardMaterial({ color: '#07090b', roughness: 1 })
  // Door: stiles, rails, two banks of blades over a black backing and the chalked panel between them.
  slab([0, height / 2, -.05], [door, height, .02], dark)
  for (const s of [-1, 1]) slab([s * (door / 2 - .035), (height + .03) / 2, 0], [.07, height - .03, .07], frame, [.3, 1])
  for (const y of [.076, .82, 1.6, height - .04]) slab([0, y, 0], [door, y < .1 ? .088 : .09, .072], frame, [.9, .1])
  // Each blade is one pressed strip, its lower edge rolled outward, none hung quite true and some knocked in.
  const profile = [[.044, 0], [.036, .001], [-.033, 0], [-.042, .003], [-.0455, .009], [-.042, .013]]
  const section = new T.Shape([...profile.map(([y, z]) => new T.Vector2(z + .0025, y)), ...[...profile].reverse().map(([y, z]) => new T.Vector2(z - .0025, y))])
  const blade = (y: number) => {
    const long = door - .125, geometry = new T.ExtrudeGeometry(section, { depth: long, steps: 24, bevelEnabled: false })
    geometry.rotateY(-Math.PI / 2).translate(long / 2, 0, 0)
    const p = geometry.attributes.position, uv = geometry.attributes.uv, u = r() * .6, v = r() * .2
    const at = (r() - .5) * long, dent = r() < .35 ? .006 + r() * .007 : .0012, sag = r() * .003
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), h = p.getY(i), middle = 1 - (2 * x / long) ** 2
      uv.setXY(i, u + (x / long + .5) * .4, v + (h / .09 + .5) * .75)
      p.setXYZ(i, x, h - sag * middle, p.getZ(i) - dent * Math.exp(-(((x - at) / .04) ** 2)) * Math.max(0, .5 - h / .09))
    }
    geometry.computeVertexNormals()
    const m = new T.Mesh(geometry, slat)
    m.position.set((r() - .5) * .006, y, .022)
    m.rotation.set(-.62 + (r() - .5) * .16, 0, (r() - .5) * .025)
    o.add(m)
  }
  for (const [from, to] of [[.125, .77], [1.66, height - .1]]) {
    const n = Math.round((to - from) / .095)
    for (let i = 0; i < n; i++) blade(from + (i + .5) * (to - from) / n)
  }
  slab([0, 1.21, -.008], [door - .12, .7, .03], iron(seed + 20, '#3a5868', .15, 256, 384, c => {
    const q = random(seed + 71)
    chalkCode(c, 'B1/6A', 124, 72, 52, -.14, q); chalkCode(c, 'W5+68', 122, 252, 56, -1.34, q)
  }))
  const worn = new T.MeshStandardMaterial({ color: '#8d9290', roughness: .34, metalness: .7 })
  const rusty = iron(seed + 8, '#5a4636', 1.4, 64, 128)
  // A lever handle on a long round-ended back plate: a rose, a cranked lever, slotted screws and a keyhole.
  const lockX = -door / 2 + .1
  const plate = new T.Shape()
  plate.absarc(0, .066, .023, 0, Math.PI, false)
  plate.absarc(0, -.066, .023, Math.PI, Math.PI * 2, false)
  const back = new T.Mesh(new T.ExtrudeGeometry(plate, { depth: .006, bevelThickness: .003, bevelSize: .003, bevelSegments: 2, curveSegments: 16 }), iron(seed + 8, '#4f4238', 1.1, 64, 128))
  // The extrude maps the sheet in metres, so it is shrunk onto one window of it.
  const uv = back.geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setXY(i, .5 + uv.getX(i) * 8, .5 + uv.getY(i) * 4)
  back.position.set(lockX, 1.24, .0105)
  o.add(back)
  const screw = (x: number, y: number, z: number, radius: number) => {
    rod(o, [x, y, z], [x, y, z + .003], radius, worn, 16)
    const slot = slab([x, y, z + .0036], [radius * 1.6, radius * .34, .001], dark)
    slot.rotation.z = r() * Math.PI
  }
  for (const y of [1.163, 1.317]) screw(lockX, y, .0198, .0068)
  rod(o, [lockX, 1.262, .0198], [lockX, 1.262, .027], .019, worn, 24)
  const bend = new T.CatmullRomCurve3([[0, .027], [.002, .052], [.016, .064], [.055, .065], [.1, .06]].map(([x, z]) => new T.Vector3(lockX + x, 1.262, z)))
  o.add(new T.Mesh(new T.TubeGeometry(bend, 24, .0095, 14), worn))
  const tip = new T.Mesh(new T.SphereGeometry(.0095, 14, 10), worn)
  tip.position.copy(bend.getPoint(1))
  o.add(tip)
  rod(o, [lockX, 1.2, .0198], [lockX, 1.2, .0212], .0075, dark, 16)
  slab([lockX, 1.19, .0205], [.006, .018, .0014], dark)
  // The concrete post the door shuts against, and the screen beside it.
  post(o, [door / 2 + .13, height / 2 + .2, .02], [.19, height + .4, .16], concrete(seed + 21), seed + 23)
  // Steel jambs close the slots either side of the leaf: the hinges hang on one, the hasp and latch on the other.
  slab([door / 2 + .018, (height + .1) / 2, .001], [.031, height + .098, .062], frame, [.12, 1])
  slab([-door / 2 - .0135, (height + .1) / 2, -.001], [.022, height + .098, .062], frame, [.1, 1])
  // A barred vent fills the head between the leaf and the lintel.
  slab([0, height + .052, -.05], [door, .094, .016], dark)
  slab([0, height + .018, .002], [door, .022, .05], frame, [.9, .04])
  slab([0, height + .086, .002], [door, .024, .05], frame, [.9, .04])
  const vent = iron(seed + 11, '#4a4540', 1.3, 64, 128)
  for (let x = -door / 2 + .04; x < door / 2 - .02; x += .055) rod(o, [x, height + .02, .004], [x + (r() - .5) * .008, height + .085, .004], .0065, vent, 10)
  const left = -door / 2 - screen - .06, right = -door / 2 - .06
  slab([(left + right) / 2, height / 2, -.09], [screen, height, .02], dark)
  for (const x of [left, right]) slab([x, (height + .098) / 2, .03], [.07, height + .098, .07], frame, [.3, 1])
  const barPaint = muddy(iron(seed + 12, '#66757a', .8, 64, 1024)), barRusted = muddy(iron(seed + 13, '#6a5148', 1.8, 64, 1024))
  for (let x = left + .09, i = 0; x < right - .05; x += .085, i++) {
    const radius = i % 4 ? .012 : .022, lean = (r() - .5) * .012
    rod(o, [x, .7, .005], [x + lean, height + .097, .005], radius, i % 3 ? barPaint : barRusted, 14)
    // A weld collar where each bar passes the middle rail and the foot of the screen.
    for (const y of [.748, 1.722]) rod(o, [x + lean * (y - .7) / (height - .6), y - .006, .005], [x + lean * (y - .7) / (height - .6), y + .006, .005], radius + .004, barRusted, 14)
  }
  for (const y of [.72, 1.75, height + .05]) slab([(left + right) / 2, y, .03], [screen, .045, .03], frame, [.9, .06])
  // A small shutter grid behind the bars, and the chalked plate under them.
  for (let y = 1.3; y < 2.1; y += .06) slab([right - .26, y, -.05], [.34, .022, .02], slat, [.4, .4])
  for (const x of [right - .43, right - .09]) slab([x, 1.69, -.044], [.024, .84, .028], frame, [.1, .4])
  slab([(left + right) / 2, .34, .02], [screen - .05, .68, .04], muddy(iron(seed + 4, '#3c5c70', .4, 320, 256, c => chalkCode(c, 'W6/17', 146, 92, 42, -.2, random(seed + 73)))))
  rod(o, [left, .72, .077], [right, .93, .077], .012, rusty, 12)
  // An orange bloom runs down the jamb past the upper louvres.
  const bloom = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .8, map: canvasMap(64, 512, c => {
    const q = random(seed + 61)
    // Thin runs from a few weeping spots, each fading as it falls, and the crumbs of scale round their heads.
    for (let i = 0; i < 46; i++) {
      const x = 32 + (q() - .5) * (q() - .5) * 90, y = q() * q() * 330, long = 30 + q() * 170, g = c.createLinearGradient(0, y, 0, y + long)
      g.addColorStop(0, i % 3 ? 'rgba(112,54,26,.7)' : 'rgba(156,94,48,.55)'); g.addColorStop(1, 'rgba(112,54,26,0)')
      c.fillStyle = g; c.fillRect(x, y, .8 + q() * q() * 5, long)
      for (let k = 0; k < 16; k++) { c.fillStyle = k % 3 ? 'rgba(92,42,20,.75)' : 'rgba(48,24,14,.8)'; c.fillRect(x + (q() - .5) * q() * 30, y + (q() - .5) * q() * 44, 1 + q() * 2.4, 1 + q() * 3) }
    }
  }) })
  const jamb = new T.Mesh(new T.PlaneGeometry(.066, 1.2), bloom); jamb.position.set(door / 2 - .035, height - .68, .0378); o.add(jamb)
  // Rust blooms down the middle of the screen, and dirt and scraps gather at the threshold.
  rod(o, [left + .28, .76, .04], [left + .28, 1.45, .04], .026, barRusted, 16)
  for (const y of [.79, 1.42]) slab([left + .28, y, .036], [.076, .022, .046], rusty, [.5, .1])
  // Grit, broken render and torn paper trodden against the foot of the screen.
  const grit = [stoneFinish('#3a3026', .9), stoneFinish('#6f6b60', .85)]
  const scrap = new T.MeshStandardMaterial({ color: '#4b4537', roughness: .95, side: T.DoubleSide })
  for (let i = 0; i < 90; i++) {
    const x = left + r() * (-door / 2 - .09 - left), z = .07 + r() * r() * .05
    if (i % 9) {
      const lump = rubble(.006 + r() * r() * .022, seed + i, grit[i % 4 ? 0 : 1])
      lump.position.set(x, lump.userData.sink + .001, z)
      lump.rotation.y = r() * 6
      o.add(lump)
    } else {
      const sheet = new T.PlaneGeometry(.04 + r() * .05, .03 + r() * .03, 4, 3), p = sheet.attributes.position
      for (let k = 0; k < p.count; k++) p.setZ(k, r() * .014)
      sheet.computeVertexNormals()
      const paper = new T.Mesh(sheet.rotateX(-Math.PI / 2), scrap)
      paper.position.set(x, .004, z + .02)
      paper.rotation.y = r() * 6
      o.add(paper)
    }
  }
  // Paint has rubbed to bright steel on the arrises and the lip of each blade, so the iron reads in the dim lane.
  const rubbed = new T.MeshStandardMaterial({ color: '#66777a', roughness: .38, metalness: .65 })
  const edge = (x: number, y: number, z: number, w: number, h: number) => slab([x, y, z], [Math.max(.003, w * (w < h ? .6 : 1)), Math.max(.003, h * (h < w ? .6 : 1)), .003], rubbed)
  for (const x of [-door / 2 + .004, -door / 2 + .066, door / 2 - .066, door / 2 - .004, left + .032, right + .032]) {
    for (let y = .1 + r() * .2; y < height - .2; y += .2 + r() * .45) edge(x, y, x < -door / 2 ? .068 : .037, .006, .05 + r() * .22)
  }
  for (const y of [.117, .863, 1.643]) for (let x = -door / 2 + .08; x < door / 2 - .1; x += .12 + r() * .1) edge(x + .04, y, .037, .03 + r() * .07, .006)
  for (const [from, to] of [[.125, .77], [1.66, height - .1]]) {
    const n = Math.round((to - from) / .095)
    for (let i = 0; i < n; i++) {
      const y = from + (i + .5) * (to - from) / n, long = (door - .14) * (.35 + r() * .65)
      edge((r() - .5) * (door - .14 - long), y - .035, .05, long, .006)
    }
  }
  // Paint lifts in curled flakes where the wet gets under it: thickest at the foot, a few about the lock.
  const skin = new T.MeshStandardMaterial({ color: '#35586c', roughness: .55, metalness: .25, side: T.DoubleSide })
  const under = new T.MeshStandardMaterial({ color: '#6a4a38', roughness: .85, side: T.DoubleSide })
  const flake = (x: number, y: number, z: number) => {
    const size = .003 + r() * r() * .012, geometry = new T.CircleGeometry(size, 11), p = geometry.attributes.position
    const curl = size * (.3 + r() * .6), narrow = .35 + r() * .4
    // Torn edges: every other corner is bitten in.
    for (let i = 1; i < p.count - 1; i++) {
      const k = (i % 2 ? .45 : .9) + r() * .5, px = p.getX(i) * k * narrow, py = p.getY(i) * k
      p.setXYZ(i, px, py, curl * Math.max(0, -py / size) ** 2)
    }
    // The last vertex of a circle repeats the first.
    p.setXYZ(p.count - 1, p.getX(1), p.getY(1), p.getZ(1))
    geometry.computeVertexNormals()
    const m = new T.Mesh(geometry, r() < .4 ? under : skin)
    m.position.set(x, y, z + r() * .0006)
    m.rotation.z = (r() - .5) * 1.1
    o.add(m)
  }
  for (let i = 0; i < 46; i++) flake(left + .06 + r() * (screen - .12), .04 + r() * r() * .4, .0412)
  for (let i = 0; i < 14; i++) flake((r() - .3) * (door - .18), .88 + r() * r() * .2, .0082)
  for (let i = 0; i < 18; i++) flake((i % 2 ? -1 : 1) * (door / 2 - .035) + (r() - .5) * .034, .15 + r() * r() * .6, .0362)
  // Rivet heads at the joints, two butt hinges on the post side, and a hasp with its padlock.
  const dome = new T.SphereGeometry(.0095, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, .7)
  const collar = new T.TorusGeometry(.0104, .0022, 6, 18)
  const head = muddy(iron(seed + 15, '#506d7c', .9, 64, 64))
  for (const y of [.076, .82, 1.6, height - .04]) for (const x of [-door / 2 + .035, -.09, .09, door / 2 - .035]) {
    const cap = new T.Mesh(dome, head), ring = new T.Mesh(collar, rusty)
    cap.position.set(x, y, .0363)
    ring.position.set(x, y, .0372)
    o.add(cap, ring)
  }
  const hingeIron = iron(seed + 14, '#56666c', .9, 64, 64)
  for (const y of [.42, height - .4]) {
    for (const k of [-1, 0, 1]) rod(o, [door / 2 + .004, y + k * .045 - .02, .045], [door / 2 + .004, y + k * .045 + .02, .045], .016, k ? hingeIron : rusty, 12)
    // The leaf of the hinge let onto the stile, held by three screws.
    slab([door / 2 - .024, y, .0412], [.046, .112, .005], hingeIron)
    for (const [dx, dy] of [[-.012, .036], [.006, 0], [-.012, -.036]]) screw(door / 2 - .024 + dx, y + dy, .0438, .0065)
  }
  // The hasp: a strap screwed to the leaf, turned over a staple, and an old brass padlock hung through it.
  const hasp = iron(seed + 16, '#57595a', 1.2, 128, 64), steel = new T.MeshStandardMaterial({ color: '#85837b', roughness: .32, metalness: .85 })
  const lx = -door / 2 + .065
  slab([-door / 2 + .022, 1.02, .042], [.13, .03, .006], hasp)
  for (const x of [-door / 2 - .024, -door / 2 + .004]) screw(x, 1.02, .0452, .0062)
  const staple = new T.Mesh(new T.TorusGeometry(.011, .0035, 8, 16, Math.PI), steel)
  staple.rotation.set(Math.PI / 2, 0, Math.PI / 2)
  staple.position.set(lx, 1.02, .0452)
  o.add(staple)
  const shackle = new T.Mesh(new T.TorusGeometry(.019, .0052, 10, 24, Math.PI), steel)
  shackle.position.set(lx, 1.002, .057)
  o.add(shackle)
  for (const s of [-1, 1]) rod(o, [lx + s * .019, 1.002, .057], [lx + s * .019, .985, .057], .0052, steel, 12)
  const brass = iron(seed + 9, '#927640', .5, 64, 64)
  brass.metalness = .7
  brass.bumpScale = .7
  const body = new T.Mesh(new RoundedBoxGeometry(.062, .058, .026, 4, .011), brass)
  body.position.set(lx, .958, .057)
  o.add(body)
  for (const s of [-1, 1]) rod(o, [lx + s * .02, .976, .0702], [lx + s * .02, .976, .072], .0034, steel, 10)
  rod(o, [lx, .948, .0702], [lx, .948, .072], .009, steel, 16)
  slab([lx, .948, .0727], [.0026, .011, .001], dark)
  // A cast lintel over both leaves, and a granite sill worn hollow in the doorway.
  const end = door / 2 + .033, span = end - (left - .035), mid = (end + left - .035) / 2
  const lintel = wornSill(span, .13, .15, seed + 5, concrete(seed + 25))
  lintel.position.set(mid, height + .1, .02)
  o.add(lintel)
  const sill = wornSill(door + .1, .028, .15, seed + 7, stoneFinish('#86817a', .6))
  sill.rotation.y = Math.PI
  sill.position.set(0, 0, .045)
  o.add(sill)
}
