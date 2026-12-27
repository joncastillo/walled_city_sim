// The salon's street face in the cross lane, after City of Darkness p. 180: white tile beside a narrow door with its
// leaf swung in, a red, white and blue pole, an air conditioner and a tube over the door and a folding gate stacked
// aside. The frame sits on the lane edge: x = minus the distance from the alley corner, +z into the lot.
import * as T from 'three'
import { box, rod } from '../../../../../engine/objects'
import { about } from '../../../../../engine/tag'
import { canvasMap } from '../../../../materials/canvas-map'
import { painted } from '../../../../materials/painted'
import { hungTube } from '../../../../components/household/hung-tube'
import { doorAircon } from '../../studies/hairdresser/aircon'
import { layout } from '../../studies/hairdresser/layout'
import { tiles } from '../../studies/hairdresser/tiles'
import { salonRoom as plan } from './plan'
import { prop } from './props'
import { paint, render } from './room-shell'
import { doorUnit } from '../../../../components/household/window-aircon'
import { galvanised } from '../../../../components/plumbing/wet-kit'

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

// A clear outer glass round the stripes, two iron straps back to the wall and the flex that feeds the motor.
function poleFittings(g: T.Group, pole: T.Object3D) {
  const bounds = new T.Box3()
  pole.updateMatrixWorld(true)
  pole.traverse(o => { if (o instanceof T.Mesh && (o.material as T.Material).name === 'barber-white') bounds.expandByObject(o) })
  if (bounds.isEmpty()) return undefined
  const at = bounds.getCenter(new T.Vector3()), size = bounds.getSize(new T.Vector3()), radius = Math.max(size.x, size.z) / 2
  // Smooth painted stripes over the model's stepped ones, one turn of each colour to a revolution.
  const map = canvasMap(256, 512, c => {
    c.fillStyle = '#f1ece0'
    c.fillRect(0, 0, 256, 512)
    for (let k = -2; k < 9; k++) {
      c.fillStyle = k % 2 ? '#27509c' : '#b3261e'
      const y = k * 64
      c.beginPath()
      c.moveTo(0, y); c.lineTo(256, y + 128); c.lineTo(256, y + 162); c.lineTo(0, y + 34)
      c.fill()
    }
  })
  const skin = new T.Mesh(new T.CylinderGeometry(radius + .0025, radius + .0025, size.y, 32, 1, true),
    new T.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .55, roughness: .4 }))
  skin.geometry.userData.live = true
  skin.position.copy(at)
  g.add(skin)
  const glass = new T.Mesh(new T.CylinderGeometry(radius + .012, radius + .012, size.y + .02, 24, 1, true),
    new T.MeshStandardMaterial({ color: '#c8d4d0', roughness: .08, metalness: .4, transparent: true, opacity: .17, depthWrite: false }))
  glass.position.copy(at)
  g.add(glass)
  for (const y of [bounds.min.y - .035, bounds.max.y + .035]) {
    rod(g, [at.x, y, at.z + radius], [at.x, y, -.004], .012, '#34332f', 8)
    box(g, [at.x, y, -.01], [.09, .05, .012], '#34332f')
    rod(g, [at.x - radius * .7, y - .07, -.006], [at.x, y, at.z + radius + .01], .007, '#34332f', 6)
  }
  // Plated collars grip the glass at each end; a domed finial caps the head and a drip boss hangs below.
  const chrome = new T.MeshStandardMaterial({ color: '#b9bcb8', roughness: .28, metalness: .85, emissive: '#2a2b29' })
  for (const y of [bounds.min.y - .004, bounds.max.y + .004]) {
    const collar = new T.Mesh(new T.TorusGeometry(radius + .014, .011, 8, 32).rotateX(Math.PI / 2), chrome)
    collar.position.set(at.x, y, at.z)
    g.add(collar)
  }
  const whole = new T.Box3().setFromObject(pole)
  for (const [y, up] of [[whole.max.y, 1], [whole.min.y, -1]] as const) {
    const dome = new T.Mesh(new T.LatheGeometry([[0, .062], [.012, .058], [.009, .045], [.026, .034], [radius * .55, .022], [radius * .8, 0]].map(([x, h]) => new T.Vector2(x, h)), 24), chrome)
    dome.position.set(at.x, y - up * .004, at.z)
    dome.scale.y = up
    if (up < 0) dome.material = new T.MeshStandardMaterial({ color: '#8f928e', roughness: .35, metalness: .8, side: T.DoubleSide })
    g.add(dome)
  }
  const top = bounds.max.y + .05
  const flex = new T.CatmullRomCurve3([[at.x + .02, top, at.z + radius * .6], [at.x + .07, top + .08, -.04], [at.x + .09, top + .2, -.012], [at.x + .085, top + .5, -.012]].map(p => new T.Vector3(...p as [number, number, number])))
  g.add(new T.Mesh(new T.TubeGeometry(flex, 20, .006, 6), new T.MeshLambertMaterial({ color: '#1c1b19' })))
  return skin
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
  const pole = prop(g, 'pole', -(to + .24), 1.6, -.004, Math.PI, 'barber-pole')
  const stripes = poleFittings(g, pole)
  const spin = revolving(pole)
  // The pole throws its turning colours on the lane and on whoever passes.
  const glow = new T.PointLight('#ff5a4a', 1.3, 2.6, 1.6)
  glow.position.set(-(to + .24), 1.92, -.34)
  if (!low) g.add(glow)
  g.userData.turnPole = (time: number) => {
    spin(time)
    if (stripes) stripes.rotation.y = (time * 1.1) % (Math.PI * 2)
    const t = (time * .9) % 3, k = Math.floor(t)
    glow.color.copy(poleColours[k]).lerp(poleColours[(k + 1) % 3], T.MathUtils.smoothstep(t - k, .55, 1))
  }
  prop(g, 'gate', -(to + .72), .01, -.004, Math.PI, 'shop-salon-front')
  // The window unit over the door, set above the tube: rusty case, louvred front and a drain run down the wall.
  about(g, 'shop-aircon', () => {
    const d = (from + to) / 2 - .06
    const unit = doorUnit(4)
    unit.position.set(-d, 2.52, 0)
    unit.rotation.y = Math.PI
    g.add(unit)
    const pipe = galvanised()
    rod(g, [-d + .26, 2.31, -.11], [-d + .26, 2.27, -.02], .011, pipe)
    rod(g, [-d + .26, 2.27, -.02], [-(from - .06), 2.26, -.02], .011, pipe)
    rod(g, [-(from - .06), 2.26, -.02], [-(from - .06), .05, -.02], .011, pipe)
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
