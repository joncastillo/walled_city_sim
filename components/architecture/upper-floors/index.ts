import * as T from 'three'
import { box, random, rod } from '../../../engine/objects'

// The storeys above the detailed ones: a solid wall with its windows, sills, the odd cage and cooler, and a
// junk roof. Plain colours only, so batching folds it all into the shared paint with no extra draw calls.
// It faces +z in its own frame, stands on y = 0 and runs back `depth` metres, so no sky shows behind it.
export function upperFloors(o: T.Object3D, { width, floors, seed, pitch = 2.9, depth = 1.9, low = false }: {
  width: number, floors: number, seed: number, pitch?: number, depth?: number, low?: boolean
}) {
  const r = random(seed), height = floors * pitch
  const pick = <V>(list: V[]) => list[Math.floor(r() * list.length)]
  const walls = ['#8c8576', '#77776f', '#968d7b', '#6b6a62', '#857a6c', '#7c8478']
  box(o, [0, height / 2, -depth / 2], [width, height, depth], pick(walls))
  const bays = Math.max(2, Math.round(width / 1.55))
  const step = width / bays
  for (let level = 0; level < floors; level++) {
    const y = level * pitch
    // Each floor was put up by someone else: its own render, proud or flush.
    box(o, [0, y + pitch - .07, .04], [width - .02, .14, .08], pick(walls))
    for (let i = 0; i < bays; i++) {
      const x = -width / 2 + (i + .5) * step, w = step * (.55 + r() * .25), h = 1 + r() * .45
      box(o, [x, y + 1.45, .012], [w, h, .024], pick(['#252b2a', '#33403e', '#1d2222', '#5a5748', '#6f6650']))
      box(o, [x, y + 1.45 - h / 2 - .04, .07], [w + .12, .07, .14], '#8d877a')
      if (low) continue
      for (const dx of [-w / 2, 0, w / 2]) box(o, [x + dx, y + 1.45, .035], [.04, h, .02], '#77776a')
      if (r() < .16) box(o, [x + w * .25, y + .6, .18], [.6, .38, .34], '#a4a393')
      if (r() < .24) {
        // a later cage round the window
        const bars = pick(['#4f7a68', '#6a5446', '#59605a'])
        for (let k = 0; k <= 7; k++) box(o, [x - step * .45 + k * step * .9 / 7, y + 1.3, .32], [.022, 1.7, .022], bars)
        for (const at of [.45, 1.3, 2.15]) box(o, [x, y + at, .32], [step * .9 + .04, .035, .03], bars)
        box(o, [x, y + .38, .17], [step * .9 + .07, .05, .34], '#4a4238')
        if (r() < .6) box(o, [x + (r() - .5) * .4, y + 1.6, .36], [.3 + r() * .25, .4 + r() * .3, .02], pick(['#d8d4c4', '#3f5878', '#a6503e', '#7d8a8c']))
      }
    }
  }
  // Roof: parapet, a shed, a tank and aerials.
  box(o, [0, height + .2, -.09], [width - .01, .4, .18], pick(walls))
  box(o, [(r() - .5) * width * .4, height + .6, -depth * .55], [width * (.3 + r() * .25), 1.2, depth * .6], pick(['#6d6a5c', '#79716a', '#5f6a66']))
  if (r() < .6) rod(o, [width * .28, height, -depth * .5], [width * .28, height + 1.05, -depth * .5], .42, '#80857e', low ? 6 : 10)
  for (let k = 0; k < (low ? 1 : 3); k++) {
    const x = (r() - .5) * width * .8, top = height + 1.2 + r() * 2
    rod(o, [x, height, -.4 - r() * depth * .5], [x, top, -.4 - r() * depth * .5], .018, '#39362f', 4)
    box(o, [x, top, -.6], [.9, .025, .025], '#39362f')
  }
}
