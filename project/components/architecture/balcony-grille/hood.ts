import * as T from 'three'
import { rod, random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { corrugatedSheet } from '../corrugated-sheet'

// The rusting iron lip over the cage, on angle stays. Cage units; named 'hood' for the location.
export function hood(o: T.Object3D, left: number, right: number, top: number, eave: number) {
  const r = random(61)
  const map = canvasMap(1024, 128, c => {
    c.fillStyle = '#8a8478'; c.fillRect(0, 0, 1024, 128)
    for (let i = 0; i < 900; i++) {
      c.fillStyle = ['rgba(120,62,28,.35)', 'rgba(40,32,24,.3)', 'rgba(214,210,196,.25)'][i % 3]
      c.fillRect(r() * 1024, r() * 128, 2 + r() * r() * 22, 2 + r() * 14)
    }
    for (let x = 0; x < 1024; x += 151) { c.fillStyle = 'rgba(58,30,14,.65)'; c.fillRect(x, 0, 3, 128) }
    const lip = c.createLinearGradient(0, 70, 0, 128)
    lip.addColorStop(0, 'rgba(116,56,22,0)'); lip.addColorStop(1, 'rgba(116,56,22,.75)')
    c.fillStyle = lip; c.fillRect(0, 70, 1024, 58)
  })
  const tin = new T.MeshStandardMaterial({ map, roughness: .55, metalness: .4 })
  const iron = new T.MeshStandardMaterial({ color: '#4a3326', roughness: .65, metalness: .4 })
  const sheet = corrugatedSheet(left, right, top, -.32, eave, .22, tin, { pitch: .11, rise: .022, seed: 62 })
  sheet.name = 'hood'
  o.add(sheet)
  const stay = (from: [number, number, number], to: [number, number, number], radius: number) => { rod(o, from, to, radius, iron, 8).name = 'hood' }
  stay([left, top - .2, eave - .04], [right, top - .2, eave - .04], .016)
  for (let x = left + .12; x < right; x += 1.08) {
    stay([x, top - .03, -.3], [x, top - .25, eave - .04], .018)
    stay([x, top - .46, -.3], [x, top - .16, eave - .16], .013)
  }
}
