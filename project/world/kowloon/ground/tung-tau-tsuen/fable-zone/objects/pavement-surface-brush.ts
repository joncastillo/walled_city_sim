import * as T from 'three'
import type { Bag, Rect } from './lot-9-kit'

// Small drawing tools shared by the pavement's painted layers, and the one way a flat piece is laid on the slabs.
export type C = CanvasRenderingContext2D
export type R = () => number
export const pick = <X>(r: R, list: X[]) => list[Math.floor(r() * list.length)]
export const ink = (rgb: string, alpha: number) => 'rgba(' + rgb + ',' + alpha.toFixed(3) + ')'

// Draw inside one rectangle of an atlas and nowhere else.
export function clipped(c: C, [x, y, w, h]: Rect, draw: () => void) {
  c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); draw(); c.restore()
}

// The wandering edge of a spill: how far the outline stands from the middle at each of n points round it.
export function outline(r: R, rough = .25, n = 36) {
  const p1 = r() * 6.3, p2 = r() * 6.3, p3 = r() * 6.3
  return Array.from({ length: n }, (_, i) => { const a = i / n * 6.283; return 1 + rough * (Math.sin(a * 2 + p1) * .45 + Math.sin(a * 3 + p2) * .3 + Math.sin(a * 7 + p3) * .14 + (r() - .5) * .22) })
}
export function trace(c: C, cx: number, cy: number, rx: number, ry: number, edge: number[], scale = 1) {
  c.beginPath()
  edge.forEach((k, i) => { const a = i / edge.length * 6.283; c.lineTo(cx + Math.cos(a) * rx * k * scale, cy + Math.sin(a) * ry * k * scale) })
  c.closePath()
}

// A liquid that dried where it lay: pale in the body, darker toward the middle, with a tide line at each edge it held.
export function spill(c: C, cx: number, cy: number, rx: number, ry: number, r: R, rgb: string, strength: number, rough = .25) {
  const edge = outline(r, rough)
  for (let k = 0; k < 4; k++) { trace(c, cx, cy, rx, ry, edge, 1 - k * .2); c.fillStyle = ink(rgb, strength * .3); c.fill() }
  for (const [scale, a] of [[1, .7], [.82, .3]] as const) { trace(c, cx, cy, rx, ry, edge, scale); c.strokeStyle = ink(rgb, strength * a); c.lineWidth = 1 + r() * 1.6; c.stroke() }
}

// Fade what is drawn to nothing toward the edges of its rectangle, so a soft stain never ends in a straight cut.
export function feather(c: C, [x, y, w, h]: Rect, px: number) {
  c.save(); c.globalCompositeOperation = 'destination-out'
  const sides: [number, number, number, number, number, number, number, number][] = [[x, y, x + px, y, x, y, px, h], [x + w, y, x + w - px, y, x + w - px, y, px, h], [x, y, x, y + px, x, y, w, px], [x, y + h, x, y + h - px, x, y + h - px, w, px]]
  for (const [x0, y0, x1, y1, fx, fy, fw, fh] of sides) {
    const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)')
    c.fillStyle = g; c.fillRect(fx, fy, fw, fh)
  }
  c.restore()
}

// Lay one rectangle of a drawing flat on the pavement: w along the road, d across it, `spin` about the vertical.
// With no spin the top of the drawing lies toward the kerb (-z).
export function lay(b: Bag, m: T.Material, [rx, ry, rw, rh]: Rect, x: number, z: number, w: number, d: number, y: number, spin = 0, tint = '#ffffff') {
  const map = (m as T.MeshStandardMaterial).map!.image as { width: number, height: number }
  const geo = b.put(m, new T.PlaneGeometry(w, d), { at: [x, y, z], turn: [-Math.PI / 2, 0, spin], tint, fixedUV: true }), uv = geo.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (rx + uv.getX(i) * rw) / map.width, 1 - (ry + (1 - uv.getY(i)) * rh) / map.height)
}
