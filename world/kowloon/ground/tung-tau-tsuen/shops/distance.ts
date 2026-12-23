import { sceneImage } from '../../../../../engine/scene-image'
import { about, tag } from '../../../../../engine/tag'
import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { paintedAsphalt, paintedPaving } from '../../../../../materials/street'
import { aged } from '../../../../../materials/oxidation'
import { wallFinish } from '../../../../../materials/wall-finish'
import { road } from './plan'
import { textureURL } from '../../../../../engine/quality'
import { serviceCourt } from './service-court'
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
}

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

export function distantStreet(g: T.Group) {
  serviceCourt(g)
  const asphalt = paintedAsphalt(), slabs = paintedPaving(), yard = wallFinish('cement', 74, '#77756a')
  for (const side of [-1, 1]) {
    for (const [i, floors] of [8, 6, 9, 5].entries()) {
      if (side<0 && i===0) continue
      const h = floors * 2.78
      const block = new T.Mesh(new T.BoxGeometry(12.4, h, 11), tenement(40 + side * 5 + i, floors))
      block.position.set(side * (23.46 + 12.4 * i), h / 2, 5.8 + i * 0.63)
      dress(block, (40 + side * 5 + i) % 4, Math.PI, floors)
      g.add(tag(block, 'road-tenement-' + (40 + side * 5 + i) % 4))
    }
    const corner = new T.Mesh(new T.BoxGeometry(21,16.8,12),tenement(85+side,6))
    corner.position.set(side*37.6,8.4,-19.6)
    dress(corner, (85 + side) % 4, 0, 6)
    g.add(tag(corner, 'road-tenement-' + (85 + side) % 4))
    const end = new T.Mesh(new T.BoxGeometry(13, 20.8, 26), tenement(68 + side, 7))
    end.position.set(side * 52, 10.4, -11)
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

// The carriageway runs on round the bend with its kerbs, pavements, centre line, gratings and patches.
function farRoad(g: T.Group, side: number, asphalt: T.Material, slabs: T.Material, yard: T.Material) {
  const x = 43 * side, { curb, farCurb, farWalk } = road
  box(g, [x, -.07, (curb + farCurb) / 2], [28, .14, curb - farCurb], asphalt)
  box(g, [x, -.065, curb / 2], [28, .13, -curb], slabs)
  box(g, [x, -.062, (farCurb + farWalk) / 2], [28, .124, farCurb - farWalk], slabs)
  box(g, [x, -.07, (farWalk - 25) / 2], [28, .14, farWalk + 25], yard)
  for (const z of [curb + .078, farCurb - .078]) for (let dx = -13.6; dx < 13.6; dx += .64)
    box(g, [x + dx, .012, z], [.631, .024, .15], dx % 2 < .5 ? '#807d6b' : '#8b8574')
  for (let dx = -13; dx < 14; dx += 4.35) box(g, [x + dx, .0015, -7.05], [2, .003, .075], '#b7af96')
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
