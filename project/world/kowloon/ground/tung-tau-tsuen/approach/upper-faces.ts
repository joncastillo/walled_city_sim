import { westLaneCages } from './west-lane-cages'
import { about, tag } from '../../../../../../engine/tag'
import * as T from 'three'
import { box, glow } from '../../../../../../engine/objects'
import { windowPane } from '../../../../../components/architecture/window-pane'
import { weatherFace, type Sill } from './weathered-face'
import { upperExtras } from './passage-extras'
import { passageRiser } from './riser'
import { passageLedge } from './ledge'
import { gateHalfWidth as half } from '../shops/plan'
import { windowFittings } from './window-fittings'

function pane(g: T.Group, x: number, y: number, z: number, s: number, width: number, height: number, seed: number, on: boolean) {
  const mesh = windowPane(width, height, seed + 16, on)
  mesh.position.set(x, y, z)
  mesh.rotation.y = -s * Math.PI/2
  g.add(mesh)
}

// Ten to fourteen floors with the ground floor, different from one run and side to the next.
const storeysOf = (run: number, s: number) => 9 + ((run * 2 + s + 3) % 5)
// Where each side's building tops out, and how far from the middle of the passage it reaches.
export const passageTop = (run: number, s: number) => 2.6 + storeysOf(run, s) * 2.7
export const passageReach = half + 3.5

export function upperFaces(g: T.Group, length: number, run: number, wall: T.Material, iron: T.Material) {
  const count = Math.ceil(length / 3.5)
  const width = length / count
  // The rooms behind the passage wall stop 15 mm short of the junction.
  if (run === 1) westLaneCages(g, -half - 1.83, -.015)
  const lit = glow('#7a9282', .61)
  for (const s of [-1, 1]) {
    const x = s * half
    const storeys = storeysOf(run, s)
    const height = storeys * 2.7
    about(g, 'road-passage-upper-walls', () => { box(g, [x+s*.08, 2.6+height/2, -length/2], [.16, height, length], wall)
    // Rooms behind this wall show above the lower shops when seen from the road.
    box(g, [x+s*1.83, 3.2+height/2, -length/2], [3.34, height-1.24, length-.03], wall) })
    const age = new T.Group(), sills: Sill[] = []
    age.position.set(x, 0, -length/2)
    age.rotation.y = -s * Math.PI/2
    for (let i=0; i<count; i++) for (let floor=0; floor<storeys; floor++)
      sills.push({ u: s*(-(i+.5)*width+length/2), y: 3.36+floor*2.7, width: 1.36 })
    weatherFace(age, length, height+2.6, 2.7, sills, run*10+s+1)
    g.add(tag(age, 'road-passage-upper-walls'))
    about(g, 'road-passage-upper-walls', () => upperExtras(g, s, count, width, run))
    for (let i=0; i<count; i++) {
      const z = -(i+.5)*width
      about(g, 'road-passage-ledge', () => { const lip = .23 + ((run+i+s)%3)*.11
      passageLedge(g, x, s, z, lip, width, wall, run * 40 + i * 2 + (s + 1) / 2) })
      for (let floor=0; floor<4; floor++) {
        const y = 3.45+floor*2.7
        const finish = (floor*3+run+i+s)%9 === 0 ? lit : '#1b2828'
        about(g, 'road-passage-windows', () => { box(g, [x-s*.029,y+.61,z], [.058,1.22,1.32], finish)
        box(g, [x-s*.097,y-.048,z], [.194,.096,1.44], wall)
        box(g, [x-s*.076,y+.86,z], [.036,.037,1.32], iron)
        box(g, [x-s*.076,y+.61,z], [.035,1.22,.04], iron)
        pane(g, x-s*.0595, y+.61, z, s, 1.32, 1.22, floor*3+run*5+i+s, finish === lit)
        const fit = windowFittings(g, 1.32, 1.22, floor*29+run*11+i*7+s+2)
        fit.position.set(x-s*.07, y+.61, z)
        fit.rotation.y = -s*Math.PI/2 })
      }
      // Higher floors need only a dark pane and a sill.
      for (let floor=4; floor<storeys; floor++) {
        const y = 3.45+floor*2.7
        about(g, 'road-passage-windows', () => { box(g, [x-s*.012,y+.61,z], [.024,1.14,1.24], '#1b2828')
        box(g, [x-s*.05,y,z], [.1,.08,1.36], wall)
        pane(g, x-s*.0255, y+.61, z, s, 1.24, 1.14, floor*5+run*3+i*2+s, false) })
      }
      about(g, 'road-passage-riser', () => { passageRiser(g, x, s, z-.84, height+2.6, iron, run*40+i*2+(s+1)/2) })
    }
  }
  // Slab edges stand out at every upper floor.
  for (const s of [-1, 1]) for (let floor=1; floor<9 + ((run*2+s+3)%5); floor++)
    about(g, 'road-passage-upper-walls', () => { box(g, [s*(half-.045), 2.84+floor*2.7, -length/2], [.09, .11, length-.04], '#8f887a') })
  for (let z=-1.1; z>-length; z-=3.45)
    about(g, 'road-passage-crossbar', () => { box(g,[0,2.524,z],[half*2,.056,.058],iron) })
}
