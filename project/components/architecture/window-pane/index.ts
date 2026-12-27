import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A painted casement seen from outside: two leaves, a top light, and whatever the flat behind has put
// against the glass. Panes share a small set of materials so a tall wall of them still batches.
export type PaneDress = 'bare' | 'curtain' | 'paper' | 'blind' | 'laundry' | 'patched'
const dresses: PaneDress[] = ['bare', 'curtain', 'paper', 'blind', 'laundry', 'patched', 'bare', 'curtain']
const frames = ['#53685c', '#6d5a48', '#8a8a80', '#3f5262']
let dark: T.Material[] | undefined, lit: T.Material[] | undefined

function paint(dress: PaneDress, seed: number, on: boolean) {
  const r = random(4099 + seed)
  return canvasMap(768, 768, c => {
    c.scale(3, 3)
    // Dirt is drawn as soft round spots; squares show as blocks from the next window.
    const spot = (x: number, y: number, rx: number, ry: number) => {
      c.beginPath()
      c.ellipse(x, y, rx, ry, 0, 0, 6.3)
      c.fill()
    }
    const glass = c.createLinearGradient(0, 0, 90, 256)
    glass.addColorStop(0, on ? '#e8c788' : '#56676d')
    glass.addColorStop(.45, on ? '#c99a56' : '#27363b')
    glass.addColorStop(1, on ? '#8a6436' : '#131b1d')
    c.fillStyle = glass
    c.fillRect(0, 0, 256, 256)
    if (dress === 'curtain') {
      const cloth = ['#8c4a42', '#5d7268', '#a89870', '#6a6f8c'][seed % 4]
      for (const [from, to] of [[10, 70 + r() * 50], [190 - r() * 40, 246]]) {
        c.fillStyle = cloth
        c.fillRect(from, 66, to - from, 182)
        for (let x = from; x < to; x += 13) {
          c.fillStyle = 'rgba(0,0,0,.32)'
          c.fillRect(x, 66, 4 + r() * 3, 182)
        }
      }
    } else if (dress === 'paper') {
      for (let i = 0; i < 2; i++) {
        const x = 14 + i * 120, y = 112 + r() * 36
        c.fillStyle = on ? '#e2c58c' : '#a9a28c'
        c.fillRect(x, y, 108, 244 - y)
        c.fillStyle = 'rgba(30,24,16,.55)'
        for (let line = y + 8; line < 236; line += 8)
          for (let col = x + 5; col < x + 96; col += 36) c.fillRect(col, line, 14 + r() * 16, 2)
      }
    } else if (dress === 'blind') {
      const drop = 80 + r() * 120
      for (let y = 66; y < drop; y += 9) {
        c.fillStyle = on ? '#d8b77c' : '#8d8a74'
        c.fillRect(10, y, 236, 6)
      }
    } else if (dress === 'laundry') {
      c.fillStyle = '#b4b6ae'
      c.fillRect(10, 82, 236, 3)
      for (let x = 22; x < 210; x += 52) {
        c.fillStyle = ['#c9c6b8', '#7b8fa3', '#a7655c', '#3d4a43'][Math.floor(r() * 4)]
        c.fillRect(x, 84, 34 + r() * 10, 60 + r() * 70)
      }
    } else if (dress === 'patched') {
      // A square of carton taped over a broken light: ragged, water-marked, the tape yellowed and creased.
      c.fillStyle = '#8a6f4c'
      c.beginPath()
      for (const [x, y] of [[138, 80], [172, 83], [204, 79], [238, 81], [236, 126], [239, 170], [190, 167], [137, 171], [140, 122]]) c.lineTo(x, y)
      c.fill()
      for (let x = 141; x < 235; x += 4) { c.fillStyle = 'rgba(60,42,22,.13)'; c.fillRect(x, 82, 1.2, 86) }
      for (let i = 0; i < 24; i++) { c.fillStyle = 'rgba(62,42,20,' + r() * .14 + ')'; spot(146 + r() * 84, 90 + r() * r() * 72, 3 + r() * 9, 2 + r() * 7) }
      for (const y of [92, 150]) {
        c.fillStyle = 'rgba(214,200,160,.78)'
        c.beginPath()
        for (const [x, dy] of [[132, 1], [168, 0], [209, 2], [244, -1], [242, 11], [206, 13], [170, 11], [133, 12]]) c.lineTo(x, y + dy)
        c.fill()
        c.fillStyle = 'rgba(120,96,58,.35)'
        for (let i = 0; i < 9; i++) c.fillRect(136 + r() * 102, y + 2, .8, 4 + r() * 6)
      }
    }
    // Sky caught in the glass, then grime settled against the lower frame.
    c.fillStyle = 'rgba(190,210,220,' + (on ? .05 : .13) + ')'
    c.beginPath()
    c.moveTo(30 + r() * 60, 0)
    c.lineTo(120 + r() * 60, 0)
    c.lineTo(20, 256)
    c.lineTo(0, 256)
    c.fill()
    for (let i = 0; i < 900; i++) {
      c.fillStyle = 'rgba(70,62,46,' + r() * .3 + ')'
      spot(r() * 256, 256 - r() ** 2.4 * 200, .4 + r() * 2.2, .5 + r() * 3)
    }
    c.fillStyle = frames[seed % frames.length]
    for (const [x, y, w, h] of [[0, 0, 256, 12], [0, 242, 256, 14], [0, 0, 12, 256], [244, 0, 12, 256], [121, 0, 14, 256], [0, 60, 256, 10]]) c.fillRect(x, y, w, h)
    for (let i = 0; i < 260; i++) {
      c.fillStyle = r() < .5 ? 'rgba(30,22,14,.5)' : 'rgba(128,70,36,.55)'
      spot([1, 122, 245][i % 3] + r() * 10, r() * 256, .5 + r(), .7 + r() * 2)
    }
  })
}

// `seed` picks the dressing. The pane faces +Z, centred on its own origin.
export function windowPane(width: number, height: number, seed: number, on = false) {
  dark ??= dresses.map((d, i) => new T.MeshStandardMaterial({ map: paint(d, i, false), roughness: .42, metalness: .1, color: '#a7a9a6' }))
  lit ??= dresses.slice(0, 3).map((d, i) => new T.MeshBasicMaterial({ map: paint(d, i, true), color: '#b9b0a0' }))
  const set = on ? lit : dark
  return new T.Mesh(new T.PlaneGeometry(width, height), set[seed % set.length])
}
