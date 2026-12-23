import * as T from 'three'
import { box, rod } from '../../../engine/objects'
import { tier } from '../../../engine/quality'
import { lampPost } from '../../../components/street/lamp-post'
import { bicycle, bicycleLoad } from '../../../components/street/bicycle'
import { contactShadow } from '../../../components/vehicles/contact-shadow'
import { paintedPaving } from '../../../materials/street'
import { shops } from './shops'

// Street furniture along Tung Tau Tsuen Road (Q10): a granite kerb, gully gratings in the gutter, road lamps, parked
// bicycles against the frontage and lidded refuse bins. Placement is inferred; period photos show the kinds, not the spots.
const low = tier === 'low'
type Blocker = { x: number, z: number, hw: number, hd: number }

export function furniture(scene: T.Scene) {
  const root = new T.Group()
  root.name = 'street-furniture'
  const blockers: Blocker[] = scene.userData.blockers ?? (scene.userData.blockers = [])
  const stone = new T.MeshStandardMaterial({ color: '#6f6b64', roughness: .8 })
  const iron = new T.MeshStandardMaterial({ color: '#232422', roughness: .55, metalness: .5 })
  const zinc = new T.MeshStandardMaterial({ color: '#7d8380', roughness: .5, metalness: .6 })
  // Kerb stones in 1.5 m lengths with a dark joint between them, over the visible part of the street.
  const run = low ? 30 : 60
  for (let x = -run; x < run; x += 1.5) box(root, [x + .75, .03, -2.66], [1.47, .15, .14], stone)
  // Apron slabs between the pavement and the frontage, just under the shop floors, so no dark slot shows at the wall
  // foot. Alley B's mouth is left to the lane floor.
  const apron = paintedPaving()
  apron.color.set('#77736c')
  for (const side of [-1, 1]) box(root, [side * (run / 2 + .8), -.03, 1.55], [run - 1.6, .05, .72], apron)
  // Gully gratings every 9 m.
  for (let x = -40; x <= 40; x += low ? 18 : 9) {
    box(root, [x + 2, -.036, -2.93], [.55, .008, .32], iron)
    for (let i = -2; i <= 2; i++) box(root, [x + 2 + i * .1, -.028, -2.93], [.035, .008, .26], zinc)
  }
  const clear = (x: number, gap = 2.6) => Math.abs(x) > 3.2 && shops.every(s => Math.abs(x - s.x) > (s.kind === 'dentist' ? Math.max(gap, 6) : gap))
  for (const x of low ? [-19, 22] : [-33, -19, 22, 36]) {
    const lamp = lampPost(1.6, 6.4)
    lamp.position.set(x, .09, -2.4)
    lamp.rotation.y = Math.PI
    root.add(lamp)
    blockers.push({ x, z: -2.4, hw: .12, hd: .12 })
  }
  const bikes: [number, string, boolean][] = [[-20.5, '#2d2f31', false], [-12.2, '#5d2723', true], [14.8, '#22382f', false], [30, '#2d2f31', true]]
  for (const [i, [x, color, through]] of bikes.entries()) {
    if ((low && i % 2) || !clear(x)) continue
    // Working bicycles: a boxed delivery one, one carrying a gas cylinder, two left bare.
    const bike = bicycleLoad(bicycle(color, through), (['box', 'none', 'cylinder', 'none'] as const)[i])
    const shade = contactShadow(1.85, .4)
    shade.position.set(x, .094, .86)
    root.add(shade)
    bike.position.set(x, .09, .86)
    bike.rotation.set(.09, i % 2 ? .04 : -.05, 0)
    root.add(bike)
    blockers.push({ x, z: .9, hw: .9, hd: .3 })
  }
  for (const x of [-29, -5.2, 16.6]) {
    if (!clear(x, 2.4)) continue
    rod(root, [x, .09, .85], [x, .74, .85], .24, zinc, 14)
    rod(root, [x, .74, .85], [x, .79, .85], .265, iron, 14)
    rod(root, [x, .79, .85], [x, .84, .85], .05, iron, 8)
    blockers.push({ x, z: .85, hw: .27, hd: .27 })
  }
  // Franchised bus stop: a pole with a route flag and a timetable case (lettering is fictional).
  if (!low) {
    const x = -10.4
    rod(root, [x, .09, -2.3], [x, 2.0, -2.3], .035, zinc, 8)
    const flag = new T.Mesh(new T.BoxGeometry(.5, .62, .04), [iron, iron, iron, iron, sign(), sign()])
    flag.position.set(x, 2.3, -2.3)
    root.add(flag)
    box(root, [x, 1.35, -2.3], [.3, .4, .07], iron)
    box(root, [x, 1.35, -2.34], [.25, .34, .005], new T.MeshStandardMaterial({ color: '#d9d3bf', roughness: .9 }))
    blockers.push({ x, z: -2.3, hw: .1, hd: .1 })
  }
  for (const [i, [x, color]] of ([[-27, '#7d1f1c'], [9.2, '#1d2c3f']] as [number, string][]).entries()) {
    if ((low && i) || !clear(x)) continue
    const bike = motorbike(color)
    bike.position.set(x, .09, .8)
    bike.rotation.y = i ? .08 : -.1
    root.add(bike)
    blockers.push({ x, z: .85, hw: .95, hd: .32 })
  }
  scene.add(root)
  return root
}

function sign() {
  const c = document.createElement('canvas')
  c.width = 128; c.height = 160
  const g = c.getContext('2d')!
  g.fillStyle = '#e8e2cf'; g.fillRect(0, 0, 128, 160)
  g.fillStyle = '#a8231d'; g.fillRect(0, 0, 128, 48)
  g.fillStyle = '#f4efdf'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'
  g.fillText('巴士站', 64, 35)
  g.fillStyle = '#1c1c1a'; g.font = 'bold 56px sans-serif'
  g.fillText('11', 64, 110)
  g.font = '18px sans-serif'; g.fillText('BUS STOP', 64, 145)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  return new T.MeshStandardMaterial({ map, roughness: .6 })
}

// A small step-through motorbike of the period, facing +X with its origin on the ground.
export function motorbike(color: string) {
  const g = new T.Group()
  const paint = new T.MeshStandardMaterial({ color, roughness: .35, metalness: .3 })
  const rubber = new T.MeshStandardMaterial({ color: '#161616', roughness: .9 })
  const chrome = new T.MeshStandardMaterial({ color: '#b9bcbc', roughness: .28, metalness: .85 })
  const seat = new T.MeshStandardMaterial({ color: '#1f1c1a', roughness: .6 })
  const round = (geo: T.BufferGeometry, m: T.Material, x: number, y: number, z = 0) => {
    const mesh = new T.Mesh(geo, m)
    mesh.position.set(x, y, z)
    g.add(mesh)
    return mesh
  }
  for (const x of [-.6, .62]) {
    round(new T.TorusGeometry(.23, .055, 8, 24), rubber, x, .285)
    round(new T.TorusGeometry(.17, .012, 6, 24), chrome, x, .285)
    for (let i = 0; i < 6; i++) rod(g, [x - .17 * Math.cos(i * Math.PI / 6), .285 - .17 * Math.sin(i * Math.PI / 6), 0], [x + .17 * Math.cos(i * Math.PI / 6), .285 + .17 * Math.sin(i * Math.PI / 6), 0], .006, chrome, 4)
    // Mudguard over the top of each wheel.
    round(new T.TorusGeometry(.31, .028, 6, 16, Math.PI * .62), paint, x, .285).rotation.z = Math.PI * .19
  }
  for (const s of [-.07, .07]) rod(g, [.62, .285, s], [.45, .88, s], .022, chrome, 8)
  round(new T.SphereGeometry(.1, 14, 10), paint, .46, .9).scale.set(1.1, .9, 1)
  round(new T.CircleGeometry(.065, 14), chrome, .575, .9).rotation.y = Math.PI / 2
  rod(g, [.4, .97, -.3], [.4, .97, .3], .016, chrome, 8)
  for (const s of [-.3, .3]) rod(g, [.4, .97, s], [.4, .97, s * .72], .024, rubber, 8)
  rod(g, [.45, .82, 0], [.14, .36, 0], .055, paint, 10)
  // Leg shield, side panel under the seat and a foot board close the step-through body.
  round(new T.BoxGeometry(.05, .46, .3), paint, .34, .56).rotation.z = -.59
  round(new T.BoxGeometry(.34, .2, .17), paint, -.34, .45)
  round(new T.BoxGeometry(.36, .04, .24), rubber, .08, .23)
  round(new T.BoxGeometry(.3, .2, .2), chrome, .02, .32)
  round(new T.CapsuleGeometry(.13, .32, 4, 12), paint, -.3, .55).rotation.z = Math.PI / 2
  round(new T.CapsuleGeometry(.07, .46, 4, 10), seat, -.26, .71).rotation.z = Math.PI / 2
  rod(g, [-.55, .72, 0], [-.82, .7, 0], .018, chrome, 8)
  rod(g, [.02, .24, .12], [-.8, .24, .12], .035, chrome, 10)
  round(new T.BoxGeometry(.05, .07, .09), new T.MeshStandardMaterial({ color: '#8c1c14', roughness: .3 }), -.86, .6)
  rod(g, [-.2, .3, .02], [-.26, 0, .2], .012, chrome, 6)
  return g
}
