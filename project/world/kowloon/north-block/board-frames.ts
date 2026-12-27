import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { boardFrame, type BoardStyle } from '../../../components/signs/shop-board'
import { batch, box, rod } from '../../../../engine/objects'
import { aged } from '../../../materials/oxidation'

// Boards given their own tube lamp, cable and bolted wall plates, by review key. The boards were already lit (by their
// own emissive faces) with no fitting to show for it. Lamp make and mounting are inferred.
export const fitted = new Set<string>([
  'nb-sign-4tall',
  'nb-sign-5flat',
  'nb-sign-5tall',
  'nb-sign-6flat',
  'nb-sign-6tall',
  'nb-sign-7flat',
  'nb-sign-7tall',
  'nb-sign-8tall',
  'nb-sign-9flat',
  'nb-sign-photo-0',
  'nb-sign-photo-1',
  'nb-sign-photo-2',
  'nb-sign-photo-3',
  'nb-sign-photo-4',
  'nb-sign-photo-5',
  'nb-sign-photo-6',
  'nb-sign-photo-7',
  'nb-sign-photo-8',
  'nb-sign-photo-9',
  'nb-sign-photo-10',
  'nb-sign-photo-11',
  'nb-sign-photo-12',
  'nb-sign-photo-13',
  'nb-sign-photo-14',
  'nb-sign-photo-15',
  'nb-sign-photo-16',
  'nb-sign-photo-17',
])

// Moulded frames, screw heads, rain hoods and straps for the road boards. One group holds them all so that they
// merge by material. Wear and make are inferred: no close photograph of these boards is available.
export function boardFrames() {
  const group = new T.Group()
  let n = 0
  // Dresses the face of a board w by h whose lettering stands at (x, y, z) and looks along yaw (0 is +Z).
  const add = (w: number, h: number, x: number, y: number, z: number, yaw: number, key = '') => {
    const style: BoardStyle = { kind: (['enamel', 'tin', 'plank'] as const)[n % 3], seed: n % 4, frame: ['#57503f', '#3f4a42', '#5a3a2a'][n % 3] }
    n++
    const frame = new T.Group()
    boardFrame(frame, w - .03, h - .03, style)
    // The lettering sits at z .028 in the frame's own space.
    frame.position.set(x - Math.sin(yaw) * .026, y, z - Math.cos(yaw) * .026)
    frame.rotation.y = yaw
    group.add(frame)
    if (!fitted.has(key)) return
    lamp(frame, w, h)
    ;(group.userData.lit ||= []).push({ key, x, y, z, yaw, w, h })
    // The tube washes the head of the board and dies away towards its foot.
    const wash = new T.Mesh(new T.PlaneGeometry(w * .9, Math.min(h * .8, .9)), spill())
    wash.position.set(0, h / 2 - wash.geometry.parameters.height / 2 - .025, .043)
    frame.add(wash)
  }
  // A plate bolted to the wall where an arm lands, with the rust it has wept down the render. The wall faces -Z.
  const mount = (key: string, x: number, y: number, wall: number) => {
    if (!fitted.has(key)) return
    const iron = aged('#4a4034')
    box(group, [x, y, wall - .007], [.11, .15, .012], iron)
    for (const s of [-1, 1]) for (const t of [-1, 1]) rod(group, [x + s * .037, y + t * .055, wall - .012], [x + s * .037, y + t * .055, wall - .022], .009, iron, 6)
    for (const [dx, long, wide] of [[-.03, .34, .022], [.012, .52, .014], [.038, .2, .018]]) {
      const run = new T.Mesh(new T.PlaneGeometry(wide, long), weep)
      run.position.set(x + dx, y - .07 - long / 2, wall - .004); run.rotation.y = Math.PI
      group.add(run)
    }
  }
  return { add, mount, done: () => { batch(group, true); return group } }
}

const glass = new T.MeshBasicMaterial({ color: '#dfeadf' }), weep = new T.MeshLambertMaterial({ color: '#4a2a12', transparent: true, opacity: .55, depthWrite: false })

let washed: T.MeshBasicMaterial | undefined
function spill() {
  return washed ||= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, map: canvasMap(128, 128, c => {
    c.fillStyle = '#000'; c.fillRect(0, 0, 128, 128)
    for (let y = 0; y < 128; y++) {
      const fall = Math.pow(1 - y / 128, 2.2)
      const across = c.createLinearGradient(0, 0, 128, 0), tone = `rgb(${Math.round(70 * fall)},${Math.round(78 * fall)},${Math.round(66 * fall)})`
      across.addColorStop(0, '#000'); across.addColorStop(.16, tone); across.addColorStop(.84, tone); across.addColorStop(1, '#000')
      c.fillStyle = across; c.fillRect(0, y, 128, 1)
    }
  }) })
}

// A fluorescent batten held out over the lettering on two bent rods, its flex slack back to the hanging bar.
function lamp(g: T.Group, w: number, h: number) {
  const case_ = aged('#8a8d80'), iron = aged('#3a352c'), long = w * .82, top = h / 2
  box(g, [0, top + .06, .215], [long + .05, .028, .058], case_)
  rod(g, [-long / 2, top + .032, .215], [long / 2, top + .032, .215], .017, glass, 10)
  for (const s of [-1, 1]) {
    box(g, [s * (long / 2 + .012), top + .036, .215], [.024, .04, .046], iron)
    rod(g, [s * w * .34, top + .02, .045], [s * w * .34, top + .085, .1], .007, iron, 6)
    rod(g, [s * w * .34, top + .085, .1], [s * w * .34, top + .068, .215], .007, iron, 6)
  }
  const a = long / 2 + .024
  const flex: [number, number, number][] = [[a, top + .05, .215], [a + .05, top - .01, .18], [a + .04, top + .02, .09], [w * .46, top + .14, .02]]
  for (let i = 1; i < flex.length; i++) rod(g, flex[i - 1], flex[i], .006, iron, 5)
}
