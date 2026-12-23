import * as T from 'three'
import { random, rod, wire, type XYZ } from '../../../engine/objects'
import { aged } from '../../../materials/oxidation'
import { canvasMap } from '../../../materials/canvas-map'

export type FallenSheet = {
  // Metres. The ridges run along Z.
  width: number, length: number,
  // Height of the -X edge, which rests on a wall. The +X edge lies on the floor, y = 0.
  rest: number,
  seed?: number,
}

// A corrugated sheet that has come down off its rails: creased across, one corner folded up,
// old nail holes along the laps and the tie wire still through two of them.
export function fallenSheet({ width, length, rest, seed = 12 }: FallenSheet) {
  const r = random(seed), g = new T.Group()
  const geometry = new T.PlaneGeometry(width, length, Math.round(width / .076) * 8, 40).rotateX(-Math.PI / 2)
  const sheet = new T.Mesh(geometry, rustedZinc(width, length, seed))
  const run = Math.sqrt(width * width - rest * rest), slope = Math.asin(rest / width)
  // Where a point of the flat sheet ends up. u and v are its own metres across and along.
  const shape = (u: number, v: number, lift = 0): XYZ => {
    const across = u / width + .5
    const ridge = .017 * Math.sin(u / .076 * Math.PI * 2)
    // A crease across the sheet where it hit, and a smaller dent near one end.
    const fromCrease = v - length * .14 - u * .22
    const crease = .085 * Math.exp(-Math.abs(fromCrease) / .09) * (.35 + .65 * across)
    const dent = -.035 * Math.exp(-((u - .1) ** 2 + (v + length * .27) ** 2) / .012)
    // The corner nearest the walker curls back over itself.
    const curl = Math.max(0, u / width + v / length - .68)
    const along = v + (Math.abs(v) > length / 2 - .001 ? .014 * Math.sin(u * 47) + .008 * Math.sin(u * 113) : 0)
    const y = (1 - across) * rest + ridge * Math.cos(slope) + crease + dent + curl * curl * 2.4 + lift
    return [-run / 2 + across * run + ridge * Math.sin(slope) - curl * curl * .5, Math.max(.004 + lift, y + .02), along]
  }
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i), v = position.getZ(i)
    position.setXYZ(i, ...shape(u, v))
    uv.setXY(i, u / width + .5, v / length + .5)
  }
  geometry.computeVertexNormals()
  g.add(sheet)
  // The rolled-over cut edges catch the light and show the thickness.
  const edge = aged('#8a6a52')
  for (const v of [-length / 2, length / 2]) {
    const line: XYZ[] = []
    for (let i = 0; i <= 96; i++) line.push(shape(width * (i / 96 - .5), v, .001))
    wire(g, line, .0028, edge)
  }
  for (const u of [-width / 2, width / 2]) {
    const line: XYZ[] = []
    for (let i = 0; i <= 40; i++) line.push(shape(u, length * (i / 40 - .5), .001))
    wire(g, line, .0034, edge)
  }
  const hole = new T.MeshStandardMaterial({ color: '#0d0a08', roughness: 1 })
  const rust = aged('#6e3f24')
  for (const v of [-length * .44, -length * .04, length * .43]) for (let n = 0; n < 4; n++) {
    // On the crowns of the ridges, where roofers nail.
    const u = (Math.round((width * (n / 3.4 - .44)) / .076 - .25) + .25) * .076
    const [x, y, z] = shape(u, v)
    rod(g, [x, y - .002, z], [x, y + .0025, z], .009, rust, 9)
    rod(g, [x, y, z], [x, y + .0035, z], .0045, hole, 8)
  }
  const jute = new T.MeshStandardMaterial({ color: '#8a744e', roughness: 1 })
  for (const [u, v] of [[width * .27, -length * .44], [width * .05, length * .43]]) {
    const [x, y, z] = shape(u, v)
    wire(g, [[x, y, z], [x + .02, y + .045, z + .01], [x + .07, y + .012, z + .05], [x + .1, Math.max(.008, y - .03), z + .13], [x + .08, Math.max(.008, y - .05), z + .2]], .0032, jute)
    for (let i = 0; i < 5; i++) wire(g, [[x + .08, Math.max(.008, y - .05), z + .2], [x + .06 + r() * .06, Math.max(.006, y - .06), z + .23 + r() * .03]], .0009, jute)
  }
  return g
}

// Old galvanising gone dull, with rust eating in from the cut edges, the troughs and the laps.
function rustedZinc(width: number, length: number, seed: number) {
  const W = 384, H = Math.round(W * length / width), r = random(seed * 7)
  const map = canvasMap(W, H, c => {
    c.fillStyle = '#8b908c'
    c.fillRect(0, 0, W, H)
    const blot = (x: number, y: number, size: number, rgb: string, strength: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, size)
      g.addColorStop(0, 'rgba(' + rgb + ',' + strength + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)')
      c.fillStyle = g
      c.fillRect(x - size, y - size, size * 2, size * 2)
    }
    for (let i = 0; i < 260; i++) blot(r() * W, r() * H, 10 + r() * 34, r() < .5 ? '190,196,192' : '66,70,68', .3)
    for (let i = 0; i < 46; i++) {
      // Rust gathers along the ends and the two sides.
      const side = r() < .5, x = side ? (r() < .5 ? r() * r() : 1 - r() * r()) * W : r() * W
      const y = side ? r() * H : (r() < .5 ? r() * r() * .35 : 1 - r() * r() * .35) * H
      const size = 12 + r() ** 2 * 58
      blot(x, y, size, '122,66,30', .85)
      for (let k = 0; k < 22; k++) blot(x + (r() - .5) * size * 1.6, y + (r() - .5) * size * 1.6, 2 + r() * 7, r() < .6 ? '96,44,18' : '160,96,44', .8)
    }
    const troughs = Math.round(width / .076)
    for (let i = 0; i < 150; i++) {
      const x = (Math.floor(r() * troughs) + .72) / troughs * W, y = r() * H, long = 30 + r() * 190
      const g = c.createLinearGradient(0, y, 0, y + long)
      g.addColorStop(0, 'rgba(112,58,26,.6)'); g.addColorStop(1, 'rgba(112,58,26,0)')
      c.fillStyle = g
      c.fillRect(x + (r() - .5) * 8, y, 2 + r() * 7, long)
    }
    for (let i = 0; i < 5000; i++) {
      c.fillStyle = r() < .5 ? 'rgba(30,22,16,.4)' : 'rgba(206,208,200,.3)'
      c.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: .58, metalness: .4, side: T.DoubleSide })
}
