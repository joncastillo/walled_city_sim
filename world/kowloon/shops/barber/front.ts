// The salon's street face in the cross lane, after City of Darkness p. 180: white tile beside a narrow door with its
// leaf swung in, a red, white and blue pole, an air conditioner and a tube over the door and a folding gate stacked
// aside. The frame sits on the lane edge: x = minus the distance from the alley corner, +z into the lot.
import * as T from 'three'
import { box, rod } from '../../../../engine/objects'
import { about } from '../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { hungTube } from '../../../../components/household/hung-tube'
import { doorAircon } from '../../studies/hairdresser/aircon'
import { layout } from '../../studies/hairdresser/layout'
import { tiles } from '../../studies/hairdresser/tiles'
import { salonRoom as plan } from './plan'
import { prop } from './props'
import { paint, render } from './room-shell'

// The salon's name in red down a cream board on the tiled pier. The name is fictional.
export function nameBoard() {
  const map = canvasMap(128, 512, c => {
    c.fillStyle = '#e8d9a8'
    c.fillRect(0, 0, 128, 512)
    c.strokeStyle = '#8a2016'
    c.lineWidth = 7
    c.strokeRect(8, 8, 112, 496)
    c.fillStyle = '#a3241a'
    c.font = 'bold 92px "Noto Serif TC", "Microsoft JhengHei", serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    for (const [k, word] of [...'\u{6c38}\u{5b89}\u{9aee}\u{5eca}'].entries()) c.fillText(word, 64, 78 + k * 119)
  })
  return new T.Mesh(new T.PlaneGeometry(.22, .86), new T.MeshStandardMaterial({ map, roughness: .5 }))
}

const poleColours = ['#ff5a4a', '#f4f0e4', '#5a86ff'].map(c => new T.Color(c))

// Turns the pole's glass stripes (and its round red caps) about the pole's own axis.
function revolving(pole: T.Object3D) {
  const turning: T.Mesh[] = [], bounds = new T.Box3()
  pole.traverse(o => {
    if (!(o instanceof T.Mesh) || !['barber-white', 'barber-red', 'barber-blue'].includes((o.material as T.Material).name)) return
    o.geometry.computeBoundingBox()
    bounds.union(o.geometry.boundingBox!)
    turning.push(o)
  })
  const axis = bounds.getCenter(new T.Vector3())
  for (const mesh of turning) {
    mesh.geometry = mesh.geometry.clone().translate(-axis.x, 0, -axis.z)
    mesh.geometry.userData.live = true // Keeps it out of the still batches.
    mesh.position.add(new T.Vector3(axis.x, 0, axis.z))
  }
  return (time: number) => { for (const mesh of turning) mesh.rotation.y = (time * 1.1) % (Math.PI * 2) }
}

export function salonFront(length: number, low: boolean) {
  const g = new T.Group()
  const outer = render(), wall = paint()
  const { from, to, high } = plan.door
  const span = (d0: number, d1: number, y0: number, y1: number) => {
    box(g, [-(d0 + d1) / 2, (y0 + y1) / 2, .07], [d1 - d0, y1 - y0, .14], outer)
    const end = Math.min(d1, 2.72), wide = end - d0, top = Math.min(y1, 2.675)
    if (wide <= 0) return
    if (y0 < 1) box(g, [-(d0 + end) / 2, (y0 + Math.min(top, 1)) / 2, .15], [wide, Math.min(top, 1) - y0, .02], tiles(wide, 1))
    if (top > 1) box(g, [-(d0 + end) / 2, (Math.max(y0, 1) + top) / 2, .15], [wide, top - Math.max(y0, 1), .02], wall)
  }
  about(g, 'shop-salon-walls', () => {
    span(0, from, 0, 3)
    span(from, to, high, 3)
    span(to, length, 0, 3)
    // White square tile on the pier left of the door.
    box(g, [-(from - .03) / 2, 1.2, -.006], [from - .03, 2.4, .012], tiles(from - .03, 2.4))
  })
  about(g, 'shop-salon-front', () => {
    // A painted timber frame, with a stop bead round its inner side.
    const frame = painted('teal', '#8f9a8a')
    for (const d of [from, to]) box(g, [-d, high / 2, .065], [.06, high, .19], frame)
    box(g, [-(from + to) / 2, high + .025, .065], [to - from + .06, .07, .19], frame)
    for (const d of [from + .038, to - .038]) box(g, [-d, high / 2, .12], [.018, high - .02, .03], frame)
    box(g, [-(from + to) / 2, high - .02, .12], [to - from - .06, .018, .03], frame)
    box(g, [-(from + to) / 2, -.005, .03], [to - from, .03, .24], '#8b8a80')
    // The leaf stands open, hinged on the far jamb and swung in beside the waiting chairs, clear of the way in.
    prop(g, 'doorleaf', -(to - .045), .012, .16, -Math.PI / 2)
    const board = nameBoard()
    board.position.set(-.25, 1.45, -.016)
    board.rotation.y = Math.PI
    g.add(board)
  })
  const spin = revolving(prop(g, 'pole', -(to + .24), 1.6, -.004, Math.PI, 'barber-pole'))
  // The pole throws its turning colours on the lane and on whoever passes.
  const glow = new T.PointLight('#ff5a4a', 1.3, 2.6, 1.6)
  glow.position.set(-(to + .24), 1.92, -.34)
  if (!low) g.add(glow)
  g.userData.turnPole = (time: number) => {
    spin(time)
    const t = (time * .9) % 3, k = Math.floor(t)
    glow.color.copy(poleColours[k]).lerp(poleColours[(k + 1) % 3], T.MathUtils.smoothstep(t - k, .55, 1))
  }
  prop(g, 'gate', -(to + .72), .01, -.004, Math.PI, 'shop-salon-front')
  // The window unit over the door, set above the tube: rusty case, louvred front and a drain run down the wall.
  about(g, 'shop-aircon', () => {
    const d = (from + to) / 2 - .06
    box(g, [-d, 2.52, -.08], [.62, .4, .18], '#7d776a')
    box(g, [-d, 2.52, -.172], [.56, .34, .012], '#3a3128')
    for (let k = 0; k < 7; k++) box(g, [-d, 2.4 + k * .04, -.182], [.52, .012, .012], '#a39a84')
    box(g, [-d, 2.305, -.085], [.68, .03, .22], '#4b443a')
    rod(g, [-d + .26, 2.3, -.11], [-d + .26, 2.27, -.02], .011, '#b9b5a4')
    rod(g, [-d + .26, 2.27, -.02], [-(from - .06), 2.26, -.02], .011, '#b9b5a4')
    rod(g, [-(from - .06), 2.26, -.02], [-(from - .06), .05, -.02], .011, '#b9b5a4')
  })
  // Its inner case hangs over the doorway (study-9), on the room side of the face.
  about(g, 'shop-aircon', () => {
    const unit = new T.Group()
    unit.position.set(-(from + to) / 2 - (layout.entryStart + layout.entryEnd) / 2, -.04, .02)
    unit.rotation.y = Math.PI / 2
    doorAircon(unit, 0)
    g.add(unit)
  })
  about(g, 'shop-tube-light', () => {
    // Fixed directly over the doorway, on the head of the frame.
    const tube = hungTube(.9, 1.1, .07)
    tube.position.set(-(from + to) / 2, high + .12, -.07)
    tube.rotation.y = Math.PI / 2
    g.add(tube)
  })
  if (!low) { // The tube's light on the step and the pole.
    const light = new T.PointLight('#e9f1ff', 1.6, 4.5, 1.6)
    light.position.set(-(from + to) / 2, high + .03, -.3)
    g.add(light)
  }
  return g
}
