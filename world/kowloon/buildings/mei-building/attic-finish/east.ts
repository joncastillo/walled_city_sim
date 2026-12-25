// The wall along the bed: flattened cartons stood against the damp, a singer's poster under the slung bed and two
// old newspaper pages. After the cardboard behind the bedding in study-6.
import * as T from 'three'
import { block, finish, onWall, papers, sheet } from '../flat-kit'
import { poster } from './poster'
import { walls } from './plan'

const carton = (seed: number) => (c: CanvasRenderingContext2D, W: number, H: number) => {
  c.fillStyle = '#9c7b4c'
  c.fillRect(0, 0, W, H)
  for (let x = 0; x < W; x += 7) { c.fillStyle = x % 14 ? '#6e543018' : '#e8c99014'; c.fillRect(x, 0, 3, H) }
  c.fillStyle = '#5c432428'
  c.fillRect(W * (.3 + seed * .1), 0, 3, H)
  c.strokeStyle = '#2f5a3a99'
  c.fillStyle = '#2f5a3a99'
  c.lineWidth = 4
  c.strokeRect(W * .55, H * .28, W * .3, H * .3)
  c.font = `bold ${Math.round(H * .15)}px "Noto Serif CJK HK", serif`
  c.textAlign = 'center'
  c.fillText(seed ? '生力啤酒' : '出前一丁', W * .32, H * .44)
}

export function east(g: T.Object3D) {
  const w = onWall(g, walls.east)
  // u runs from the window corner. The mat's top is .09 up, the slung bed 1.65.
  sheet(w, .52, .39, .72, .74, -.015, carton(0), .02)
  sheet(w, 1.26, .36, .74, .68, .02, carton(1), .02).position.z = .008
  sheet(w, 1.74, .9, .3, .4, -.04, papers.newsprint(4), .008)
  poster(w, .68, 1.14)
  const tape = finish('#c9ae6c', .5)
  for (const x of [-1, 1]) for (const y of [-1, 1]) block(w, [.68 + x * .16, 1.14 + y * .235, .012], [.06, .022, .002], tape).rotation.z = -x * y * .75
}
