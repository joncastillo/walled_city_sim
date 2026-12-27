import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'

const skins = new Map<string, T.MeshStandardMaterial>()
// Used paint or plastic: scuffs round the body, grime gathered at the foot.
function worn(tone: string, roughness: number, metalness: number) {
  const key = tone + roughness
  let skin = skins.get(key)
  if (skin) return skin
  const map = canvasMap(512, 256, c => {
    let seed = 911
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
    c.fillStyle = tone; c.fillRect(0, 0, 512, 256)
    const grime = c.createLinearGradient(0, 150, 0, 256)
    grime.addColorStop(0, 'rgba(40,28,16,0)'); grime.addColorStop(1, 'rgba(40,28,16,.75)')
    c.fillStyle = grime; c.fillRect(0, 150, 512, 106)
    for (let i = 0; i < 170; i++) {
      c.fillStyle = r() < .4 ? 'rgba(190,180,160,.1)' : 'rgba(45,30,18,.3)'
      c.beginPath(); c.ellipse(r() * 512, r() * 256, 2 + r() * r() * 40, .4 + r() * 1.4, (r() - .5) * .7, 0, 7); c.fill()
    }
  })
  skin = new T.MeshStandardMaterial({ map, roughness, metalness })
  skins.set(key, skin)
  return skin
}

function turned(g: T.Group, profile: [number, number][], material: T.Material) {
  const m = new T.Mesh(new T.LatheGeometry(profile.map(([x, y]) => new T.Vector2(x, y)), 36), material)
  m.castShadow = m.receiveShadow = true
  g.add(m)
}

// An LPG bottle: foot ring, domed shoulder, valve inside an open guard collar.
export function gasCylinder(radius: number, height: number, tone = '#7f8a86') {
  const g = new T.Group(), R = radius, H = height, paint = worn(tone, .5, .35)
  const brass = new T.MeshStandardMaterial({ color: '#8d713a', roughness: .35, metalness: .8 })
  turned(g, [[R * .72, 0], [R * .8, 0], [R * .8, .055], [R * .7, .06]], paint)
  turned(g, [[0, .045], [R * .7, .047], [R * .94, .07], [R, .11], [R, H * .5 - .006], [R * 1.025, H * .5], [R, H * .5 + .006], [R, H - .11], [R * .9, H - .06], [R * .6, H - .025], [0, H - .012]], paint)
  const collar = new T.Mesh(new T.CylinderGeometry(R * .55, R * .55, .085, 28, 1, true, .7, Math.PI * 2 - 1.4), paint.clone())
  collar.material.side = T.DoubleSide
  collar.position.y = H + .005
  g.add(collar)
  turned(g, [[0, H - .02], [.022, H - .012], [.022, H + .025], [.012, H + .03], [.012, H + .045], [0, H + .045]], brass)
  const wheel = new T.Mesh(new T.TorusGeometry(.028, .006, 8, 20), brass)
  wheel.rotation.x = Math.PI / 2
  wheel.position.y = H + .045
  g.add(wheel)
  return g
}

// A blue plastic shipping drum, open and part full of water.
export function waterDrum(radius: number, height: number) {
  const g = new T.Group(), R = radius, H = height, plastic = worn('#2d5180', .38, 0)
  const hoop = (y: number): [number, number][] => [[R, y - .02], [R * 1.045, y - .008], [R * 1.045, y + .008], [R, y + .02]]
  turned(g, [[0, 0], [R * .9, 0], [R * .97, .03], ...hoop(H * .3), ...hoop(H * .7), [R * .97, H - .03], [R * .93, H], [R * .88, H], [R * .88, H - .2]], plastic)
  const water = new T.Mesh(new T.CircleGeometry(R * .882, 36), new T.MeshStandardMaterial({ color: '#1b2826', roughness: .04, metalness: .4 }))
  water.rotation.x = -Math.PI / 2
  water.position.y = H - .12
  g.add(water)
  return g
}

// A barbecue drum oven: hooped steel barrel, lifting lid with a wooden grip, stoking hatch at the foot.
export function drumOven(radius: number, height: number, tone = '#4c4a44') {
  const g = new T.Group(), R = radius, H = height, steel = worn(tone, .55, .55)
  const iron = new T.MeshStandardMaterial({ color: '#232220', roughness: .6, metalness: .6 })
  const hoop = (y: number): [number, number][] => [[R, y - .022], [R * 1.035, y - .008], [R * 1.035, y + .008], [R, y + .022]]
  turned(g, [[0, 0], [R * 1.03, 0], [R * 1.03, .03], [R, .04], ...hoop(H * .38), ...hoop(H * .7), [R, H - .04], [R * 1.05, H - .02], [R * 1.05, H], [R * .96, H]], steel)
  turned(g, [[R * .96, H - .01], [R * .98, H + .012], [R * .5, H + .045], [0, H + .05]], worn('#77746a', .45, .6))
  const add = (geometry: T.BufferGeometry, material: T.Material) => {
    const m = new T.Mesh(geometry, material)
    m.castShadow = true
    g.add(m)
  }
  add(new T.CylinderGeometry(.018, .018, .17, 10).rotateZ(Math.PI / 2).translate(0, H + .1, 0), new T.MeshStandardMaterial({ color: '#7a5130', roughness: .65 }))
  for (const s of [-.07, .07]) add(new T.CylinderGeometry(.007, .007, .06, 8).translate(s, H + .07, 0), iron)
  // The hatch faces +z, with its frame, latch and the glow through its vent slots.
  add(new T.BoxGeometry(.24, .18, .03).translate(0, .17, R - .004), iron)
  add(new T.BoxGeometry(.2, .14, .012).translate(0, .17, R + .014), steel)
  for (const x of [-.05, 0, .05]) add(new T.BoxGeometry(.02, .05, .004).translate(x, .15, R + .021), new T.MeshBasicMaterial({ color: '#d9541a' }))
  add(new T.BoxGeometry(.05, .016, .03).translate(.09, .2, R + .03), iron)
  return g
}

// A rusty red steel drum with raised rims and two rolling hoops, shut with a lid and two bungs.
export function oilDrum(radius: number, height: number, tone = '#5e2019') {
  const g = new T.Group(), R = radius, H = height, steel = worn(tone, .52, .45), rust = worn('#54301c', .85, .2)
  const hoop = (y: number): [number, number][] => [[R, y - .022], [R * 1.055, y - .008], [R * 1.055, y + .008], [R, y + .022]]
  turned(g, [[0, .012], [R * .96, .012], [R * 1.035, 0], [R * 1.04, .022], [R, .034], ...hoop(H * .34), ...hoop(H * .67), [R, H - .034], [R * 1.04, H - .022], [R * 1.035, H]], steel)
  turned(g, [[R * 1.035, H], [R * .97, H], [R * .955, H - .016], [0, H - .016]], rust)
  for (const [x, size] of [[R * .55, .03], [-R * .5, .018]]) {
    const bung = new T.Mesh(new T.CylinderGeometry(size, size, .012, 6), rust)
    bung.position.set(x, H - .009, 0)
    g.add(bung)
  }
  return g
}
