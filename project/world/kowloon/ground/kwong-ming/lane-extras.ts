import * as T from 'three'
import { box, random, rod, wire, type XYZ } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { covers, coverSides } from './tunnel-plan'
import { coverCServices } from './cover-c-services'
import { paintedMap } from '../../../../materials/painted'
import { canvasMap } from '../../../../materials/canvas-map'
import { cutOut, porcelainGlaze } from './cut-out'
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js'

// Small things that tie the lane's wires and openings to their walls: porcelain insulators on iron eyes, rags and
// bag scraps caught in the knots, and the screwed frame of the wall vent with its rust. Inferred from period lanes.
const flexBlack = new T.MeshStandardMaterial({ color: '#1b1a17', roughness: .6 })
const porcelain = new T.MeshStandardMaterial({ color: '#cfccc0', roughness: .25 })
const tape = new T.MeshStandardMaterial({ color: '#1d1b18', roughness: .42 })
const iron = new T.MeshStandardMaterial({ color: '#4a3326', roughness: .7, metalness: .4 })

// The drops that show, and the face each is fixed to: the lane wall, a pier or the back of a recess.
// x is where the bundle hangs. Tails end there unless the face stands in front of it. 'at' and 'rise' place the
// cut-out and the bush its lead comes out of; 'swing' limits its tails.
type Drop = { side: number, z: number, wall: number, x: number, spread: number, tails?: XYZ, at?: number, rise?: number, swing?: number }
const drops: Drop[] = [
  { side: -1, z: -11.9, wall: 1.5, x: 1.31, spread: .11 },
  { side: 1, z: 4.2, wall: 1.5, x: 1.31, spread: .11 },
  // The narrow pier by the meter.
  { side: 1, z: -4.4, wall: .8, x: .72, spread: .05, swing: 0 },
  // The recess wall now stands in front of this bundle, so its tails run down into the top of the cabinet.
  // Covered stretch B has its underside at 2.92 m and cables under it, so this one sits lower.
  { side: 1, z: -7.64, wall: .96, x: 1.31, spread: .11, tails: [.9, 2.11, -7.55], at: 2.7, rise: .16 },
]

// A grooved porcelain reel on an iron eye: the shoulders are round and the tie wire sits down in the neck.
function insulator(g: T.Object3D, x: number, y: number, z: number, out: number) {
  rod(g, [x, y, z], [x + out * .07, y, z], .007, iron, 8)
  const points = [[0, -.035], [.019, -.035], [.023, -.031], [.024, -.016], [.021, -.012], [.0175, -.008],
    [.021, -.004], [.025, .001], [.026, .012], [.023, .024], [.015, .033], [0, .035]]
  const reel = toCreasedNormals(new T.LatheGeometry(points.map(([r, h]) => new T.Vector2(r, h)), 24), .9)
  const pot = new T.Mesh(reel, porcelainGlaze())
  pot.position.set(x + out * .07, y + .015, z)
  // Turn each one so the same chip does not face the lane every time.
  pot.rotation.y = z * 7.3 + y * 11
  g.add(pot)
  const tie = new T.Mesh(new T.TorusGeometry(.0195, .0028, 6, 24), iron)
  tie.position.set(x + out * .07, y + .007, z)
  tie.rotation.x = Math.PI / 2
  g.add(tie)
  box(g, [x + out * .006, y, z], [.012, .07, .035], iron)
  for (const dy of [-.024, .024]) rod(g, [x + out * .012, y + dy, z], [x + out * .016, y + dy, z], .0055, iron, 10)
}

// The head of a drop: the cut ends and the incoming tails wound up together in tape, under the iron arm. It was
// wound by hand, so it is lumpy and no two turns lie level.
function dropHead(g: T.Object3D, x: number, y: number, z: number) {
  const wrap = new T.CylinderGeometry(1, .9, .036, 28, 9)
  const p = wrap.attributes.position
  for (let i = 0; i < p.count; i++) {
    const a = Math.atan2(p.getZ(i), p.getX(i)), h = p.getY(i)
    const swell = 1 + .022 * Math.sin(h * 520 + a * 2) + .03 * Math.sin(a * 5 - h * 210 + z)
    p.setXYZ(i, p.getX(i) * swell * .019, h + .0022 * Math.sin(a * 3 + z) * Math.abs(h) / .018 - .0165, p.getZ(i) * swell * .035)
  }
  wrap.computeVertexNormals()
  const head = new T.Mesh(wrap, tape)
  head.position.set(x, y, z)
  g.add(head)
}

// A scrap of cloth or polythene snagged over a wire, hanging in two folds.
function scrap(g: T.Object3D, x: number, y: number, z: number, color: string, r: () => number) {
  const w = .06 + r() * .09, h = .1 + r() * .14
  const shape = new T.PlaneGeometry(w, h, 4, 5), p = shape.attributes.position
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / w, v = .5 - p.getY(i) / h
    p.setXYZ(i, p.getX(i) * (1 - v * .45), p.getY(i) - Math.abs(u) * v * .05, Math.sin(u * 9 + v * 4) * .016 * v)
  }
  shape.computeVertexNormals()
  const m = new T.Mesh(shape, new T.MeshStandardMaterial({ color, bumpMap: paintedMap('wornenamel', 'color'), roughness: .9, side: T.DoubleSide }))
  m.position.set(x, y - h / 2, z)
  m.rotation.y = (r() - .5) * 1.2
  g.add(m)
}

function ventFrame(g: T.Object3D) {
  const paint = new T.MeshStandardMaterial({ bumpMap: paintedMap('wornenamel', 'color'), color: '#7a7466', roughness: .7, metalness: .2 })
  const x = -2.128, y = 1.78, z = -27.235
  for (const s of [-1, 1]) {
    box(g, [x, y + s * .235, z], [.022, .032, .48], paint)
    box(g, [x, y, z + s * .225], [.022, .44, .032], paint)
    for (const e of [-1, 1]) rod(g, [x + .009, y + s * .235, z + e * .2], [x + .018, y + s * .235, z + e * .2], .008, iron, 6)
  }
  const stain = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 1, map: canvasMap(128, 128, c => {
    const r = random(2726)
    for (let i = 0; i < 22; i++) {
      const sx = 8 + r() * 112, len = 20 + r() * 100, run = c.createLinearGradient(0, 0, 0, len)
      run.addColorStop(0, 'rgba(96,52,22,' + (.3 + r() * .45) + ')'); run.addColorStop(1, 'rgba(96,52,22,0)')
      c.fillStyle = run; c.fillRect(sx, 0, 1 + r() * 5, len)
    }
  }) })
  const drip = new T.Mesh(new T.PlaneGeometry(.46, .34), stain)
  drip.position.set(x - .006, y - .42, z)
  drip.rotation.y = Math.PI / 2
  g.add(drip)
  // A folded tin drip ledge over the louvre, on two bent straps.
  const hood = box(g, [x + .035, y + .285, z], [.11, .008, .54], paint)
  hood.rotation.z = -.32
  for (const e of [-1, 1]) rod(g, [x - .02, y + .24, z + e * .24], [x + .06, y + .274, z + e * .24], .005, iron, 6)
}

// A tin rain hood and two hold-back hooks for the louvred window on the west wall.
function louvreHood(g: T.Object3D) {
  // Galvanised sheet under old paint, rusting from its cut edges.
  const map = canvasMap(128, 512, c => {
    const r = random(1560)
    c.fillStyle = '#5a5853'; c.fillRect(0, 0, 128, 512)
    for (let i = 0; i < 500; i++) { c.fillStyle = i % 3 ? 'rgba(20,18,16,.25)' : 'rgba(160,160,150,.18)'; c.fillRect(r() * 128, r() * 512, 2 + r() * 22, 1 + r() * r() * 9) }
    for (let i = 0; i < 240; i++) {
      c.fillStyle = 'rgba(' + (i % 4 ? '112,60,30' : '62,34,22') + ',' + (.3 + r() * .6) + ')'
      const x = i % 2 ? 128 - r() * r() * 70 : r() * 128
      c.beginPath(); c.ellipse(x, r() * 512, 1 + r() * r() * 13, 1 + r() * r() * 8, 0, 0, 7); c.fill()
    }
  })
  const tin = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: 1.2, roughness: .6, metalness: .35 })
  const z = -15.605
  // The sheet sags between its straps and is dented; the turned-down lip follows it.
  const sag = (along: number) => -.009 * Math.max(0, 1 - (along / .56) ** 2) + Math.sin(along * 17) * .0025 + (Math.abs(along) > .56 ? -(Math.abs(along) - .56) * .09 : 0)
  const bent = (x: number, y: number, size: XYZ, across: number) => {
    const shape = new T.BoxGeometry(...size, across, 1, 52), p = shape.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + sag(p.getZ(i)))
    shape.computeVertexNormals()
    const part = new T.Mesh(shape, tin)
    part.position.set(x, y, z)
    g.add(part)
    return part
  }
  bent(-1.39, 2.33, [.2, .006, 1.3], 4).rotation.z = -.36
  bent(-1.298, 2.29, [.007, .028, 1.3], 1)
  for (const e of [-1, 1]) {
    rod(g, [-1.49, 2.2, z + e * .56], [-1.33, 2.305, z + e * .56], .007, iron, 6)
    // The plate that holds each strap to the wall.
    box(g, [-1.494, 2.2, z + e * .56], [.006, .06, .028], iron)
    rod(g, [-1.49, 1.12, z + e * .66], [-1.42, 1.12, z + e * .66], .006, iron, 6)
    rod(g, [-1.42, 1.12, z + e * .66], [-1.42, 1.17, z + e * .66], .006, iron, 6)
  }
}

export function laneExtras(g: T.Group) {
  const r = random(2024)
  // Insulators where each bundle comes down, screwed to the face behind it and lashed to the drop.
  about(g, 'lane-wire-drops', () => {
    for (const { side, z, wall, x, spread, tails } of drops) {
      // The buried bundle by the cabinet has nothing for an insulator to hold.
      if (tails) continue
      dropHead(g, side * x, 2.6, z)
      for (const [dy, dz] of [[2.66, spread], [2.5, -spread]]) {
        insulator(g, side * wall, dy, z + dz, -side)
        wire(g, [[side * (wall - .07), dy + .009, z + dz - .02], [side * (wall - .09), dy + .006, z + dz * .5], [side * x, 2.59, z]], .0035, '#3a352b')
      }
    }
  })
  about(g, 'lane-wire-knots', () => {
    for (const z of [7.1, -10.2, -8, -11.2]) {
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) insulator(g, side * 1.46, 2.72 + i * .19, z + side * .16, -side)
      for (let i = 0; i < 4; i++) scrap(g, (r() - .5) * 2, 2.72 + r() * .3, z + (r() - .5) * .9, ['#8d8672', '#6b3a34', '#3f5468', '#a8a89c'][i], r)
    }
  })
  about(g, 'lane-wall-vent', () => ventFrame(g))
  // Under the rooms built across the lane: pipes clipped along both walls, cables strung over and a weep from a joint.
  about(g, 'kwong-ming-cover-c', () => coverCServices(g, insulator))
  for (const c of covers.filter(c => c.name === 'B')) about(g, 'kwong-ming-cover-b', () => {
    const y = c.clear - .045
    for (const [i, x] of [coverSides.west + .24, coverSides.east - .22].entries()) {
      rod(g, [x, y - i * .03, c.north], [x, y - i * .03, c.south], .026 + i * .008, iron, 10)
      for (let z = c.north + .18; z < c.south; z += .5) box(g, [x, y - i * .03 + .02, z], [.075, .05, .022], flexBlack)
    }
    for (let i = 0; i < 5; i++) {
      const z = c.north + .2 + i * (c.south - c.north - .4) / 4
      wire(g, [[coverSides.west + .1, c.clear + .02, z], [-.2 + i * .1, c.clear - .06 - (i % 3) * .025, z + .07], [coverSides.east - .1, c.clear + .02, z - .04]], .005 + (i % 2) * .003, '#171614')
    }
    const at = (c.north + c.south) / 2 + .2
    rod(g, [coverSides.west + .24, y - .08, at], [coverSides.west + .24, y - .025, at], .007, porcelain, 8)
  })
  about(g, 'lane-window-louvre', () => louvreHood(g))
  // A porcelain cut-out on the wall above each drop, with its tails into the bundle.
  about(g, 'lane-wire-drops', () => {
    for (const [i, { side, z, wall, x, tails, at = 2.86, rise = .37, swing }] of drops.entries()) {
      const [endX, endY, endZ] = tails ?? [x, 2.6, z]
      // The group faces away from its wall, so local x and z turn with the side.
      const box = cutOut({ to: [(wall - endX), endY - at, -side * (endZ - z)], rise, swing, pulled: i === 1, seed: 311 + i * 17 })
      box.position.set(side * wall, at, z)
      if (side > 0) box.rotation.y = Math.PI
      g.add(box)
    }
  })
  // Spare flex coiled and hung on a nail beside the worst knots.
  about(g, 'lane-wire-knots', () => {
    for (const [i, z] of [7.1, -10.2, -8, -11.2].entries()) {
      const side = i % 2 ? 1 : -1, at = z + .42
      rod(g, [side * 1.5, 2.54, at], [side * 1.43, 2.55, at], .007, iron, 6)
      for (let k = 0; k < 4; k++) {
        const coil = new T.Mesh(new T.TorusGeometry(.085 + k * .006, .0055, 5, 28), k % 2 ? iron : flexBlack)
        coil.position.set(side * (1.455 - k * .006), 2.45 - k * .006, at + (k - 1.5) * .008)
        coil.rotation.y = Math.PI / 2 + (k - 1.5) * .09
        g.add(coil)
      }
    }
  })
}
