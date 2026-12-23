import * as T from 'three'
import { box, rod, paint } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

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

// Open-ended and ring spanner lying flat, pointing along +X. Length about 0.2 m.
export function spanner(length = .2) {
  const half = length / 2, jaw = new T.Shape()
  // The open jaw at +X, the waisted shank and the ring at -X, as one forging.
  jaw.moveTo(half - .026, .006)
  jaw.quadraticCurveTo(half - .012, .02, half + .008, .015)
  jaw.lineTo(half + .006, .007)
  jaw.lineTo(half - .01, .006)
  jaw.lineTo(half - .01, -.006)
  jaw.lineTo(half + .006, -.007)
  jaw.lineTo(half + .008, -.015)
  jaw.quadraticCurveTo(half - .012, -.02, half - .026, -.006)
  jaw.quadraticCurveTo(0, -.0045, -half + .013, -.0065)
  jaw.absarc(-half, 0, .0145, -.47, .47 - Math.PI * 2, true)
  jaw.quadraticCurveTo(0, .0045, half - .026, .006)
  jaw.holes.push(new T.Path().absarc(-half, 0, .0078, 0, Math.PI * 2, true))
  const g = new T.Group()
  const shape = new T.ExtrudeGeometry(jaw, { depth: .005, bevelThickness: .0015, bevelSize: .0012, bevelSegments: 2 })
  const m = new T.Mesh(shape.rotateX(-Math.PI / 2).translate(0, -.0025, 0), forged)
  m.castShadow = true
  g.add(m)
  return g
}
const forged = new T.MeshStandardMaterial({ color: '#90928f', roughness: .4, metalness: .8 })

// A flat, deflated tyre lying on the floor with the tube spilling out of it.
export function flatTyre() {
  const g = new T.Group()
  const black = new T.MeshStandardMaterial({ color: '#1a1a1b', roughness: .9 })
  const add = (geometry: T.BufferGeometry, y: number) => {
    const m = new T.Mesh(geometry, black)
    m.rotation.x = Math.PI / 2
    m.position.y = y
    m.castShadow = m.receiveShadow = true
    g.add(m)
    return m
  }
  add(new T.TorusGeometry(.31, .024, 10, 64), .012).scale.z = .5
  // Tread blocks round the crown, and the raised bead lines beside them.
  const block = new T.BoxGeometry(.012, .012, .005)
  for (let i = 0; i < 90; i++) {
    const a = i / 90 * Math.PI * 2, m = new T.Mesh(block, black)
    m.position.set(Math.cos(a) * (.31 + (i % 2 ? .007 : -.007)), .025, Math.sin(a) * (.31 + (i % 2 ? .007 : -.007)))
    m.rotation.y = -a + (i % 2 ? .5 : -.5)
    g.add(m)
  }
  add(new T.TorusGeometry(.291, .004, 6, 64), .018)
  const tube = add(new T.TorusGeometry(.28, .01, 8, 48, Math.PI * 1.3), .012)
  tube.rotation.z = .8
  tube.position.x = .03
  rod(g, [.17, .014, .24], [.2, .012, .29], .004, '#b9b5a8', 8)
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
  const g = new T.Group()
  rod(g, [-.22, 0, 0], [.2, 0, 0], .012, '#bfb9a6')
  rod(g, [.2, 0, 0], [.23, 0, 0], .016, '#1e1f1d')
  rod(g, [-.24, 0, 0], [-.22, 0, 0], .018, '#1e1f1d')
  rod(g, [-.262, 0, 0], [-.24, 0, 0], .006, '#bfb9a6')
  rod(g, [-.27, 0, -.035], [-.27, 0, .035], .012, '#2b2118')
  // Two spring clips that hold it to the wall.
  for (const x of [-.14, .13]) {
    const clip = new T.Mesh(new T.TorusGeometry(.015, .004, 6, 16), paint('#1e1f1d'))
    clip.rotation.y = Math.PI / 2
    clip.position.x = x
    g.add(clip)
  }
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
