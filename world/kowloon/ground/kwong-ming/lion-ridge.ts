import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { fbm, mix, smooth } from '../../../../materials/lattice-noise'

// The Lion Rock ridge as the City sees it to the north: a long wooded skyline with tawny winter grass on top
// and, west of the middle of its eastern half, the bare granite head and mane of the lion. Spurs and gullies
// run down from the crest; haze pales the foot. Built about 600 m wide; the placing code shrinks it.

// Skyline traced by eye as height over width, 0..1 each. The head faces west (left) with a sheer brow.
const skyline: [number, number][] = [[0, .46], [.04, .55], [.1, .68], [.14, .71], [.19, .65], [.25, .52], [.31, .49], [.37, .57], [.42, .54], [.48, .43], [.54, .47], [.6, .56], [.645, .6], [.662, .63], [.668, .8], [.674, .89], [.69, .915], [.704, .9], [.714, .82], [.722, .835], [.735, .92], [.752, .93], [.766, .895], [.778, .84], [.792, .815], [.806, .72], [.82, .68], [.85, .66], [.9, .52], [.95, .44], [1, .36]]
// The farther range behind: low and gentle, with no crag of its own.
const distant: [number, number][] = [[0, .5], [.12, .66], [.22, .6], [.34, .72], [.47, .58], [.58, .7], [.7, .55], [.82, .68], [.92, .6], [1, .5]]

const trace = (points: [number, number][], u: number) => {
  let i = 1
  while (i < points.length - 1 && points[i][0] < u) i++
  const [a, b] = [points[i - 1], points[i]]
  return a[1] + (b[1] - a[1]) * T.MathUtils.clamp((u - a[0]) / (b[0] - a[0]), 0, 1)
}
// The crest with its trees and boulders breaking the line.
const crest = (u: number) => trace(skyline, u) + (fbm(u, .5, 90, 1, 581, 3) - .5) * .045

// Spurs (1) and gullies (0) at width u and height h: they fan downhill, each side its own way.
function spur(u: number, h: number) {
  const bend = (fbm(u, h, 7, 3, 582, 3) - .5) * .16 + h * Math.sin(u * 17) * .07
  const main = 1 - Math.abs(fbm(u + bend, h * .5, 30, 2, 583, 2) * 2 - 1)
  const side = 1 - Math.abs(fbm(u + bend * 1.6 + h * .04, h, 84, 6, 584, 2) * 2 - 1)
  return main * main * .7 + side * .3
}

// Bare granite: the head and mane, ragged at the foot.
const crag = (u: number, h: number) => smooth(.655, .668, u) * (1 - smooth(.78, .815, u))
  * smooth(.6, .66, h + (fbm(u, h, 60, 14, 585, 3) - .5) * .32 - (u - .72) * .5)

const haze = [132, 150, 172]
function paint() {
  const wide = 1024, tall = 320
  return canvasMap(wide, tall, c => {
    const image = c.createImageData(wide, tall)
    for (let x = 0; x < wide; x++) {
      const u = x / wide, top = crest(u)
      for (let y = 0; y < tall; y++) {
        const h = 1 - y / tall, under = top - h
        if (under < -.04) { image.data.set([96, 110, 112, 255], (y * wide + x) * 4); continue }
        // Lit from the west: a spur's west face is bright and its east face in shade.
        const light = T.MathUtils.clamp((spur(u + .004, h) - spur(u - .004, h)) * 2.2, -1, 1)
        const clump = fbm(u, h, 260, 80, 586, 3) - .5
        // Dense secondary woodland below, grass and scrub going tawny towards the top.
        const grass = smooth(-.12, .12, fbm(u, h, 22, 9, 587) - .5 + (h - .55) * .55 - .03)
        let tone = mix([44, 62, 48], [128, 116, 80], grass)
        tone = tone.map(t => t + clump * (grass > .5 ? 44 : 78))
        const rock = crag(u, h)
        // Outcrops show here and there on the upper slopes of the rest of the ridge.
        const outcrop = smooth(.66, .72, fbm(u, h, 70, 24, 588, 3)) * smooth(.3, .02, under) * .8
        if (rock > 0 || outcrop > 0) {
          const joint = fbm(u + (fbm(u, h, 40, 10, 589) - .5) * .012, h, 240, 5, 590, 3)
          const ledge = fbm(u, h, 30, 34, 591, 3) - .5
          let stone = mix([172, 158, 140], [108, 102, 98], smooth(.44, .66, joint))
          stone = stone.map(t => t + ledge * 58 + clump * 24)
          // Deep cleft between head and mane, and black water streaks down the brow.
          const cleft = Math.max(0, 1 - Math.abs(u - .716 - (top - h) * .03) / .006) * smooth(.32, .02, under)
          const streak = smooth(.56, .7, fbm(u, h, 190, 2, 592, 2)) * smooth(.02, .2, under)
          stone = mix(mix(stone, [62, 58, 58], streak * .65), [44, 44, 46], cleft)
          tone = mix(tone, stone, Math.max(rock, outcrop))
        }
        const shade = 1 + light * (rock > .5 ? .2 : .34)
        const veil = .2 + .42 * smooth(.45, 0, h) - .06 * rock
        image.data.set([...mix(tone.map(t => t * shade), haze, veil), 255], (y * wide + x) * 4)
      }
    }
    c.putImageData(image, 0, 0)
  })
}

// A hillside standing on y = 0, its crest set back 60 and its spurs standing out of the slope.
function hillside(height: (u: number) => number, wide: number, high: number) {
  const geo = new T.PlaneGeometry(1, 1, 320, 36), p = geo.attributes.position, uv = geo.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) + .5, v = p.getY(i) + .5, top = height(u)
    const swell = v * (1 - v) * 4
    p.setXYZ(i, (u - .5) * wide, v * top * high, -v * v * 60 + (spur(u, v * top) - .45) * 24 * swell)
    uv.setXY(i, u, v * top)
  }
  geo.computeVertexNormals()
  return geo
}

export const ridgeWide = 600, ridgeHigh = 102

export function ridgeHills() {
  const all = new T.Group()
  const map = paint()
  const skin = new T.MeshStandardMaterial({ map, color: '#9ca0a6', emissive: '#080a14', roughness: 1, side: T.DoubleSide })
  all.add(new T.Mesh(hillside(crest, ridgeWide, ridgeHigh), skin))
  // The farther range, flat blue with distance.
  const far = new T.MeshStandardMaterial({ color: '#56657e', emissive: '#2a3448', roughness: 1, side: T.DoubleSide })
  const back = new T.Mesh(hillside(u => trace(distant, u) + (fbm(u, .2, 70, 1, 593, 3) - .5) * .03, ridgeWide, ridgeHigh), far)
  back.position.set(-170, -2, -90)
  back.scale.set(.9, .86, 1)
  all.add(back)
  // A low wooded hill before the western end.
  const r = random(594)
  const wood = canvasMap(256, 128, c => {
    c.fillStyle = '#3c4c40'; c.fillRect(0, 0, 256, 128)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = ['#24362a90', '#52643e90', '#66704a70', '#1c2c2690'][i % 4]
      c.beginPath(); c.arc(r() * 256, r() * 128, .8 + r() * 2.4, 0, 7); c.fill()
    }
  })
  wood.wrapS = wood.wrapT = T.RepeatWrapping
  wood.repeat.set(5, 2)
  const near = new T.Mesh(hillside(u => Math.sin(u * Math.PI) ** .7 * (.8 + fbm(u, .8, 24, 1, 595, 3) * .4), ridgeWide, ridgeHigh), new T.MeshStandardMaterial({ map: wood, roughness: 1, side: T.DoubleSide }))
  near.position.set(-150, -2, 45)
  near.scale.set(.45, .24, .4)
  all.add(near)
  return { group: all, height: crest }
}
