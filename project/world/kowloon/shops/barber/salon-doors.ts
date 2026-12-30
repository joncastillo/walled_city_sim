// The doors of the salon in Mei's building (study-9: an open leaf with a small red light beside the doorway and the
// window unit over it; City of Darkness p. 180: white tile beside the door and a tube over it). The leaves are the
// barber's, a little narrower. (x, z) is the shop's north-west inside corner.
import * as T from 'three'
import { box, light, random, rod, wire } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { hungTube } from '../../../../components/household/hung-tube'
import { tiles } from '../../studies/hairdresser/tiles'
import { nameBoard } from './front'
import { prop } from './props'
import { doorUnit } from '../../../../components/household/window-aircon'
import { galvanised } from '../../../../components/plumbing/wet-kit'

const doorHead = 2.05 // The building's door head (its rooms/module.ts).
export const salonAirconAlong = 1.55

function leaf(g: T.Group, name: string, x: number, z: number, yaw: number) {
  const made = prop(g, name, x, .012, z, yaw, 'shop-salon-front')
  made.scale.set(.77 / (name === 'salon-entrance' ? .86 : .82), (doorHead - .02) / 2.04, 1)
}

export function salonDoors(g: T.Group, x: number, z: number, width: number) {
  const timber = painted('teal', '#8f9a8a')
  const inside = x + width, face = inside + .15, mid = z + .88
  about(g, 'shop-salon-front', () => {
    // The frame round the street doorway, .8 wide between the walls.
    for (const at of [z + .465, z + 1.295]) box(g, [face - .06, (doorHead + .06) / 2, at], [.15, doorHead + .06, .05], timber)
    box(g, [face - .06, doorHead + .03, mid], [.15, .06, .88], timber)
    // A worn cement threshold, hollowed by feet, and the coir mat customers wipe their shoes on.
    box(g, [face - .02, .012, mid], [.26, .024, .86], '#77736a')
    box(g, [face + .11, .021, mid], [.018, .006, .84], '#9a968a')
    const coir = canvasMap(128, 196, c => {
      const r = random(311)
      c.fillStyle = '#6e5630'
      c.fillRect(0, 0, 128, 196)
      for (let i = 0; i < 5200; i++) { c.fillStyle = ['#8f733f', '#4d3a1f', '#a08750', '#3a2c18'][i % 4]; c.fillRect(r() * 128, r() * 196, 1 + r(), 2 + r() * 4) }
      c.strokeStyle = '#33261a'; c.lineWidth = 9; c.strokeRect(10, 10, 108, 176)
      const worn = c.createRadialGradient(64, 98, 4, 64, 98, 62)
      worn.addColorStop(0, 'rgba(40,32,20,.55)'); worn.addColorStop(1, 'rgba(40,32,20,0)')
      c.fillStyle = worn; c.fillRect(0, 0, 128, 196)
    })
    const mat = new T.Mesh(new T.BoxGeometry(.4, .014, .62), new T.MeshStandardMaterial({ map: coir, bumpMap: coir, bumpScale: 3, roughness: 1 }))
    mat.position.set(face + .33, .008, mid - .03)
    mat.rotation.y = .06
    g.add(mat)
    // White square tile beside the door, and the salon's name on it.
    box(g, [face + .006, 1.06, z + 1.56], [.012, 2.12, .48], tiles(.48, 2.12))
    const board = nameBoard()
    board.position.set(face + .015, 1.42, z + 1.56)
    board.rotation.y = Math.PI / 2
    g.add(board)
  })
  // The small red lamp beside the doorway (study-9): a tin back plate, a ribbed red glass and its flex.
  about(g, 'shop-tube-light', () => {
    const at = z + .4, tin = new T.MeshStandardMaterial({ color: '#8d8a7a', metalness: .6, roughness: .45 })
    box(g, [face + .012, 1.86, at], [.02, .13, .09], tin)
    rod(g, [face + .02, 1.84, at], [face + .075, 1.84, at], .034, tin, 16)
    const glass = new T.Mesh(new T.SphereGeometry(.042, 20, 14), new T.MeshStandardMaterial({ color: '#8a1208', emissive: '#ff2a14', emissiveIntensity: 1.3, roughness: .2 }))
    glass.scale.y = 1.25
    glass.position.set(face + .095, 1.84, at)
    g.add(glass)
    for (let k = -1; k <= 1; k++) {
      const rib = new T.Mesh(new T.TorusGeometry(.042 - Math.abs(k) * .008, .0025, 6, 24), tin)
      rib.rotation.x = Math.PI / 2
      rib.position.set(face + .095, 1.84 + k * .027, at)
      g.add(rib)
    }
    wire(g, [[face + .02, 1.92, at], [face + .014, 2.05, at + .03], [face + .02, 2.14, mid - .4]], .004, '#26201c')
  })
  // The street door stands open, back towards the counter, clear of the way in.
  leaf(g, 'salon-entrance', inside - .01, z + .505, Math.PI)
  // The storage door, shut, with its frame.
  about(g, 'shop-salon-front', () => {
    for (const at of [x + 2.385, x + 3.215]) box(g, [at, (doorHead + .06) / 2, z + 2.55], [.05, doorHead + .06, .13], timber)
    box(g, [x + 2.8, doorHead + .03, z + 2.55], [.88, .06, .13], timber)
  })
  leaf(g, 'storedoor', x + 2.415, z + 2.52, 0)
  // The outer case of the same unit seen inside, above the tiled doorway pier.
  about(g, 'shop-aircon', () => {
    const unit = doorUnit(9)
    const aircon = z + salonAirconAlong
    unit.position.set(face, 2.47, aircon)
    unit.rotation.y = Math.PI / 2
    g.add(unit)
    const pipe = galvanised()
    const drain = aircon + .46
    rod(g, [face + .08, 2.26, aircon + .3], [face + .02, 2.22, drain], .011, pipe)
    rod(g, [face + .02, 2.22, drain], [face + .02, .05, drain], .011, pipe)
  })
  // The tube over the street door, on the head of the frame, and its light on the step.
  about(g, 'shop-tube-light', () => {
    const tube = hungTube(.9, 1.1, .07)
    tube.position.set(face + .07, doorHead + .12, mid)
    g.add(tube)
  })
  light(g, [face + .32, doorHead, mid], '#e9f1ff', 1.5, 3.5)
}
