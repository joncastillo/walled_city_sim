import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random } from '../../../engine/objects'
import { wallFinish } from '../../../materials/wall-finish'
import { storeyRise } from './elevation'
import type { Plan } from './plan'

// Floors the residents added on the old roofs: raw concrete and hollow block, bay by bay, nothing lined up.
// The floors below stay as built. Everything goes into a few merged meshes (and the block's own vertex-coloured boxes).
type Boxes = { box(color: string, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw?: number): void }

// How many of a lot's storeys are self-built: most lots, one to three.
export function addedFloors(li: number) {
  const q = random(li * 911 + 5)
  return q() < .15 ? 0 : 1 + Math.floor(q() * 3)
}

export function rawStoreys() {
  const tones = [['bare', '#c2bfb4'], ['cement', '#75756e'], ['bare', '#9b8f7c'], ['cement', '#55574f']] as const
  const parts: T.BufferGeometry[][] = tones.map(() => [])
  const put = (tone: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw: number) => {
    const g = new T.BoxGeometry(sx, sy, sz)
    g.rotateY(yaw)
    g.translate(x, y, z)
    parts[tone].push(g)
  }
  return {
    // The core behind the bays, over the whole footprint.
    core(li: number, geo: T.BufferGeometry) {
      const g = geo.index ? geo.toNonIndexed() : geo
      g.clearGroups()
      parts[li % tones.length].push(g)
    },
    // One face of a lot, from the old roof at `base` up to `top`. `at` maps (along, out) to the plan.
    face(soup: Boxes, at: (u: number, out: number) => Plan, yaw: number, L: number, base: number, top: number, seed: number, low: boolean) {
      const q = random(seed * 131 + 17), floors = Math.round((top - base) / storeyRise)
      // The old roof edge: a proud, darker lip with a stain under it.
      { const [x, z] = at(0, .1); soup.box('#34332d', x, base, z, L + .05, .16, .3, yaw) }
      { const [x, z] = at(0, .012); soup.box('#4b473c', x, base - .28, z, L, .4, .012, yaw) }
      for (let f = 0; f < floors; f++) {
        const y0 = base + f * storeyRise + .08
        for (let from = -L / 2; from < L / 2 - .3;) {
          let w = 1.3 + q() * 2.2
          if (L / 2 - from - w < .9) w = L / 2 - from
          const u = from + w / 2, tone = Math.floor(q() * tones.length)
          from += w
          // Out past the old wall by anything from a skin to half a metre, and never level with its neighbour.
          const d = q() < .35 ? .34 + q() * .3 : .05 + q() * .18
          const h = storeyRise - .1 - q() * (f === floors - 1 ? .9 : .22)
          const [x, z] = at(u, d - .2)
          put(tone, x, y0 + h / 2, z, w - .03, h, .4, yaw)
          // Its own floor slab, poured a little long.
          const [sx, sz] = at(u, d - .16)
          soup.box('#56544c', sx, y0 - .02, sz, w + q() * .25, .1, .42, yaw)
          // Hollow block courses where no one has rendered.
          if (q() < .4) for (let k = 1; k * .2 < h - .1; k += low ? 2 : 1) {
            const [bx, bz] = at(u, d + .004)
            soup.box('#46453f', bx, y0 + k * .2, bz, w - .05, .018, .008, yaw)
          }
          // A window wherever and whatever size was to hand.
          if (q() < .78 && w > 1) {
            const ww = .4 + q() * Math.min(1.1, w - .7), wh = .4 + q() * .8, wu = u + (q() - .5) * (w - ww - .2), wy = y0 + .7 + q() * .5 + wh / 2
            const [wx, wz] = at(wu, d + .012)
            soup.box(q() < .12 ? '#c9a45e' : '#101315', wx, wy, wz, ww, wh, .02, yaw)
            const [fx, fz] = at(wu, d + .05)
            const frame = ['#3f3a30', '#5d7a68', '#8a8d86', '#6b4a38'][Math.floor(q() * 4)]
            for (const e of [-.5, -.17, .17, .5]) { const [gx, gz] = at(wu + e * ww, d + .05); soup.box(frame, gx, wy, gz, .025, wh, .025, yaw) }
            soup.box(frame, fx, wy + wh / 2, fz, ww, .035, .035, yaw)
            soup.box(frame, fx, wy - wh / 2, fz, ww, .035, .035, yaw)
            if (q() < .45) { const [hx, hz] = at(wu, d + .24); soup.box(['#7d8a86', '#8a5a40', '#a7a48f', '#4f6a60'][Math.floor(q() * 4)], hx, wy + wh / 2 + .12, hz, ww + .25, .035, .5, yaw) }
          }
          // Water and rust runs below the slab.
          if (q() < .3) { const tall = .2 + q() * .5, [rx, rz] = at(u + (q() - .5) * w * .7, d + .007); soup.box('#56534a', rx, y0 + h - tall / 2, rz, .12 + q() * .2, tall, .006, yaw) }
          if (f === floors - 1) {
            // Bars left standing for the next floor, and sometimes a corrugated lean-to.
            if (q() < .6) for (let k = 0; k < (low ? 2 : 4); k++) { const [rx, rz] = at(u - w / 2 + .1 + q() * (w - .2), d - .05 - q() * .2); soup.box('#7a4426', rx, y0 + h + .3, rz, .025, .5 + q() * .4, .025, yaw + q()) }
            if (q() < .4) {
              const colour = ['#7b8580', '#8a4f34', '#5a7266', '#9a968a'][Math.floor(q() * 4)], y = y0 + h + .5 + q() * .25
              const [rx, rz] = at(u, d + .05)
              soup.box(colour, rx, y, rz, w + .2, .035, .9, yaw)
              for (let e = -w / 2; e < w / 2; e += low ? .5 : .17) { const [cx, cz] = at(u + e, d + .05); soup.box('#4f524c', cx, y + .03, cz, .04, .03, .9, yaw) }
              for (const s of [-1, 1]) { const [px, pz] = at(u + s * w * .45, d); soup.box('#3b342a', px, y - .3, pz, .05, .6, .05, yaw) }
            }
          }
        }
      }
    },
    meshes() {
      return tones.flatMap(([kind, tint], i) => {
        if (!parts[i].length) return []
        const g = mergeGeometries(parts[i].map(p => p.index ? p.toNonIndexed() : p))!
        const m = wallFinish(kind, 71 + i, tint, .8)
        m.emissive = new T.Color(tint)
        m.emissiveIntensity = .12
        return [new T.Mesh(g, m)]
      })
    },
  }
}
