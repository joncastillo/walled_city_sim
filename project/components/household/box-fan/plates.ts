import * as T from 'three'
import { box, random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { capRadius } from './guard'

const chrome = new T.MeshStandardMaterial({ color: '#b9bab0', roughness: .34, metalness: .72 })
const bakelite = new T.MeshStandardMaterial({ color: '#25231d', roughness: .38, metalness: .05 })
const ivory = new T.MeshStandardMaterial({ color: '#e2dac0', roughness: .55 })

// A stamped aluminium disc: fine turning marks, then tarnish and specks.
function aluminium(c: CanvasRenderingContext2D, seed: number) {
  const r = random(seed)
  c.fillStyle = '#cdc9ba'
  c.fillRect(0, 0, 256, 256)
  for (let d = 4; d < 128; d += 3) {
    c.strokeStyle = r() < .5 ? 'rgba(255,255,248,.22)' : 'rgba(70,66,52,.14)'
    c.lineWidth = 1
    c.beginPath(); c.arc(128, 128, d, 0, Math.PI * 2); c.stroke()
  }
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(86,62,34,${.1 + r() * .3})`
    c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
  }
  c.textAlign = 'center'
  c.textBaseline = 'middle'
}

function printed(draw: (c: CanvasRenderingContext2D) => void) {
  return new T.MeshStandardMaterial({ map: canvasMap(256, 256, draw), roughness: .4, metalness: .35 })
}

let maker: T.MeshStandardMaterial | undefined
// The round maker's plate in the middle of the guard, with a spun chrome rim.
export function makerPlate(g: T.Group, size: number, y: number, shell: T.Material) {
  maker ??= printed(c => {
    aluminium(c, 71)
    c.fillStyle = '#8e241b'
    c.fillRect(6, 88, 244, 80)
    c.strokeStyle = '#8e241b'
    c.lineWidth = 9
    c.beginPath(); c.arc(128, 128, 112, 0, Math.PI * 2); c.stroke()
    c.fillStyle = '#efe8cf'
    c.font = 'bold italic 48px sans-serif'
    c.fillText('WING ON', 128, 130, 220)
    c.fillStyle = '#24221c'
    c.font = 'bold 22px sans-serif'
    c.fillText('ELECTRIC', 128, 56, 150)
    c.fillText('FAN', 128, 200, 120)
  })
  const radius = capRadius(size)
  rod(g, [0, y, .083], [0, y, .089], radius, shell, 36)
  const face = new T.Mesh(new T.CircleGeometry(radius - .003, 40), maker)
  face.position.set(0, y, .0896)
  g.add(face)
  const rim = new T.Mesh(new T.TorusGeometry(radius - .0022, .0022, 6, 48), chrome)
  rim.position.set(0, y, .0894)
  g.add(rim)
}

type Scale = { name: string, marks: readonly (readonly [string, number])[] }
// Angles are degrees clockwise from straight up. The first mark is off, where both knobs stand.
const scales: Record<'speed' | 'timer', Scale> = {
  speed: { name: 'SPEED', marks: [['OFF', -70], ['LOW', 0], ['HIGH', 70]] },
  timer: { name: 'TIMER', marks: [['OFF', -100], ['30', -50], ['60', 0], ['90', 50], ['120', 100]] },
}

const dials = new Map<string, T.MeshStandardMaterial>()
function dial(kind: 'speed' | 'timer') {
  let made = dials.get(kind)
  if (made) return made
  const { name, marks } = scales[kind]
  made = printed(c => {
    aluminium(c, kind === 'speed' ? 113 : 127)
    c.strokeStyle = '#24221c'
    c.fillStyle = '#24221c'
    c.font = 'bold 25px sans-serif'
    for (const [text, degrees] of marks) {
      const a = degrees * Math.PI / 180, x = Math.sin(a), y = -Math.cos(a)
      c.lineWidth = 4
      c.beginPath(); c.moveTo(128 + x * 74, 128 + y * 74); c.lineTo(128 + x * 84, 128 + y * 84); c.stroke()
      c.fillText(text, 128 + x * 101, 128 + y * 101, 50)
    }
    c.font = 'bold 24px sans-serif'
    c.fillText(name, 128, 222, 100)
    // Thumbs have worn the print and left their grease below the knob.
    const touch = c.createRadialGradient(150, 176, 0, 150, 176, 80)
    touch.addColorStop(0, 'rgba(70,46,20,.3)')
    touch.addColorStop(1, 'rgba(70,46,20,0)')
    c.fillStyle = touch
    c.fillRect(0, 0, 256, 256)
  })
  dials.set(kind, made)
  return made
}

// A lettered scale plate, a chrome skirt and a black knob with a raised finger bar, set to off.
export function knob(g: T.Group, size: number, x: number, y: number, kind: 'speed' | 'timer') {
  // Small enough to stay off the lip round the mouth at every size in use.
  const radius = size * .082
  rod(g, [x, y, .0682], [x, y, .069], radius, chrome, 36)
  const face = new T.Mesh(new T.CircleGeometry(radius - .0008, 36), dial(kind))
  face.position.set(x, y, .0693)
  g.add(face)
  // Each part is sunk a hair into the next, so no two faces share a plane.
  rod(g, [x, y, .0691], [x, y, .0722], size * .046, chrome, 28)
  rod(g, [x, y, .072], [x, y, .0812], size * .034, bakelite, 24)
  const turn = -scales[kind].marks[0][1] * Math.PI / 180
  box(g, [x, y, .0844], [size * .02, size * .07, .0068], bakelite).rotation.z = turn
  const out = size * .022
  box(g, [x - Math.sin(turn) * out, y + Math.cos(turn) * out, .0881], [.003, size * .022, .0008], ivory).rotation.z = turn
}
