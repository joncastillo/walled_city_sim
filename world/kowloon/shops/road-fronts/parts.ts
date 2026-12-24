import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { glossEnamel } from '../../../../materials/enamel'
import { weather } from '../../north-block/road-grime'
import { kit, tone } from '../../north-block/road-kit'

// What the road shop fronts share. A front is built facing +z with its wall at z 0 and the pavement top at y .09.
export { kit, tone }
export type Kit = ReturnType<typeof kit>
export const floor = .09
export const FONT = '"DFKai-SB", "KaiTi", "SignBrush", serif'

export function lettered(w: number, h: number, ground: string, ink: string, lines: [string, number, number, number][], seed: number, extra?: (c: CanvasRenderingContext2D) => void, wear = .5) {
  return new T.MeshStandardMaterial({ roughness: .7, map: canvasMap(w, h, c => {
    c.fillStyle = ground; c.fillRect(0, 0, w, h)
    extra?.(c)
    c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'
    for (const [text, size, x, y] of lines) { c.font = '900 ' + size + 'px ' + (text.charCodeAt(0) < 128 ? 'Georgia, serif' : FONT); c.fillText(text, x, y) }
    weather(c, w, h, seed, wear)
  }) })
}

export const iron = () => tone('#3b3d3a', .6)
export const wood = () => tone('#7c6242', .9, 2)
export const steel = () => tone('#9a9d98', .35)

// The painted name board hung out over the opening on two flat iron straps, clear of the tube lamp behind it.
export function board(k: Kit, w: number, ground: string, ink: string, name: string, small: string, seed: number) {
  const wide = Math.min(w, 2.6)
  k.box(lettered(768, 160, ground, ink, [[name, 104, 384, 70], [small, 26, 384, 138]], seed, c => { c.strokeStyle = ink; c.lineWidth = 6; c.strokeRect(8, 8, 752, 144) }), 0, 2.84, .66, wide, .5, .03)
  k.box(wood(), 0, 2.84, .643, wide + .04, .54, .012)
  // A batten under the face and the screw heads that hold the board to its frame.
  k.box(wood(), 0, 2.575, .665, wide + .06, .025, .045)
  for (const x of [-wide / 2 + .06, 0, wide / 2 - .06]) for (const y of [2.63, 3.05]) k.tube(iron(), x, y, .678, .012, .012, .006).rotation.x = Math.PI / 2
  for (const s of [-1, 1]) k.box(iron(), s * (wide / 2 - .2), 2.98, .37, .03, .02, .56)
}

// A canvas blind on iron stays: it sags between them, and ends in a scalloped valance that may carry lettering.
// The lower edge stays well over head height.
export function blind(k: Kit, w: number, a: string, b: string, words = '') {
  const paint = (scallop: boolean) => new T.MeshStandardMaterial({ roughness: .95, side: T.DoubleSide, alphaTest: .5, map: canvasMap(1024, scallop ? 80 : 384, c => {
    const h = scallop ? 80 : 384, r = random(scallop ? 41 : 40)
    for (let i = 0; i < 16; i++) { c.fillStyle = i % 2 ? b : a; c.fillRect(i * 64, 0, 64, h) }
    for (let y = 0; y < h; y += 3) { c.fillStyle = 'rgba(30,26,18,.07)'; c.fillRect(0, y, 1024, 1) }
    for (let x = 0; x < 1024; x += 3) { c.fillStyle = 'rgba(255,250,230,.05)'; c.fillRect(x, 0, 1, h) }
    // Widths of canvas sewn edge to edge, rain tide marks and dirt held in the fold at the front.
    c.fillStyle = 'rgba(40,30,16,.32)'; for (let x = 256; x < 1024; x += 256) c.fillRect(x, 0, 3, h)
    for (let i = 0; i < 26; i++) {
      const x = r() * 1024, y = r() * h, s = 8 + r() * (scallop ? 24 : 60), g = c.createRadialGradient(x, y, s * .5, x, y, s)
      g.addColorStop(0, 'rgba(92,66,34,.12)'); g.addColorStop(.85, 'rgba(92,66,34,.2)'); g.addColorStop(1, 'rgba(92,66,34,0)')
      c.fillStyle = g; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
    weather(c, 1024, h, scallop ? 12 : 9, .45)
    if (!scallop) return
    c.fillStyle = '#8e2016'; c.font = '900 40px ' + FONT; c.textAlign = 'center'; c.textBaseline = 'middle'
    for (const [i, char] of [...words].entries()) c.fillText(char, 512 + (i - (words.length - 1) / 2) * 120, 29)
    // Cut the lower edge into tongues, bound with tape.
    c.globalCompositeOperation = 'destination-out'
    for (let x = 0; x <= 1024; x += 64) { c.beginPath(); c.ellipse(x, 84, 20, 30, 0, 0, 7); c.fill() }
    c.globalCompositeOperation = 'source-atop'
    c.fillStyle = 'rgba(120,40,28,.8)'; c.fillRect(0, 0, 1024, 6)
  }) })
  const slope = .6, deep = .8, mid = [0, 2.25, 1.06] as const
  const sheet = new T.PlaneGeometry(w, deep, 32, 8), p = sheet.attributes.position
  // Slack cloth dips between the three stays and along the free run.
  const sag = (x: number) => -.028 * Math.sin(((x / w + .5) * 2 % 1) * Math.PI) ** 2
  for (let i = 0; i < p.count; i++) p.setZ(i, sag(p.getX(i)) * (1 - Math.abs(p.getY(i)) / deep) * 1.6 + sag(p.getX(i)) * .3)
  sheet.computeVertexNormals()
  k.add(sheet, paint(false), ...mid).rotation.x = -Math.PI / 2 + slope
  for (const s of [-1, 0, 1]) { const stay = k.box(iron(), s * (w / 2 - .03), mid[1] - .022, mid[2], .02, .02, deep); stay.rotation.x = slope }
  const y = mid[1] - Math.sin(slope) * deep / 2, z = mid[2] + Math.cos(slope) * deep / 2
  k.tube(iron(), 0, y - .006, z, .012, .012, w + .02).rotation.z = Math.PI / 2
  const valance = new T.PlaneGeometry(w, .15, 48, 2), v = valance.attributes.position
  for (let i = 0; i < v.count; i++) v.setXYZ(i, v.getX(i), v.getY(i) + sag(v.getX(i)) * .3, Math.sin(v.getX(i) * 11) * .012 * (.075 - v.getY(i)) / .15)
  valance.computeVertexNormals()
  k.add(valance, paint(true), 0, y - .08, z + .008)
}

// A soft wisp of steam: crossed cards, so it holds its shape from any side.
let vapour: T.Material | undefined
export function steam(k: Kit, x: number, y: number, z: number, size: number, seed: number) {
  vapour ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, color: '#8f9492', map: canvasMap(128, 256, c => {
    const r = random(61)
    c.clearRect(0, 0, 128, 256)
    for (let i = 0; i < 90; i++) {
      const t = r(), px = 64 + Math.sin(t * 7) * 18 + (r() - .5) * 30 * (1 - t * .4), py = 232 - t * 200, s = 6 + t * 20 + r() * 8
      const g = c.createRadialGradient(px, py, 0, px, py, s)
      g.addColorStop(0, 'rgba(255,255,255,' + .09 * (1 - t) + ')'); g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g; c.fillRect(px - s, py - s, s * 2, s * 2)
    }
  }) })
  for (const turn of [0, 1.05, 2.1]) k.add(new T.PlaneGeometry(size, size * 2), vapour, x, y + size, z).rotation.y = turn + seed
}

const lathe = (points: number[][], sides = 28) => new T.LatheGeometry(points.map(([x, y]) => new T.Vector2(x, y)), sides)

// A nest of enamel basins turned on their sides edge to the street, blue rimmed with a red double happiness.
export function basins(k: Kit, x: number, z: number) {
  const inside = glossEnamel('#dfddd0', { chips: .35, roughness: .18 }), rim = tone('#27517f', .25)
  for (let i = 0; i < 6; i++) {
    const y = floor + i * .035
    k.add(lathe([[0, .004], [.12, .004], [.14, .012], [.19, .08], [.205, .084], [.19, .088], [.182, .078], [.134, .018], [0, .012]], 36), inside, x + (i % 2) * .008, y, z)
    k.add(new T.TorusGeometry(.198, .0055, 6, 40).rotateX(Math.PI / 2), rim, x + (i % 2) * .008, y + .086, z)
  }
  const joy = lettered(128, 128, '#dfddd0', '#b3261e', [['\u{56cd}', 86, 64, 68]], 55, undefined, .2)
  k.add(new T.CircleGeometry(.07, 24).rotateX(-Math.PI / 2), joy, x + .008, floor + .19, z)
}
