import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

// Years on a shelf, laid as clear films over the flat parts of a case: settled dust on top, hand grime and
// scuffs down the ends. Also the yellowed tape that holds a loose door. All shared between sets.
let settled: T.MeshStandardMaterial | undefined
export function dust() {
  return settled ??= film(1, c => {
    const r = random(5119)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = `rgba(176,165,140,${.12 + r() * .34})`
      c.fillRect(r() * 128, r() * 128, .6 + r() * 1.8, .6 + r() * 1.4)
    }
    // Two fingers dragged through it where the set was last picked up.
    c.globalCompositeOperation = 'destination-out'
    c.strokeStyle = '#000000b0'
    c.lineCap = 'round'
    c.lineWidth = 9
    for (const x of [34, 50]) { c.beginPath(); c.moveTo(x, 128); c.quadraticCurveTo(x + 8, 92, x + 5, 66); c.stroke() }
  })
}

let handled: T.MeshStandardMaterial | undefined
export function grime() {
  return handled ??= film(.6, c => {
    const r = random(2741)
    // Darkest low down, where damp and fingers collect.
    const fall = c.createLinearGradient(0, 0, 0, 128)
    fall.addColorStop(0, 'rgba(40,28,14,0)')
    fall.addColorStop(1, 'rgba(40,28,14,.5)')
    c.fillStyle = fall
    c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 40; i++) {
      c.strokeStyle = i % 3 ? `rgba(220,214,196,${.2 + r() * .4})` : `rgba(20,14,8,${.3 + r() * .4})`
      c.lineWidth = .6 + r()
      const x = r() * 128, y = 30 + r() * 98
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - .5) * 26, y + (r() - .5) * 7); c.stroke()
    }
  })
}

function film(roughness: number, draw: (c: CanvasRenderingContext2D) => void) {
  return new T.MeshStandardMaterial({ map: canvasMap(128, 128, draw), transparent: true, depthWrite: false, roughness, polygonOffset: true, polygonOffsetFactor: -1 })
}

let taped: T.MeshStandardMaterial | undefined
export function tape() {
  return taped ??= new T.MeshStandardMaterial({ color: '#b89c5c', roughness: .3 })
}
