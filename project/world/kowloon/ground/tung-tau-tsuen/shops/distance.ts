import { sceneImage } from '../../../../../../engine/scene-image'
import { about, tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, random, rod } from '../../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/surfaces'
import { paintedAsphalt, paintedPaving } from '../../../../../materials/street'
import { aged } from '../../../../../materials/oxidation'
import { wallFinish } from '../../../../../materials/wall-finish'
import { road } from './plan'
import { textureURL } from '../../../../../../engine/quality'
import { serviceCourt } from './service-court'
import { tenementRoof } from './tenement-roof'
import { facadeRelief, type Relief } from '../../../../../components/architecture/facade-relief'
import { hold } from '../../../../../materials/painted'

// Past the walking boundary, one painted facade per block limits geometry on phones.
const files = import.meta.glob<string>('../../../../../materials/facades/*.webp', { eager: true, query: '?url', import: 'default' })
const paintings = new Map<number, T.Texture>()

// Relief colours for each painting.
const reliefs: Record<number, Omit<Relief, 'seed'>> = {
  0: { render: '#8f7d66', trim: '#a8987f' },
  1: { render: '#93948c', trim: '#aaaaa0' },
  2: { render: '#76826a', trim: '#939c84' },
  3: { render: '#7f776d', trim: '#9b9286' },
}

// Stand the relief on one face of a painted block, its wall turned by yaw.
function dress(block: T.Mesh, kind: number, yaw: number, floors: number) {
  const size = (block.geometry as T.BoxGeometry).parameters, spec = reliefs[kind]
  if (!spec) return
  const across = Math.abs(Math.sin(yaw)) > .5
  const relief = facadeRelief(across ? size.depth : size.width, size.height, floors, { ...spec, seed: kind * 31 + floors })
  relief.rotation.y = yaw
  relief.position.set(Math.sin(yaw) * size.width / 2, -size.height / 2, Math.cos(yaw) * size.depth / 2)
  block.add(relief)
  if (roofed.has(kind)) {
    const roof = tenementRoof(kind, size.width, size.depth, spec.render)
    roof.position.y = size.height / 2
    roof.rotation.y = Math.abs(yaw) < 2 ? 0 : Math.PI
    block.add(roof)
  }
}

// The paintings whose blocks have had their roofs furnished.
const roofed = new Set([0, 1, 2, 3])

// Each painting shows eight storeys. Shorter blocks keep its lower floors and ground shops.
function tenement(seed: number, floors: number) {
  const kind = Math.abs(seed) % 4
  if (!paintings.has(kind)) {
    const map = new T.Texture()
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const key = 'tenement-'+kind+'.webp'
    const url = textureURL(key,files['../../../../../materials/facades/'+key])
    hold(sceneImage(url).then(image => { map.image = image; map.needsUpdate = true }))
    paintings.set(kind, map)
  }
  const shared = paintings.get(kind)!
  const map = floors < 8 ? shared.clone() : shared
  if (floors < 8) {
    map.repeat.y = floors / 8
    hold(new Promise<void>(done => {
      const wait = () => { if (shared.image) { map.needsUpdate = true; done() } else setTimeout(wait, 30) }
      wait()
    }))
  }
  return new T.MeshLambertMaterial({ map, emissiveMap:map, emissive:0x604338 })
}

// The Fable zone adds 28 m to the east end of the stage, so everything painted beyond that end stands 28 m further out.
const eastMore = 28

export function distantStreet(g: T.Group) {
  serviceCourt(g)
  const asphalt = paintedAsphalt(), slabs = paintedPaving(), yard = wallFinish('cement', 74, '#77756a')
  for (const side of [-1, 1]) {
    for (const [i, floors] of [8, 6, 9, 5].entries()) {
      if (side<0 && i===0) continue
      const h = floors * 2.78
      const block = new T.Mesh(new T.BoxGeometry(12.4, h, 11), tenement(40 + side * 5 + i, floors))
      block.position.set(side * (23.46 + 12.4 * i) + (side > 0 ? eastMore : 0), h / 2, 5.8 + i * 0.63)
      dress(block, (40 + side * 5 + i) % 4, Math.PI, floors)
      g.add(tag(block, 'road-tenement-' + (40 + side * 5 + i) % 4))
    }
    // No tenement stands on the far side: Mei Tung House runs the whole length there (index.ts).
    const end = new T.Mesh(new T.BoxGeometry(13, 20.8, 26), tenement(68 + side, 7))
    end.position.set(side * 52 + (side > 0 ? eastMore : 0), 10.4, -11)
    end.rotation.y = side * 0.31
    // The street recedes around a bend in the dusk view on p. 172.
    // Turn the scenic end block towards the camera beyond moving traffic.
    if (side < 0) {
      end.position.set(-52, 15.6, -7)
      end.scale.set(.87,1.5,.76)
      end.rotation.y = -.12
    }
    dress(end, (68 + side) % 4, -side * Math.PI / 2, 7)
    g.add(tag(end, 'road-tenement-' + (68 + side) % 4))
    about(g, 'road-far-road', () => { farRoad(g, side, asphalt, slabs, yard) })
  }
}

let worn: T.Material[] | undefined
function farWear(g: T.Group, curb: number, farCurb: number, side: number) {
  const r = random(431 + side)
  worn ??= [['90,87,78', .5], ['12,10,7', .62], ['104,92,66', .4]].map(([tone, alpha], i) => new T.MeshLambertMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
    map: canvasMap(256, 128, c => {
      const q = random(17 + i)
      if (i === 0) {
        c.fillStyle = `rgba(${tone},${alpha})`; c.beginPath()
        for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; c.lineTo(128 + Math.max(-118, Math.min(118, Math.cos(a) * 160 + q() * 9)), 64 + Math.max(-52, Math.min(52, Math.sin(a) * 82 + q() * 9))) }
        c.fill(); c.strokeStyle = 'rgba(30,28,22,.6)'; c.lineWidth = 3; c.stroke()
      } else for (let k = 0; k < (i === 1 ? 30 : 700); k++) {
        const px = 30 + q() * 196, py = 24 + q() * 80, size = i === 1 ? 3 + 22 * q() ** 2 : 1 + q() * 3, f = c.createRadialGradient(px, py, 0, px, py, size)
        f.addColorStop(0, `rgba(${tone},${alpha})`); f.addColorStop(1, `rgba(${tone},0)`)
        c.fillStyle = f; c.fillRect(px - size, py - size, size * 2, size * 2)
      }
    }) }))
  const lay = (kind: number, dx: number, z: number, w: number, d: number, y: number) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, d), worn![kind])
    m.rotation.x = -Math.PI / 2
    m.position.set(dx, y, z)
    g.add(m)
  }
  for (let i = 0; i < 6; i++) lay(0, -12 + i * 4.6 + r(), curb - 1.3 - r() * 4.6, 1.4 + r() * 3, .7 + r(), .0006 + i * .00004)
  for (let i = 0; i < 7; i++) lay(1, -12 + i * 3.9 + r() * 2, i % 2 ? curb - 1.2 : farCurb + 1.3, 2, 1, .0012)
  for (let dx = -12; dx < 13; dx += 3.4) { lay(2, dx, curb - .32, 3.4, .44, .001); lay(2, dx, farCurb + .32, 3.4, .44, .001) }
}

// The carriageway runs on round the bend with its kerbs, pavements, centre line, gratings and patches.
function farRoad(g: T.Group, side: number, asphalt: T.Material, slabs: T.Material, yard: T.Material) {
  const x = 43 * side + (side > 0 ? eastMore : 0), { curb, farCurb, farWalk } = road
  box(g, [x, -.07, (curb + farCurb) / 2], [28, .14, curb - farCurb], asphalt)
  box(g, [x, -.065, curb / 2], [28, .13, -curb], slabs)
  box(g, [x, -.062, (farCurb + farWalk) / 2 - .4], [28, .124, farCurb - farWalk + .8], slabs)
  for (const z of [curb + .078, farCurb - .078]) for (let dx = -13.6; dx < 13.6; dx += .64)
    box(g, [x + dx, .012, z], [.631, .024, .15], dx % 2 < .5 ? '#807d6b' : '#8b8574')
  // Trench repairs, oil where vehicles stood and grit washed against the kerbs.
  const wear = new T.Group()
  wear.position.x = x
  farWear(wear, curb, farCurb, side)
  g.add(wear)
  for (const z of [(road.lanes[0] + road.lanes[1]) / 2, (curb + farCurb) / 2, (road.lanes[2] + road.lanes[3]) / 2])
    for (let dx = -13; dx < 14; dx += 4.35) box(g, [x + dx, .0015, z], [2, .003, .075], '#b7af96')
  // Yellow no-stopping lines along both gutters.
  for (const z of [curb - .3, farCurb + .3]) box(g, [x, .0014, z], [28, .0028, .09], '#a98a2c')
  for (const dx of [-9, 0, 9]) {
    box(g, [x + dx, .004, curb - .14], [.46, .008, .24], '#171713')
    for (let i = -3; i <= 3; i++) box(g, [x + dx + i * .06, .01, curb - .14], [.026, .006, .21], '#57534a')
    const lid = -5.4 - (dx & 1) * 3
    rod(g, [x + dx + 4, 0, lid], [x + dx + 4, .002, lid], .35, '#1d1c18', 28)
    rod(g, [x + dx + 4, 0, lid], [x + dx + 4, .004, lid], .31, aged('#5b564a'), 28)
    for (let k = -4; k <= 4; k++) box(g, [x + dx + 4, .005, lid + k * .058], [2 * Math.sqrt(.07 - (k * .058) ** 2) - .06, .002, .018], '#2c2a24')
  }
}
