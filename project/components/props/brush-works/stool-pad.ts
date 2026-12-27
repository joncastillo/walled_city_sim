// A home-made stool cushion: two layers of cloth stuffed with rag or fibre, piped round the edge, sat hollow in the
// middle, patched and grimed. Sits with its flat underside at y = 0, centred on the origin. Inferred.
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Metres covered by one width of the cloth sheet, enough for the whole cushion without a repeat.
const sheet = .36
// The section from the middle of the top, over the rim, to the edge underneath: [share of the way out, height].
const section: [number, number][] = [[.04, .019], [.2, .0205], [.4, .025], [.6, .0305], [.76, .032], [.88, .028], [.96, .021],
  [1, .013], [.985, .0065], [.95, .0018], [.89, 0]]
const rim = 7, around = 64

type Cover = 'hessian' | 'cotton'
const made = new Map<Cover, T.MeshStandardMaterial>()

function cloth(cover: Cover) {
  let m = made.get(cover)
  if (m) return m
  const size = 512, step = 4, sack = cover === 'hessian'
  // The weave alone, for relief: warp and weft taking turns on top.
  const weave = (c: CanvasRenderingContext2D, light: string, dark: string) => {
    const r = random(sack ? 631 : 632)
    for (let y = 0; y < size; y += step) for (let x = 0; x < size; x += step) {
      const over = (x + y) / step % 2 === 0
      c.fillStyle = dark; c.fillRect(x, y, step, step)
      c.fillStyle = light; c.globalAlpha = .55 + r() * .45
      c.fillRect(x, y, over ? step : step - 1.5, over ? step - 1.5 : step)
      c.globalAlpha = 1
    }
  }
  const map = canvasMap(size, size, c => {
    const r = random(sack ? 641 : 642), mid = size / 2
    weave(c, sack ? '#a58f66' : '#66747c', sack ? '#74603f' : '#465158')
    // Slubs: thick threads running with the weave.
    for (let i = 0; i < 150; i++) {
      c.fillStyle = r() < .5 ? 'rgba(232,214,172,.3)' : 'rgba(52,36,18,.3)'
      const long = 10 + r() * 40, flat = r() < .5
      c.fillRect(r() * size, r() * size, flat ? long : 2, flat ? 2 : long)
    }
    const blot = (x: number, y: number, d: number, tone: string, alpha: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, d)
      g.addColorStop(0, 'rgba(' + tone + ',' + alpha + ')'); g.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = g; c.fillRect(x - d, y - d, d * 2, d * 2)
    }
    // Darkened and greased where someone sits all day, with old spills round it.
    blot(mid, mid + 8, 120, '48,32,16', .55)
    for (let i = 0; i < 40; i++) blot(mid + (r() - .5) * 330, mid + (r() - .5) * 330, 6 + r() * r() * 46, '56,36,16', .12 + r() * .28)
    // The rim rubbed pale.
    for (let i = 0; i < 70; i++) {
      const a = r() * 6.3, d = 128 + r() * 30
      blot(mid + Math.cos(a) * d, mid + Math.sin(a) * d, 4 + r() * 14, '226,210,172', .1 + r() * .25)
    }
    // A patch of other cloth sewn over a split, off centre.
    c.save()
    c.translate(mid + 62, mid - 48); c.rotate(.22)
    c.fillStyle = sack ? 'rgba(84,92,96,.88)' : 'rgba(128,108,76,.88)'; c.fillRect(-40, -32, 80, 64)
    for (let y = -32; y < 32; y += 4) { c.fillStyle = 'rgba(20,14,8,.22)'; c.fillRect(-40, y, 80, 1.5) }
    c.strokeStyle = 'rgba(232,220,188,.85)'; c.lineWidth = 2.5; c.setLineDash([7, 6]); c.strokeRect(-35, -27, 70, 54)
    c.restore()
    // Stray bristles caught in the weave.
    for (let i = 0; i < 130; i++) {
      const x = r() * size, y = r() * size, a = r() * 6.3, long = 6 + r() * 16
      c.strokeStyle = 'rgba(214,180,112,' + (.35 + r() * .5) + ')'; c.lineWidth = 1
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * long, y + Math.sin(a) * long); c.stroke()
    }
  })
  const bumpMap = canvasMap(size, size, c => weave(c, '#c8c8c8', '#505050'))
  bumpMap.colorSpace = T.NoColorSpace
  m = new T.MeshStandardMaterial({ map, bumpMap, bumpScale: .8, roughness: .96 })
  m.name = 'stool-pad-' + cover
  made.set(cover, m)
  return m
}

// Half the width and depth, and how square the outline is: 2 is an oval, higher numbers squarer.
export type PadShape = { wide: number, deep: number, square: number }

// A point on the piped edge at angle a, so ties can start there.
export function padEdge({ wide, deep, square }: PadShape, a: number) {
  const c = Math.cos(a), s = Math.sin(a)
  const out = (Math.abs(c / wide) ** square + Math.abs(s / deep) ** square) ** (-1 / square)
  return new T.Vector3(c * out, section[rim][1], s * out)
}

export function stoolPad(shape: PadShape, seed: number) {
  const r = random(seed * 17 + 5), turn = r() * 6.3
  const position: number[] = [], uv: number[] = [], index: number[] = []
  const edge: T.Vector3[] = []
  const vertex = (x: number, y: number, z: number, run: number, a: number) => {
    position.push(x, y, z)
    // Unrolled from the middle outwards, so the weave keeps its size over the rim.
    uv.push(.5 + Math.cos(a) * run / sheet, .5 - Math.sin(a) * run / sheet)
  }
  vertex(0, .0188, 0, 0, 0)
  for (let i = 0; i < around; i++) {
    const a = i / around * Math.PI * 2, far = padEdge(shape, a)
    let run = 0, lastOut = 0, lastY = .0188
    section.forEach(([t, high], k) => {
      // Uneven stuffing, and creases gathering toward the edge.
      const lump = 1 + .1 * Math.sin(2 * a + turn) * t + .06 * Math.sin(5 * a - turn * 2) * t
      const crease = 1 - .06 * Math.max(0, Math.sin(11 * a + turn * 3)) ** 4 * Math.abs(Math.sin(2 * a + turn)) * Math.max(0, 1 - Math.abs(t - .9) * 4)
      const x = far.x * t * crease, z = far.z * t * crease, y = high * lump, out = Math.hypot(x, z)
      run += Math.hypot(out - lastOut, y - lastY)
      lastOut = out; lastY = y
      vertex(x, y, z, run, a)
      if (k === rim) edge.push(new T.Vector3(x * 1.008, y, z * 1.008))
    })
  }
  const n = section.length, at = (i: number, k: number) => 1 + (i % around) * n + k
  for (let i = 0; i < around; i++) {
    index.push(0, at(i + 1, 0), at(i, 0))
    for (let k = 0; k < n - 1; k++) index.push(at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k), at(i + 1, k + 1), at(i, k + 1))
  }
  const body = new T.BufferGeometry()
  body.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  body.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  body.setIndex(index)
  body.computeVertexNormals()

  const path = new T.CatmullRomCurve3(edge, true), piping = new T.TubeGeometry(path, around * 2, .0026, 6, true)
  const along = piping.attributes.uv, length = path.getLength()
  for (let i = 0; i < along.count; i++) along.setXY(i, along.getX(i) * length / sheet, along.getY(i) * .016 / sheet)

  const mesh = new T.Mesh(mergeGeometries([body, piping]), cloth(seed % 2 ? 'cotton' : 'hessian'))
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}
