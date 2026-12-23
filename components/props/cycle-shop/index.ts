import * as T from 'three'
import { box, rod, paint } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { aged } from '../../../materials/oxidation'
import { toolSteel, wrench } from '../workshop-goods'

const steel = '#8d8a80', rubber = '#1e1f1d', oil = '#2b2a27'

// A paper price tag on a string. Faces +Z. Origin at the string knot.
export function priceTag(price: string) {
  const g = new T.Group()
  const face = canvasMap(128, 80, c => {
    c.fillStyle = '#e9dfc4'
    c.fillRect(0, 0, 128, 80)
    c.strokeStyle = '#b53a2a'
    c.lineWidth = 4
    c.strokeRect(4, 4, 120, 72)
    c.fillStyle = '#a2271c'
    c.font = 'bold 22px sans-serif'
    c.textAlign = 'center'
    c.fillText('HK$', 64, 28)
    c.font = 'bold 36px sans-serif'
    c.fillText(price, 64, 66)
  })
  const card = new T.Mesh(new T.PlaneGeometry(.1, .062), new T.MeshLambertMaterial({ map: face, side: T.DoubleSide }))
  card.position.y = -.055
  g.add(card)
  rod(g, [0, 0, 0], [0, -.025, 0], .002, '#d8d0b8', 4)
  return g
}

// Open-ended spanner lying flat, pointing along +X. Length about 0.2 m.
export function spanner(length = .2) {
  const g = wrench(length)
  g.position.y = 0
  return g
}

// A flat, deflated tyre lying on the floor with the tube spilling out of it.
export function flatTyre() {
  const g = new T.Group()
  const tyre = new T.Mesh(new T.TorusGeometry(.31, .02, 8, 40), paint(rubber))
  tyre.rotation.x = Math.PI / 2
  tyre.scale.z = .45
  tyre.position.y = .009
  g.add(tyre)
  const tube = new T.Mesh(new T.TorusGeometry(.29, .009, 6, 32, Math.PI * 1.3), paint('#2c2c2a'))
  tube.rotation.x = Math.PI / 2
  tube.rotation.z = .8
  tube.position.set(.02, .018, .01)
  g.add(tube)
  rod(g, [.17, .014, .24], [.26, .012, .33], .012, '#b9b5a8', 6)
  return g
}

// Floor pump: barrel, base, T handle and hose. Standing, origin at the floor.
export function floorPump(color = '#a6342a') {
  const g = new T.Group()
  box(g, [0, .008, 0], [.2, .016, .09], paint(oil))
  rod(g, [0, .016, 0], [0, .56, 0], .03, color)
  rod(g, [0, .56, 0], [0, .86, 0], .009, steel)
  box(g, [0, .87, 0], [.026, .026, .2], paint('#2b2118'))
  const hose = [[.02, .4, .015], [.14, .26, .03], [.22, .06, .06]] as [number, number, number][]
  for (let i = 0; i < 2; i++) rod(g, hose[i], hose[i + 1], .006, '#242220', 5)
  return g
}

// A frame-mounted hand pump with a rubber head, 0.45 m long along X.
export function handPump() {
  const g = new T.Group(), barrel = toolSteel('#9d9a8e')
  rod(g, [-.22, 0, 0], [.12, 0, 0], .014, barrel, 16)
  rod(g, [.12, 0, 0], [.2, 0, 0], .0075, barrel, 12)
  for (const x of [-.19, -.02, .12]) rod(g, [x, 0, 0], [x + .016, 0, 0], .0165, toolSteel('#57554c'), 16)
  rod(g, [-.13, 0, 0], [-.05, 0, 0], .0148, aged('#8a2b22'), 16)
  rod(g, [.2, 0, 0], [.23, 0, 0], .016, rubber)
  rod(g, [-.24, 0, 0], [-.22, 0, 0], .018, rubber)
  return g
}

// A spill of grease and oil on the floor.
export function stain(size: number, y = .004) {
  const map = canvasMap(64, 64, c => {
    const g = c.createRadialGradient(32, 32, 2, 32, 32, 30)
    g.addColorStop(0, '#120f0cd8')
    g.addColorStop(.6, '#1a1612a0')
    g.addColorStop(1, '#1a161200')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 64)
  })
  const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false }))
  m.rotation.x = -Math.PI / 2
  m.position.y = y
  return m
}
