import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import type { Frame, Soup } from './lane-window-parts'

export type WindowParts = Soup & {
  add(geometry: T.BufferGeometry, color: string, x: number, y: number, z: number, yaw: number): void
}

// Section in metres, measured out from the render and down from the opening.
// The fall, broken edges and underside drip groove are inferred.
export function sill(parts: WindowParts, at: Frame['at'], yaw: number, bottom: number, color: string) {
  const section = new T.Shape()
  section.moveTo(.002, -.004)
  section.lineTo(.221, -.018)
  section.lineTo(.23, -.028)
  section.lineTo(.23, -.081)
  section.lineTo(.224, -.087)
  section.lineTo(.202, -.087)
  section.lineTo(.198, -.077)
  section.lineTo(.19, -.077)
  section.lineTo(.186, -.087)
  section.lineTo(.002, -.087)
  section.closePath()
  const slab = new T.ExtrudeGeometry(section, { depth: 1.38, bevelEnabled: false })
  slab.rotateY(-Math.PI / 2).translate(.69, 0, 0)
  const [x, z] = at(0, 0)
  parts.add(mergeVertices(slab), color, x, bottom, z, yaw)
}

// A towel over a pole, with unequal hanging ends. The fold stays just outside
// the bamboo. The ripples spread out below the fold and pull up the hem.
function towel(width: number, drop: number, phase: number) {
  const positions: number[] = [], uv: number[] = [], indices: number[] = []
  const columns = 10
  const row = (angle: number, fall: number) => {
    const start = positions.length / 3
    for (let i = 0; i <= columns; i++) {
      const t = i / columns
      const wave = Math.sin(phase + 13 * t)
      const radius = .019 + fall * (.046 + .024 * wave)
      const y = .019 * Math.sin(angle) - fall * (drop - .014 * wave + .034 * (t - .5))
      positions.push(radius * Math.cos(angle), y, t * width)
      uv.push(t, (Math.PI - angle) / Math.PI * .1 + (angle > Math.PI / 2 ? -fall : fall))
      if (start && i) {
        const b = start + i, a = b - columns - 1
        indices.push(a - 1, a, b, a - 1, b, b - 1)
      }
    }
  }
  row(Math.PI, .76)
  row(Math.PI, .28)
  for (let k = 6; k >= 0; k--) row(k * Math.PI / 6, 0)
  row(0, .36)
  row(0, 1)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(indices)
  g.computeVertexNormals()
  return g
}

// As in road-washing.ts, iron sockets carry bamboo below the concrete.
// Keep the whole fitting within the old 95 cm projection.
export function dryingPoles(parts: WindowParts, at: Frame['at'], yaw: number, bottom: number,
  pick: (key: number) => number, dyes: string[]) {
  const axis = bottom - .122
  for (const side of [-1, 1]) {
    const [x, z] = at(side * .36, 0)
    const add = (g: T.BufferGeometry, color: string) => parts.add(g, color, x, axis, z, yaw)
    const shaft = (from: number, to: number, base: number, tip: number, color: string) => {
      const g = new T.CylinderGeometry(tip, base, to - from, 10)
      add(g.rotateX(Math.PI / 2).translate(0, 0, (from + to) / 2), color)
    }
    add(new T.BoxGeometry(.078, .066, .006).translate(0, 0, .005), '#594a40')
    shaft(.009, .157, .03, .026, '#57463a')
    shaft(.158, .195, .028, .029, '#80563a')
    const end = .905 + pick(42 + side) * .043
    shaft(.196, end, .017, .013, pick(46 + side) < .5 ? '#b0965e' : '#927342')
    shaft(end + .001, end + .002, .012, .012, '#604328')
    for (let j = 0; j < 2; j++) {
      const key = 50 + (side + 1) * 5 + j * 5
      if (pick(key) > .62) continue
      const width = .203 + .065 * pick(key + 1)
      const cloth = towel(width, .29 + .26 * pick(key + 2), pick(key + 3) * 6)
      add(cloth.translate(0, 0, .278 + j * .317), dyes[Math.floor(pick(key + 4) * dyes.length)])
    }
  }
}
