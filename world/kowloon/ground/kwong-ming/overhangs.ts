import { tag, about } from '../../../../engine/tag'
import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { couplingAt } from '../../../../components/plumbing/pipe'
import { northEdge, southEdge } from '../../survey/map'
import { skyGaps } from './sky-gaps'

const steel = '#413c35'

function serviceRack(g: T.Group) {
  // Narrow cross rails carry the existing cable and pipe hangers.
  for (let z = 5.5; z > northEdge; z -= 2.5)
    box(g, [0, 3.354, z], [3.08, .088, .066], steel)
  for (let i = 0; couplingAt(i) < 20; i += 2) {
    const z = couplingAt(i) - 12
    if (z > northEdge && z < southEdge)
      box(g, [0, 3.348, z], [3.06, .076, .098], steel)
  }
}

export function overhangs(g: T.Group, concrete: T.Material) {
  about(g, 'lane-service-rack', () => serviceRack(g))
  const lit = '#485553'
  const dark = '#263037'
  for (const [bay, gap] of skyGaps.entries()) {
    const mid = (gap.north + gap.south) / 2
    const span = gap.south - gap.north
    for (const side of [-1, 1]) {
      const x = side < 0 ? gap.west : gap.east
      const depth = 1.65 - Math.abs(x)
      const count = gap.floors[side < 0 ? 0 : 1]
      const height = count * 2.74
      tag(box(g, [x + side*depth/2, 3.415, mid], [depth, .17, span], concrete), 'lane-overhang')
      tag(box(g, [x + side*.112, 3.5 + height/2, mid], [.224, height, span], concrete), 'lane-upper-wall')
      // Return the projecting wall into its neighbour at each change of setback.
      for(const direction of [-1,1]){
        const next=skyGaps[bay+direction]
        const recess=next ? Math.abs(side<0?next.west:next.east)-Math.abs(x) : depth
        if(recess<=.18) continue
        const length=recess-.18
        tag(box(g,[x+side*(.224+length/2),3.5+height/2,mid+direction*(span/2-.054)],
          [length,height-.004,.112],concrete), 'lane-upper-wall')
      }
      const pipeX = x - side*.064
      tag(rod(g, [pipeX, 3.37, mid-span*.39], [pipeX, 3.5+height, mid-span*.39], .049, steel, 7), 'lane-upper-drain')
      // Windows are drawn on the lower eight floors only; above that the lane is black and the walls are plain.
      for (let i = 0; i < Math.min(count, 8); i++) {
        const sill = 4.31 + i * 2.74
        const offset = mid + (bay % 2 ? -.12 : .16)
        const windowX = x - side*.022
        const width = span > 3.5 ? 1.56 : 1.13
        const shade = (i*7 + bay*3 + side + 1) % 11 === 0 ? lit : dark
        tag(box(g, [windowX, sill+.61, offset], [.044, 1.22, width], shade), 'lane-upper-window')
        tag(box(g, [x-side*.084, sill-.036, offset], [.168, .072, width+.14], '#777667'), 'lane-upper-sill')
        tag(box(g, [x-side*.058, sill+.92, offset], [.028, .042, width], steel), 'lane-upper-window')
        const bars = g.children.length
        // Iron grating over every window: two cross bars on top of the uprights.
        for (const dy of [-.2, .2]) box(g, [x-side*.0665, sill+.61+dy, offset], [.027, .03, width+.04], steel)
        for (const dz of [-.25, 0, .25])
          box(g, [x-side*.061, sill+.61, offset+width*dz], [.034, 1.22, .026], steel)
        for (const part of g.children.slice(bars)) tag(part, 'lane-upper-grating')
      }
    }
  }
}
