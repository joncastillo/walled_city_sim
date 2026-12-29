import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'
import { mottled } from './roof-kit'

// Keep the grain at the same scale across narrow piers, wide walls and slab edges.
function roofBox(w: number, h: number, d: number, offset: number) {
  const geometry = new T.BoxGeometry(w, h, d)
  const { uv, normal } = geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const width = normal.getX(i) ? d : w
    const height = normal.getY(i) ? d : h
    uv.setXY(i, offset + uv.getX(i) * width / 4, 1 - (1 - uv.getY(i)) * height / 4)
  }
  return geometry
}

// Household clutter and roof plant for a tower, gathered into one mesh a material.
export function fittings(all: T.Group, seed: number) {
  const r = random(seed), sets = new Map<T.Material, T.BufferGeometry[]>()
  const paints = new Map<string, T.MeshStandardMaterial>()
  const paint = (color: string) => paints.get(color) ?? paints.set(color, new T.MeshStandardMaterial({ color, roughness: .85 })).get(color)!
  const add = (geometry: T.BufferGeometry, color: string | T.Material, x: number, y: number, z: number) => {
    const material = typeof color === 'string' ? paint(color) : color
    const flat = geometry.toNonIndexed()
    flat.translate(x, y, z)
    sets.set(material, [...sets.get(material) ?? [], flat])
  }
  const box = (color: string, x: number, y: number, z: number, w: number, h: number, d: number) => add(new T.BoxGeometry(w, h, d), color, x, y, z)
  // Windows in a row on a wall that looks toward +Z.
  const windows = (x: number, y: number, z: number, wide: number, count: number) => {
    for (let i = 0; i < count; i++) box('#3a3f42', x + wide * ((i + .5) / count - .5), y, z, wide / count * .45, .7, .06)
  }
  const aerial = (x: number, y: number, z: number, high: number) => {
    box('#44423c', x, y + high / 2, z, .09, high, .09)
    for (let k = 0; k < 4; k++) box('#44423c', x, y + high - .1 - k * .26, z, 1.1 - k * .12, .06, .06)
  }
  const parapet = (x: number, y: number, z: number, w: number, d: number, cement?: T.Material) => {
    for (const s of [-1, 1]) {
      if (cement) {
        const end = z + s * d / 2, side = x + s * w / 2
        add(roofBox(w + .16, .692, .16, end), cement, x, y + .35, end)
        add(roofBox(.16, .692, d - .17, side), cement, side, y + .35, z)
        continue
      }
      box('#b8b8b2', x, y + .45, z + s * (d / 2), w + .2, .5, .16)
      box('#b8b8b2', x + s * (w / 2), y + .45, z, .16, .5, d - .16)
    }
  }
  return {
    windows, aerial, parapet,
    // A painted water tank room standing on the roof: corner piers, a band of louvres, the overhanging lid with its
    // hatch, a ladder up the front and the rail round the top.
    tankRoom(x: number, y: number, z: number, w: number, h: number, d: number) {
      const red = mottled(820 + Math.round(x), '#bd4934', '#63291e', '#edaa75', { size: 256, runs: 90 })
      const dark = mottled(825, '#82382a', '#431f19', '#c76545', { size: 128, runs: 30 })
      const pale = mottled(826, '#cbbfa9', '#695f52', '#eee0cb', { size: 128, runs: 55 })
      const iron = mottled(827, '#484039', '#231e19', '#9e5938', { size: 64, roughness: .6, metalness: .35 })
      const front = z + d / 2
      function panel(mat: T.Material, cx: number, bottom: number, top: number, cz: number, width: number, depth: number) {
        const shape = roofBox(width, top - bottom, depth, (cx - width / 2) / 4)
        add(shape, mat, cx, y + (top + bottom) / 2, cz)
      }
      panel(dark, x, .004, .47, z, w + .3, d + .3)
      panel(red, x, .474, h - .004, z - .14, w, d - .28)
      // Build the front around two deep vents with sloping blades and projecting sills.
      const bay = w / 2 - .61
      for (const at of [-1, 0, 1]) panel(red, x + at * (w / 2 - .2), .474, h - .004, front - .12, .4, .31)
      for (const at of [-1, 1]) {
        const cx = x + at * (w / 4 - .1)
        panel(red, cx, .474, 2.12, front - .165, bay, .22)
        panel(red, cx, 3.26, h - .004, front - .165, bay, .22)
        box('#391d18', cx, y + 2.69, front - .26, bay, 1.13, .03)
        for (let j = 0; j < 5; j++) {
          const blade = new T.BoxGeometry(bay - .01, .045, .216).rotateX(.56)
          add(blade, iron, cx, y + 2.25 + j * .22, front - .14)
        }
        panel(pale, cx, 2.124, 2.16, front - .08, bay, .31)
      }
      panel(pale, x, h, h + .3, z, w + .5, d + .5)
      panel(red, x, h + .304, h + 1.1, z - d * .12, w * .55, d * .55)
      panel(pale, x, h + 1.104, h + 1.26, z - d * .12, w * .62, d * .62)
      // Carry the ladder past the lid beside the end of the guard.
      const ladder = x + w * .38
      for (const at of [ladder - .26, ladder + .26]) {
        panel(iron, at, .006, h + 1.31, front + .4, .054, .054)
        panel(iron, at, .28, .34, front + .2625, .054, .215)
        panel(iron, at, h + .12, h + .18, front + .3125, .054, .115)
      }
      for (let j = 0; j < 15; j++) {
        const level = .24 + j * (h + .25) / 15
        panel(iron, ladder, level, level + .035, front + .4, .46, .035)
      }
      const left = x - w / 2, span = ladder - .5 - left
      for (let j = 0; j <= 3; j++) panel(iron, left + j * span / 3, h + .304, h + 1.28, front + .1, .05, .05)
      panel(iron, left + span / 2, h + 1.284, h + 1.34, front + .1, span + .06, .056)
      const mast = x - w * .39
      panel(iron, mast, h + .304, h + 3.1, z, .065, .065)
      for (let j = 0; j < 4; j++) {
        const level = h + 2.98 - j * .26
        panel(iron, mast, level, level + .035, z + .054, 1.1 - j * .12, .035)
      }
    },
    // What hangs off one wing front, floor by floor: hoods, air conditioners and washing out on poles.
    lived(x: number, wide: number, high: number, z: number) {
      for (let y = 2.8; y < high - 1; y += 2.8) {
        for (let at = x - wide / 2 + .8; at < x + wide / 2 - .5; at += 1.8) {
          const pick = r()
          if (pick < .2) box('#a8a69c', at, y + .5, z + .2, .65, .42, .4)
          else if (pick < .42) {
            box('#8a7a58', at, y + 1.25, z + .55, .06, .06, 1.1)
            for (let k = 0; k < 3; k++) box(['#d8d4c8', '#b0503c', '#3c5a8a', '#c8a84c', '#6a8a70'][Math.floor(r() * 5)], at, y + .9 - r() * .1, z + .35 + k * .3, .5, .6 + r() * .25, .04)
          } else if (pick < .6) box('#8c9490', at, y + 1.75, z + .22, 1.15, .07, .45)
        }
      }
    },
    // A flat roof: parapet round the edge, a lift or tank room, water tanks on stands, pipes and aerials.
    roof(x: number, y: number, z: number, w: number, d: number) {
      parapet(x, y, z, w, d)
      const ax = x + (r() - .5) * (w - 2.4)
      box('#a4a29a', ax, y + .9, z - d * .18, 1.7, 1.6, 1.8)
      box('#3a3c3e', ax - .3, y + .7, z - d * .18 + .91, .55, 1.1, .04)
      for (const s of [-1, 1]) if (r() < .8) {
        const tx = x + s * w * .24, tz = z + d * (.12 + r() * .16)
        for (const lx of [-.4, .4]) box('#4c4a44', tx + lx, y + .35, tz, .12, .7, .12)
        add(new T.CylinderGeometry(.65, .65, 1.1, 14), r() < .5 ? '#7c8488' : '#8a6a54', tx, y + 1.25, tz)
      }
      box('#5a5850', x, y + .12, z + d * .36, w * .8, .14, .14)
      for (let i = 0; i < 3; i++) {
        const tx = x + (r() - .5) * (w - 1), tz = z + (r() - .5) * (d - 1), high = 1.6 + r() * 1.8
        box('#44423c', tx, y + high / 2, tz, .07, high, .07)
        for (let k = 0; k < 4; k++) box('#44423c', tx, y + high - .1 - k * .24, tz, .9 - k * .1, .045, .045)
      }
    },
    done() {
      for (const [material, list] of sets) all.add(new T.Mesh(mergeGeometries(list), material))
    },
  }
}
