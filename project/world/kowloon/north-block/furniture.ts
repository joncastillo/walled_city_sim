import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { tier } from '../../../../engine/quality'
import { lampPost } from '../../../components/street/lamp-post'
import { bicycle, bicycleLoad } from '../../../components/street/bicycle'
import { motorbike } from '../../../components/vehicles/motorbike'
import { tag } from '../../../../engine/tag'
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
    // A galvanised bin: tapered drum with rolled beads, a domed lid with its knob and a drop handle each side.
    const turned = (profile: number[][]) => {
      const m = new T.Mesh(new T.LatheGeometry(profile.map(([r, y]) => new T.Vector2(r, y)), 24), zinc)
      m.position.set(x, .09, .85)
      root.add(m)
    }
    turned([[0, 0], [.205, 0], [.212, .02], [.205, .035], [.222, .22], [.232, .235], [.224, .25], [.24, .45], [.25, .465], [.242, .48], [.255, .65], [.268, .665], [.255, .68]])
    turned([[.27, .665], [.272, .695], [.25, .71], [.19, .745], [.09, .772], [0, .778]])
    rod(root, [x, .86, .85], [x, .895, .85], .014, iron, 8)
    rod(root, [x - .05, .9, .85], [x + .05, .9, .85], .012, iron, 8)
    for (const s of [-1, 1]) {
      const grip = new T.Mesh(new T.TorusGeometry(.06, .009, 6, 16, Math.PI), iron)
      grip.position.set(x + s * .26, .62, .85)
      grip.rotation.set(0, Math.PI / 2, Math.PI)
      root.add(grip)
    }
    const shade = contactShadow(.68, .68)
    shade.position.set(x, .094, .85)
    root.add(shade)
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
  for (const [i, [x, color]] of ([[-27, '#7d1f1c'], [-42.5, '#1d2c3f']] as [number, string][]).entries()) {
    if ((low && i) || !clear(x)) continue
    const bike = tag(motorbike(color, !i, i ? 'BD 7316' : 'AM 2740'), 'ttt-motorbike')
    bike.position.set(x, .09, .8)
    bike.rotation.y = i ? .08 : -.1
    const shade = contactShadow(2, .6)
    shade.position.set(x, .094, .8)
    shade.rotation.z = bike.rotation.y
    root.add(shade, bike)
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

