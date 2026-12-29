import * as T from 'three'
import { cloth, worn } from '../../household/cloth/print'
import { contact } from './contact'

const turn = 40, steps = 104
const ties = [-.17, .17]

// Keep the stripes on the grain. The tide line runs across them at the end
// that stood in water. The outer turn uses less than one repeat length.
function ticking() {
  const material = cloth('rubbish-mattress', 768, 1024, (c, r) => {
    c.fillStyle = '#aca187'
    c.fillRect(0, 0, 768, 1024)
    for (let x = 14; x < 768; x += 64) {
      c.fillStyle = '#555f70'
      c.fillRect(x, 0, 13, 1024)
      c.fillRect(x + 19, 0, 3, 1024)
      c.fillStyle = '#817f78'
      c.fillRect(x - 5, 0, 2, 1024)
    }
    for (let y = 0; y < 1024; y++) {
      const edge = 615 + 22 * Math.sin(y * .019) + 9 * Math.sin(y * .082) + r() * 6
      const wet = c.createLinearGradient(edge - 20, 0, edge + 120, 0)
      wet.addColorStop(0, '#59381a00')
      wet.addColorStop(.16, '#59381a70')
      wet.addColorStop(.25, '#59381a43')
      wet.addColorStop(1, '#392814a8')
      c.fillStyle = wet
      c.fillRect(0, y, 768, 1)
    }
    worn(c, r, 768, 1024, 3)
  }, .7)
  material.vertexColors = true
  return material
}

// A cord pulled taut spans the step at the loose edge. Intersect successive
// supporting lines round the compressed section, allowing for the cord radius.
function binding(g: T.Object3D, rim: T.Vector3[]) {
  const count = 48, da = Math.PI * 2 / count
  const support = Array.from({ length: count }, (_, i) => {
    const a = i * da
    return .0046 + Math.max(...rim.map(p => p.y * Math.cos(a) + p.z * Math.sin(a)))
  })
  const path = support.map((d, i) => {
    const a = i * da, offset = (support[(i + 1) % count] - d * Math.cos(da)) / Math.sin(da)
    return new T.Vector3(rim[0].x, d * Math.cos(a) - offset * Math.sin(a), d * Math.sin(a) + offset * Math.cos(a))
  })
  const cord = new T.TubeGeometry(new T.CatmullRomCurve3(path, true), 72, .0029, 6, true)
  g.add(new T.Mesh(cord, twine))
}
const twine = new T.MeshStandardMaterial({ color: '#735537', roughness: .92 })

// Metres, long axis X. Both skins and the folded binding at each end
// share a section so the piping follows the creases right round the coil.
export function mattressRoll(g: T.Group, r: () => number) {
  // Preserve the pile generator's sequence from the old stain and tuft samples.
  if (!madeTicking) {
    for (let i = 0; i < 90 * 5; i++) r()
    madeTicking = ticking()
  }
  const phase = r() * 6.28
  for (let i = 1; i < 7 * 6; i++) r()

  const half = [0, .045, .09, .125, .15, .162, .17, .178, .19, .215, .245, .27, .282, .288, .291, .293]
  const across = [...half.slice(1).reverse().map(x => -x), ...half]
  const width = across.length
  const pos: number[] = [], uv: number[] = [], colors: number[] = [], indices: number[] = []
  const rims: T.Vector3[][] = [[], []]
  const quad = (a: number, b: number, c: number, d: number) => indices.push(a, c, b, a, d, c)
  // Measure from the exposed lip back along the centre of the padding.
  const angleStep = Math.PI * 2 / turn
  for (let i = 0; i <= steps; i++) {
    const a = (i - steps) * angleStep - 1
    const radius = .035 + .095 * i / steps
    const length = (steps - i) * angleStep * ((radius + .13) / 2 - .0145)
    const base = pos.length / 3
    for (const inner of [false, true]) {
      for (const x of across) {
        const end = Math.abs(x), distance = end - .17
        const pinch = Math.exp(-((distance / .022) ** 2))
        const hem = Math.max(0, (end - .282) / .011)
        const fold = Math.sin(5 * a + x * 32 + phase) + .5 * Math.sin(9 * a - x * 58)
        const ripple = .003 * fold * (1 - pinch) + .004 * Math.sin(19 * x + phase)
        const lip = Math.max(0, 1 - (steps - i) / 2)
        const inset = .008 * hem ** 3 + .005 * lip ** 2
        const depth = inner ? .029 - inset : inset
        const radial = (radius - depth) * (1 - .12 * pinch + ripple / .13)
        const drift = hem * (.004 * Math.sin(a * 3 + phase) + .002 * Math.cos(a * 7))
        const y = .101 + radial * Math.sin(a) * .83
        const p = new T.Vector3(x + drift, .002 + .5 * (y + Math.hypot(y, .005)), -radial * Math.cos(a) * 1.04)
        const tie = ties.indexOf(x)
        if (!inner && tie >= 0 && i >= steps - turn) rims[tie].push(p)
        pos.push(p.x, p.y, p.z)
        uv.push(.5 + x / .62, .98 - length / .82)
        const shade = (.66 + .34 * Math.min(1, p.y / .045)) * (1 - .26 * pinch) * (inner ? .68 : 1)
        const tint = hem > .45 ? [.21, .28, .42] : [1, 1, 1]
        colors.push(...tint.map(channel => channel * shade))
      }
    }
    if (i) {
      const prev = base - width * 2
      for (let j = 1; j < width; j++) {
        const b = base + j, p = prev + j
        quad(p - 1, p, b, b - 1)
        quad(p + width, p + width - 1, b + width - 1, b + width)
      }
      quad(prev, base, base + width, prev + width)
      const b = base + width - 1, p = prev + width - 1
      quad(b, p, p + width, b + width)
    }
    if (!i || i === steps) for (let j = 1; j < width; j++) {
      const b = base + j
      if (i) quad(b - 1, b, b + width, b + width - 1)
      else quad(b, b - 1, b + width - 1, b + width)
    }
  }
  const roll = new T.BufferGeometry()
  roll.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  roll.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  roll.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  roll.setIndex(indices)
  roll.computeVertexNormals()
  g.add(new T.Mesh(roll, madeTicking))
  for (const rim of rims) binding(g, rim)
  contact(g, .68, .29, .0004)
}
let madeTicking: T.Material | undefined

// The wall is at X = 0. Find the shallowest clear spot along the foot of
// the heap, keeping the long axis parallel to the wall.
export function placeMattress(pile: T.Group, stand: T.Group, length: number) {
  const boxes: T.Box3[] = []
  pile.updateMatrixWorld(true)
  pile.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    if (!part.geometry.boundingBox) part.geometry.computeBoundingBox()
    const box = part.geometry.boundingBox.clone().applyMatrix4(part.matrixWorld)
    if (box.max.y > .0104 && box.min.y < .22) boxes.push(box)
  })
  boxes.sort((a, b) => a.min.x - b.min.x)
  stand.rotation.y = -Math.PI / 2
  const preferred = stand.position.z
  const span = Math.max(0, length / 2 - .3)
  let best = Infinity
  for (let step = -4; step <= 4; step++) {
    const z = span * step / 4
    let x = .14
    for (const box of boxes) {
      if (box.max.z < z - .3 || box.min.z > z + .3) continue
      if (box.min.x > x + .14) break
      x = Math.max(x, box.max.x + .14)
    }
    const cost = x + .08 * Math.abs(z - preferred)
    if (cost < best) {
      best = cost
      stand.position.set(x, .01, z)
    }
  }
  pile.add(stand)
}
