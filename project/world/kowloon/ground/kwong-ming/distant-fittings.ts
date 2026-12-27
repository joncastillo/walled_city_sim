import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../../../engine/objects'

// Household clutter and roof plant for a tower, gathered into one mesh a material.
export function fittings(all: T.Group, seed: number) {
  const r = random(seed), sets = new Map<T.Material, T.BufferGeometry[]>()
  const paints = new Map<string, T.MeshStandardMaterial>()
  const paint = (color: string) => paints.get(color) ?? paints.set(color, new T.MeshStandardMaterial({ color, roughness: .85 })).get(color)!
  const add = (geometry: T.BufferGeometry, color: string, x: number, y: number, z: number) => {
    const material = paint(color), flat = geometry.toNonIndexed()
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
  const parapet = (x: number, y: number, z: number, w: number, d: number) => {
    for (const s of [-1, 1]) {
      box('#b8b8b2', x, y + .45, z + s * (d / 2), w + .2, .5, .16)
      box('#b8b8b2', x + s * (w / 2), y + .45, z, .16, .5, d - .16)
    }
  }
  return {
    windows, aerial, parapet,
    // A painted water tank room standing on the roof: corner piers, a band of louvres, the overhanging lid with its
    // hatch, a ladder up the front and the rail round the top.
    tankRoom(x: number, y: number, z: number, w: number, h: number, d: number) {
      const red = '#c0503a', dark = '#8a3426', pale = '#d8ccb8'
      box(dark, x, y + .25, z, w + .3, .5, d + .3)
      box(red, x, y + h / 2, z, w - .2, h, d - .2)
      for (const sx of [-1, 0, 1]) box(red, x + sx * (w / 2 - .2), y + h / 2, z + d / 2 - .05, .4, h, .2)
      for (const sx of [-1, 1]) box(red, x + sx * (w / 2 - .05), y + h / 2, z - d / 2 + .2, .2, h, .4)
      for (const at of [-1, 1]) for (let k = 0; k < 4; k++) box('#4c2018', x + at * w * .24, y + h * .52 + k * .24, z + d / 2 - .06, w * .26, .1, .08)
      box(pale, x, y + h + .15, z, w + .5, .3, d + .5)
      box(red, x, y + h + .7, z - d * .12, w * .55, .8, d * .55)
      box(pale, x, y + h + 1.17, z - d * .12, w * .62, .16, d * .62)
      for (const sx of [-.16, .16]) box('#3c3a36', x + w * .38 + sx, y + h * .55, z + d / 2 + .1, .07, h * 1.1, .07)
      for (let k = 0; k < 11; k++) box('#3c3a36', x + w * .38, y + .3 + k * h / 11, z + d / 2 + .1, .34, .05, .05)
      for (let k = 0; k <= 6; k++) box('#3c3a36', x - w / 2 + k * w / 6, y + h + .7, z + d / 2 + .2, .07, .8, .07)
      box('#3c3a36', x, y + h + 1.08, z + d / 2 + .2, w, .07, .07)
      aerial(x - w * .3, y + h + .3, z, 2.8)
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
