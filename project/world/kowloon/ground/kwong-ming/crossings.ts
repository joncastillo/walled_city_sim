import { bareBulb } from '../../../../components/electrical/bare-bulb'
import { floorY, lot } from '../../buildings/kwong-wing/site'
import { tag } from '../../../../../engine/tag'
import { residentialFront } from './residential-front'
import { standpipe } from './standpipe'
import * as T from 'three'
import { box, glow, light, random, rod, wire } from '../../../../../engine/objects'
import { passageWalls } from './passage-walls'
import { painted } from '../../../../materials/painted'
import { rubbishPile } from '../../../../components/props/rubbish'
import { concreteFloor } from '../../../../materials/concrete'
import { crossings, halfWidth, laneStart, wallDepth } from '../../survey/map'
import { align, slope } from '../../survey/south'
import { soffit } from './arrival-ceiling'
import { endWallWear } from './wall-wear'
import { passageTurn } from '../south/walk/passage-turn'
import { outdoor } from '../south/walk'
import { cycleShop } from '../../shops/bicycle'
import { bikeShop, passageTips, street } from '../south/walk/plan'

export function junctions(shell: T.Group, scene: T.Scene, wall: T.Material) {
  const floor = concreteFloor()
  floor.color.set('#87847e')
  for (const { at, west, east } of crossings) {
    const south = at.z === laneStart
    const sign = south ? 1 : -1
    const far = at.z + sign * halfWidth
    const right = south ? street.west : east
    const left = west
    const straight = south ? 1.5 : right
    const mid = (straight + left) / 2
    const arrival = new T.Group()
    if (south) {
      // Slide each cross section along z, keeping the junction edge fixed.
      arrival.matrixAutoUpdate = false
      arrival.matrix.makeTranslation(0,0,-straight*slope)
      arrival.matrix.elements[2] = slope
      shell.add(arrival)
    }
    // The arrival passage wears its own stained walls and littered wet floor.
    const skin = south ? painted('grimycream', '#d4cab4', 3.2) : wall
    const slab = box(shell, [mid, -0.04, at.z], [straight - left, 0.08, 2 * halfWidth], south ? painted('lanefloor', '#9a948a', 2.1) : floor)
    const uv = slab.geometry.attributes.uv
    tag(slab, south ? 'lane-arrival-floor' : 'lane-side-floor')
    if (!south) for (let i = 0; i < uv.count; i++)
      uv.setXY(i, uv.getX(i)*(right-left)/3, uv.getY(i)*2*halfWidth/3)
    if (south) {
      tag(box(shell, [mid, 3.25, at.z], [straight-left,.14,2*halfWidth],wall),'lane-arrival-ceiling')
      const x = (straight+right)/2
      tag(box(arrival,[x,-.04,at.z],[right-straight,.08,2*halfWidth],slab.material),'lane-arrival-floor')
      tag(box(arrival,[x,3.25,at.z],[right-straight,.14,2*halfWidth],wall),'lane-arrival-ceiling')
      passageTurn(shell,slab.material,skin)
      // The sheared group slides these along with the slab above them.
      const bare = soffit(straight, right, at.z, halfWidth)
      bare.traverse(o => { o.userData.doc = 'lane-arrival-ceiling' })
      arrival.add(bare)
    }
    const wallId = south ? 'lane-arrival-wall' : 'lane-side-wall'
    for (const end of [left, right]) {
      const s = Math.sign(end)
      const reach = Math.abs(end)
      const parent = south && s > 0 ? arrival : shell
      if (reach > 1.5) {
        const z = at.z - sign * (halfWidth + wallDepth / 2)
        // The north return runs below flat 1A. Stop at the soffit and
        // butt against its existing street frontage.
        const top = !south && s < 0 ? floorY(1) - .2 : 3.2
        const side = (a: number, b: number, base = 0) => tag(box(parent, [(a + b) / 2, (base + top) / 2, z], [Math.abs(b - a), top - base, wallDepth], skin), wallId)
        if (south && s > 0) {
          // The cycle shop opens through this wall.
          side(1.5, bikeShop.west)
          side(bikeShop.west, bikeShop.east, 2.5)
          side(bikeShop.east, 7.4)
          side(7.4, 8.54, 2.35)
          side(8.54, reach)
          cycleShop(arrival, scene)
        } else if (south) {
          side(-1.5, -4.28)
          side(-4.28, end, 2.35)
        } else side(s < 0 ? lot.east : s * 1.5, end)
        if (s > 0) residentialFront(parent, 2.07, reach, far, false, painted('grimycream', '#a8a08a', 2.3))
        // The south corner pipe stands hard in the angle, clear of the well-water warning.
      const corner = s * (south && s > 0 ? 1.93 : 1.65)
      tag(rod(parent, [corner, 0, far], [corner, 3.2, far], 0.068, '#524433'), 'pipe')
      }
      // The west lanes need their outer wall too. The east ends have house fronts there.
      if (s < 0) {
        if (south) {
          const near = -2.1
          tag(box(shell, [(end + near) / 2, 1.6, at.z + halfWidth + wallDepth / 2], [near - end, 3.2, wallDepth], skin), wallId)
        } else {
          // Recess the original stack behind the narrow northern return.
          tag(box(shell, [-3.68,1.55,-20.47], [3.64,3.1,.2], skin), wallId)
          tag(box(shell, [-1.68,1.55,-19.23], [.36,3.1,.2], skin), wallId)
          tag(box(shell, [-3.68,-.04,-19.85], [3.64,.08,1.44], floor), 'lane-side-floor')
        }
      }
      if (!south && s > 0) {
        const a = at.z - halfWidth, b = at.z + halfWidth
        const cap = tag(box(shell, [end + s * 0.07, 1.6, (a + b) / 2], [0.14, 3.2, b - a], skin), wallId)
        endWallWear(cap)
      }
    }
    if (south) {
      const litter = random(512)
      for (const tip of passageTips) {
        const pile = rubbishPile(tip.length, tip.depth, litter, tip.refuse)
        pile.position.set(tip.x, 0, at.z + tip.side * halfWidth)
        pile.rotation.y = tip.side * Math.PI / 2
        arrival.add(tag(pile, 'lane-rubbish-' + tip.refuse))
      }
      passageWalls(arrival)
      standpipe(shell, far, scene)
      // A single weak bulb over the taps. Its position is inferred.
      const bulb: [number, number, number] = [.05, 2.42, far - .3]
      const lamp = shell.children.length
      // Twisted twin flex from the slab, fixed with a ceiling rose.
      const drop: [number, number, number][] = [[bulb[0] + .1, 3.19, far - .03], [bulb[0] + .02, 2.9, far - .22], [bulb[0], bulb[1] + .012, bulb[2]]]
      for (const turn of [0, Math.PI]) {
        const path = new T.CatmullRomCurve3(drop.map(v => new T.Vector3(...v)))
        wire(shell, Array.from({ length: 61 }, (_, i) => {
          const at = path.getPointAt(i / 60), a = turn + i * .7
          return [at.x + Math.cos(a) * .0042, at.y, at.z + Math.sin(a) * .0042] as [number, number, number]
        }), .0036, '#3a2c22')
      }
      rod(shell, [drop[0][0], 3.175, drop[0][2]], [drop[0][0], 3.2, drop[0][2]], .034, '#cfc6ae', 20)
      bareBulb(shell, bulb)
      for (const part of shell.children.slice(lamp)) tag(part, 'lane-bulb')
      light(scene, [bulb[0], 2.24, bulb[2] - .08], '#ffbe74', 2.1, 3.6)
      const shops = new T.Group()
      const firstLight = scene.children.length
      outdoor(shops, scene)
      align(shops)
      shell.add(shops)
      for (const lamp of scene.children.slice(firstLight)) align(lamp)
    }
  }
}
