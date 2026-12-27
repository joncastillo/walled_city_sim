import * as T from 'three'
import { box, random, rod, wire } from '../../../../../engine/objects'
import { shelfTag } from '../../../../components/retail/shelf-tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { paintedMap } from '../../../../materials/painted'
import { aged } from '../../../../materials/oxidation'

// The shutter rolled up for the day: the slats wound on their drum under a bent tin hood, the last few hanging
// between their guides, and the bottom bar with its lifts, lock and open padlock. In the front's frame, street
// toward -X. It fits the front built in provisions.ts: jambs inside z .173 to 1.071, the head box from x 1.473
// and the lintel from y 2.34.
const west = .178, east = 1.066, wide = east - west, middle = (west + east) / 2
const tile = .9 // metres to one repeat of the metal's relief and gloss pictures
const pitch = .0535, slats = 7, top = 2.2375
const axis = [1.374, 2.245] as const // the drum
type Profile = [number, number][]

const length = (profile: Profile) => profile.slice(1).reduce((sum, [x, y], i) => sum + Math.hypot(x - profile[i][0], y - profile[i][1]), 0)

// Old green-grey paint over steel, drawn for one surface: `joints` are the seams that hold dirt and bleed rust,
// as fractions of the way down.
function paintwork(seed: number, base: string, joints: number[]) {
  return canvasMap(1024, 384, c => {
    const r = random(seed), W = 1024, H = 384
    c.fillStyle = base
    c.fillRect(0, 0, W, H)
    // Sun-faded and grimy clouds, soft edged.
    for (let i = 0; i < 150; i++) {
      const x = r() * W, y = r() * H, size = 20 + r() * 110, tone = r() < .5 ? '190,200,184' : '36,38,28'
      const cloud = c.createRadialGradient(x, y, 0, x, y, size)
      cloud.addColorStop(0, `rgba(${tone},${.05 + r() * .13})`); cloud.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = cloud
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = r() < .6 ? `rgba(24,22,16,${.12 + r() * .3})` : `rgba(206,208,192,${.08 + r() * .2})`
      c.fillRect(r() * W, r() * H, 1 + r() * 2.5, 1 + r() * 1.5)
    }
    // Scratches from the slats sliding over each other.
    for (let i = 0; i < 160; i++) {
      c.fillStyle = r() < .7 ? 'rgba(198,198,184,.34)' : 'rgba(30,26,20,.4)'
      c.fillRect(r() * W, r() * H, 8 + r() ** 3 * 150, 1)
    }
    // Black dirt packed into each seam, and rust creeping out of it in uneven runs.
    for (const joint of joints) {
      const y = joint * H
      const soil = c.createLinearGradient(0, y - 9, 0, y + 9)
      soil.addColorStop(0, 'rgba(22,19,12,0)'); soil.addColorStop(.5, 'rgba(22,19,12,.78)'); soil.addColorStop(1, 'rgba(22,19,12,0)')
      c.fillStyle = soil
      c.fillRect(0, y - 9, W, 18)
      for (let i = 0; i < 46; i++) {
        const x = r() * W, long = 6 + r() ** 2 * 70, run = c.createLinearGradient(0, y, 0, y + long)
        run.addColorStop(0, `rgba(122,58,22,${.35 + r() * .5})`); run.addColorStop(1, 'rgba(122,58,22,0)')
        c.fillStyle = run
        c.fillRect(x, y, 1 + r() ** 2 * 5, long)
      }
    }
    // Paint flaked through pale primer to rust, worst near the ends where the guides scrape.
    for (let i = 0; i < 230; i++) {
      const end = r() < .45, x = end ? (r() < .5 ? r() ** 2 * 80 : W - r() ** 2 * 80) : r() * W, y = r() * H
      const size = 1 + r() ** 4 * 9
      for (const [grow, color] of [[1.6, '#a9a38d'], [1, r() < .7 ? '#6a381b' : '#38291d']] as const) {
        c.fillStyle = color
        c.beginPath()
        for (let k = 0; k < 11; k++) {
          const a = k / 11 * Math.PI * 2, far = size * grow * (.5 + r() * .8)
          c.lineTo(x + Math.cos(a) * far * 1.5, y + Math.sin(a) * far * .7)
        }
        c.fill()
      }
    }
    for (const [from, to] of [[0, 46], [W, W - 46]]) {
      const scrape = c.createLinearGradient(from, 0, to, 0)
      scrape.addColorStop(0, 'rgba(92,46,20,.75)'); scrape.addColorStop(1, 'rgba(92,46,20,0)')
      c.fillStyle = scrape
      c.fillRect(Math.min(from, to), 0, 46, H)
    }
    // Grease from the hands that haul it down, along the lowest slat.
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(20,18,12,${.04 + r() * .1})`
      c.beginPath()
      c.ellipse(W * (i % 2 ? .14 : .86) + (r() - .5) * 150, H - r() * 46, 4 + r() * 22, 3 + r() * 9, r() * 3, 0, 7)
      c.fill()
    }
  })
}

function finish(map: T.Texture, across: number, down: number) {
  // The picture is stretched once over the sheet; the relief and gloss keep their own true scale.
  map.repeat.set(tile / across, tile / down)
  map.offset.set(-west / across, 1)
  return new T.MeshStandardMaterial({
    map, normalMap: paintedMap('gate', 'normal'), normalScale: new T.Vector2(.45, .45),
    roughnessMap: paintedMap('gate', 'rough'), roughness: .85, metalness: .3, envMapIntensity: .45, side: T.DoubleSide,
  })
}

export function shopShutter(g: T.Group) {
  const iron = aged('#4d554c'), rust = aged('#6d4a30')
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const mesh = new T.Mesh(geometry, material)
    g.add(mesh)
    return mesh
  }
  // A sheet across the opening following `profile` (x, y pairs, top or back first).
  const sheet = (profile: Profile, material: T.Material, from = west, to = east) => {
    const cols = 40, geometry = new T.PlaneGeometry(1, 1, cols, profile.length - 1), at = geometry.attributes.position, uv = geometry.attributes.uv
    let run = 0
    for (let row = 0; row < profile.length; row++) {
      if (row) run += Math.hypot(profile[row][0] - profile[row - 1][0], profile[row][1] - profile[row - 1][1])
      for (let col = 0; col <= cols; col++) {
        const i = row * (cols + 1) + col, z = to + (from - to) * col / cols
        at.setXYZ(i, profile[row][0], profile[row][1], z)
        uv.setXY(i, z / tile, -run / tile)
      }
    }
    geometry.computeVertexNormals()
    return add(geometry, material)
  }
  // A flat piece cut to an outline in (x, y) and `thick` through, its near face at z.
  const plate = (outline: Profile, z: number, thick: number, material: T.Material) =>
    add(new T.ExtrudeGeometry(new T.Shape(outline.map(([x, y]) => new T.Vector2(x, y))), { depth: thick, bevelEnabled: false }), material).position.z = z

  // Curved slats, each rolled into a hook that holds the next.
  const curtain: Profile = [[1.4555, top]]
  for (let n = 0; n < slats; n++) for (const [s, x] of [[.05, 1.45], [.14, 1.4462], [.3, 1.4438], [.48, 1.443], [.66, 1.4438], [.8, 1.4466], [.87, 1.4525], [.91, 1.4452], [.95, 1.4448], [.98, 1.449], [1, 1.4555]])
    curtain.push([x, top - (n + s) * pitch])
  const drop = length(curtain)
  const slatPaint = finish(paintwork(905, '#687b6e', Array.from({ length: slats }, (_, n) => (n + 1) / slats - .012)), wide, drop)
  sheet(curtain, slatPaint)
  // The wound drum, its turns showing as ridges, seen from below the hood.
  const drum: Profile = []
  for (let i = 0; i <= 112; i++) {
    const a = i / 112 * Math.PI * 2, reach = .059 + .007 * Math.abs(Math.sin(a * 7))
    drum.push([axis[0] - Math.cos(a) * reach, axis[1] + Math.sin(a) * reach])
  }
  sheet(drum, slatPaint, .148, 1.099)

  // The hood: flat on top under the lintel, rounded over the drum, with a short skirt and a turned-in lip.
  const hood: Profile = [[1.471, 2.335], [1.376, 2.335]]
  for (let i = 1; i <= 12; i++) {
    const a = i / 12 * Math.PI / 2
    hood.push([1.376 - .08 * Math.sin(a), 2.255 + .08 * Math.cos(a)])
  }
  hood.push([1.296, 2.19], [1.298, 2.182], [1.308, 2.181], [1.311, 2.188])
  const bend = length(hood)
  const hoodPaint = finish(paintwork(2741, '#61736a', [.02, .7, .9]), wide, bend)
  sheet(hood, hoodPaint, .145, 1.102)
  // Where two lengths of tin lap: the upper one stands a little proud, with its screws.
  const lap = hood.slice(0, 15).map(([x, y]): [number, number] => {
    const dx = x - 1.376, dy = y - 2.255, far = Math.hypot(dx, dy)
    return x > 1.376 ? [x, y + .0012] : [x + dx / far * .0012, y + dy / far * .0012]
  })
  sheet(lap, hoodPaint, .73, .765)
  rod(g, [1.2975, 2.183, .145], [1.2975, 2.183, 1.102], .0032, iron, 8)
  for (const z of [.19, .43, .748, 1.06]) rod(g, [1.2958, 2.204, z], [1.2925, 2.204, z], .0055, rust, 8)
  // End plates follow the hood, with the drum's pin through each.
  const cheek: Profile = [...hood.slice(0, 16), [1.33, 2.175], [1.471, 2.175]]
  for (const [z, out] of [[.139, -1], [1.102, 1]]) {
    plate(cheek, z, .006, iron)
    const face = z + (out < 0 ? 0 : .006)
    rod(g, [axis[0], axis[1], face], [axis[0], axis[1], face + out * .0028], .019, rust, 12)
    for (const [x, y] of [[1.455, 2.318], [1.455, 2.192], [1.33, 2.2]]) rod(g, [x, y, face], [x, y, face + out * .0022], .0055, rust, 8)
  }

  // Guides screwed to the jambs from the floor to the hood: a web beside the slats and a lip over their ends.
  const guide: Profile = [[1.406, .15], [1.406, .192], [1.411, .192], [1.411, .1765], [1.47, .1765], [1.47, .1745], [1.411, .1745], [1.411, .15]]
  for (const mirror of [false, true]) {
    const at = (z: number) => mirror ? middle * 2 - z : z
    const channel = new T.ExtrudeGeometry(new T.Shape(guide.map(([x, z]) => new T.Vector2(x, -at(z)))), { depth: 2.158, bevelEnabled: false })
    add(channel.rotateX(-Math.PI / 2), iron).position.y = .014
    for (const y of [.12, .66, 1.2, 1.74, 2.08]) rod(g, [1.406, y, at(.162)], [1.4025, y, at(.162)], .0062, rust, 8)
    // Bright metal where the lip has been rubbed for years at hand height.
    box(g, [1.4052, 1.28, at(.1905)], [.0008, .46, .0022], '#8f8c80')
  }

  // Bottom bar: angle iron, a rubber lip, two lifting handles, the lock and the padlock on its staple.
  // The bar keeps the size the shop's baked light was laid out for, and is drawn in to run between the guides.
  box(g, [1.445, 1.838, middle], [.05, .048, .914], iron).scale.z = (wide - .001) / .914
  box(g, [1.445, 1.81, middle], [.022, .009, wide - .01], '#17150f')
  for (const z of [.2, .36, .51, .735, .885, 1.044]) rod(g, [1.42, 1.851, z], [1.4172, 1.851, z], .0048, rust, 8)
  for (const z of [middle - .27, middle + .27]) {
    wire(g, [[1.42, 1.842, z - .05], [1.398, 1.828, z - .038], [1.398, 1.828, z + .038], [1.42, 1.842, z + .05]], .0062, rust)
    for (const s of [-1, 1]) box(g, [1.4174, 1.842, z + s * .05], [.0035, .022, .022], '#3d3a30')
  }
  box(g, [1.4145, 1.84, middle], [.009, .034, .075], rust)
  rod(g, [1.41, 1.84, middle], [1.404, 1.84, middle], .009, '#8d7743', 12)
  box(g, [1.4035, 1.84, middle], [.0006, .011, .0022], '#120f0a')
  const brass = new T.MeshStandardMaterial({ color: '#9c7f3e', roughness: .42, metalness: .75, envMapIntensity: .9, emissive: '#181204' })
  wire(g, [[1.4196, 1.822, .937], [1.4135, 1.821, .9405], [1.4135, 1.821, .9455], [1.4196, 1.822, .949]], .0022, iron)
  wire(g, [[1.4135, 1.792, .931], [1.4135, 1.818, .931], [1.4135, 1.829, .943], [1.4135, 1.818, .955], [1.4135, 1.807, .955]], .004, '#a9a79a')
  const corner = new T.Shape()
  corner.moveTo(.921, 1.768)
  corner.quadraticCurveTo(.921, 1.758, .933, 1.758)
  corner.lineTo(.953, 1.758)
  corner.quadraticCurveTo(.965, 1.758, .965, 1.768)
  corner.lineTo(.965, 1.796)
  corner.lineTo(.921, 1.796)
  const lock = new T.ExtrudeGeometry(corner, { depth: .012, bevelEnabled: true, bevelSize: .0015, bevelThickness: .0015, bevelSegments: 2 })
  // The outline is drawn in (z, y): turn it to face the street.
  add(lock.rotateY(-Math.PI / 2), brass).position.x = 1.418
  rod(g, [1.4045, 1.775, .943], [1.4032, 1.775, .943], .0055, '#17120c', 8)
  box(g, [1.4028, 1.767, .943], [.0006, .011, .003], '#17120c')

  // The keeper's hours on a card, taped flat across the crests of two slats.
  const hours = shelfTag('\u665a\u5341\u4e00\u9ede\u6536', 'OPEN 7 - 11', .24)
  hours.position.set(1.4418, 2.01, .62)
  hours.rotation.y = -Math.PI / 2
  g.add(hours)
  const tape = new T.MeshStandardMaterial({ color: '#b89a58', roughness: .3, transparent: true, opacity: .72, depthWrite: false })
  for (const [z, lean] of [[.502, -.7], [.738, .6]]) {
    const strip = add(new T.PlaneGeometry(.046, .018), tape)
    strip.position.set(1.4408, 2.066, z)
    strip.rotation.set(0, -Math.PI / 2, lean, 'YXZ')
  }
}
