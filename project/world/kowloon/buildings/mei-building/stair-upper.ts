// The stair above the first floor: each storey repeats the 1/F landing's tiles, the pipes and wiring under the ceiling,
// the doorway's lining and the window frame, so no floor is a bare concrete shaft. Where each floor's parts sit is
// inferred. All of it was added after those floors were baked, so it is lit live by the stair lamps.
import * as T from 'three'
import { tag } from '../../../../../engine/tag'
import { stairTread } from '../../../../components/props/ground'
import { b1Part } from '../../../../components/architecture/b1-parts'
import { photoParts, stairFinishes, type PhotoFinish } from '../../../../components/architecture/b1-parts/photo'
import { paint } from '../../../../components/architecture/b1-parts/paint-skin'
import { sinkGrout } from '../../../../materials/grout'
import { fitted } from './layout'
import { floorY, inner, stair, top } from './plan'

/** Storeys whose flights are plain concrete and take the full stair detail. Above them the flights are timber. */
export const detailedStair = (n: number) => n <= 8

export function hideFromBake<O extends T.Object3D>(root: O) {
  root.traverse(o => { o.userData.excludeFromBake = true })
  return root
}

// Small square tiles worn and dirtied unevenly, over any stair platform. 'turn' is the way its open edge faces.
function tiled(wide: number, deep: number, x: number, y: number, z: number, turn: number, variant: number) {
  const floor = stairTread(wide, deep, .17, variant)
  floor.position.set(x, y, z)
  floor.rotation.y = turn
  const tiles = sinkGrout(floor)
  paint(tiles, { picture: 'stairmosaic', span: .62, mix: .85, mode: 'colour', where: 'step(.5, wearUp.y)',
    then: 'diffuseColor.rgb *= vec3(.8, .76, .7) * mix(.45, 1.05, smoothstep(.3, .62, wFbm(wearAt * 4.) * .7 + wFbm(wearAt * 17.) * .3));' })
  return tag(tiles, 'home-stair-steps')
}

export function upperStair(g: T.Group, wireFinishes: Parameters<typeof photoParts>[1]) {
  const across = stair.south - inner.north - .008, middle = inner.north + .004 + across / 2
  // The bare building of the phones keeps its upper floors empty.
  const last = fitted.rooms ? top - 1 : 3
  for (let n = 1; n <= last; n++) {
    const storey = new T.Group(), ceiling = floorY(n + 1) - .2
    // The half landing. 10/F is the tenants' timber storey and keeps its bare boards and concrete.
    if (detailedStair(n)) storey.add(tiled(across, stair.turn - stair.west - .004, stair.turn,
      floorY(n) + (floorY(n + 1) - floorY(n)) / 2 + .001, middle, Math.PI / 2, (n + 1) % 3))
    // The first floor's own landing and services are placed by stair-detail.ts.
    if (n > 1) {
      if (n < top - 1) storey.add(tiled(across, inner.east - stair.entry - .004, stair.entry, floorY(n) + .001, middle, -Math.PI / 2, n % 3))
      const hang = (name: string, y: number, finishes: Record<string, PhotoFinish> = {}, doc = 'home-walls') => {
        const made = tag(new T.Group(), doc)
        if (!b1Part(made, name)) return
        photoParts(made, finishes)
        made.position.y = y
        if (name === 'landing-pipes') paint(made, { picture: 'stairpipe', span: .7, mix: .85 }, m => /pipe-(paint|iron)/.test(m))
        if (name === 'landing-frame') paint(made, { picture: 'layerpaint', span: .75, mix: .45 }, m => m === 'frame-paint')
        storey.add(made)
      }
      hang('landing-pipes', ceiling, { ...stairFinishes, 'pipe-paint': ['rusty_metal_02', n % 3 ? '#686f74' : '#5f6f68', .9, .06] })
      hang('landing-wiring', ceiling, { ...stairFinishes, ...wireFinishes })
      // These two are built from the floor up.
      hang('landing-frame', floorY(n), {}, 'home-doorframe')
      hang('landing-window', floorY(n), {}, 'room-window')
    }
    g.add(hideFromBake(storey))
  }
}
