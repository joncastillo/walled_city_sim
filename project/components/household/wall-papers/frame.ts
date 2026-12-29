// A small moulded picture frame: worn dark wood, a tarnished brass bead and a pasted paper back. Metres, centred on
// the origin, facing +Z.
import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'

// Four mitred rails of one moulded section. `steps` run from the outer back edge inwards: [inset, height].
// The texture runs along each rail (u, one repeat in .25 m) and across the section (v, one repeat in .04 m).
export function rails(w: number, h: number, steps: [number, number][], material: T.Material) {
  const points: number[] = [], uv: number[] = []
  let across = 0
  for (let i = 1; i < steps.length; i++) {
    const from = across / .04
    across += Math.hypot(steps[i][0] - steps[i - 1][0], steps[i][1] - steps[i - 1][1])
    const to = across / .04
    for (let side = 0; side < 4; side++) {
      // Ease both cut edges into a V at the mitre. The groove turns from the side onto the face.
      const vertex = (row: number, end: number, seam: boolean) => {
        const [inset, z] = steps[row]
        const turn = T.MathUtils.clamp((z - .0075) / .003, 0, 1)
        const cut = seam && row < steps.length - 1 ? .00023 : 0
        const along = end * ((side % 2 ? h : w) / 2 - inset - (seam ? cut * (1 - turn) : .00055))
        const out = (side % 2 ? w : h) / 2 - inset - cut * (1 - turn)
        const sign = side < 2 ? 1 : -1
        const x = sign * (side % 2 ? out : along)
        const y = sign * (side % 2 ? along : -out)
        points.push(x, y, z - cut * turn)
        uv.push((side % 2 ? y : x) / .25 + side * .29, row === i ? to : from)
      }
      for (const span of [0, 1, 2]) {
        const left = span === 2 ? 1 : -1, right = span === 0 ? -1 : 1
        vertex(i - 1, left, span === 0)
        vertex(i - 1, right, span === 2)
        vertex(i, right, span === 2)
        vertex(i - 1, left, span === 0)
        vertex(i, right, span === 2)
        vertex(i, left, span === 0)
      }
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.computeVertexNormals()
  return new T.Mesh(shape, material)
}

let finishes: { wood: T.Material, brass: T.Material, back: T.Material } | undefined
function finish() {
  if (finishes) return finishes
  // Stained wood: open grain, the stain rubbed through on the proud edges, knocks and settled grime.
  const grain = canvasMap(512, 128, c => {
    const r = random(907)
    c.fillStyle = '#4a2a18'
    c.fillRect(0, 0, 512, 128)
    for (let i = 0; i < 260; i++) {
      c.strokeStyle = i % 3 ? '#1c0c0670' : '#8a552c50'
      c.lineWidth = .5 + r() * 1.6
      const x = r() * 512, y = r() * 128, long = 30 + r() * 190
      c.beginPath()
      c.moveTo(x, y)
      c.bezierCurveTo(x + long * .3, y + (r() - .5) * 7, x + long * .7, y + (r() - .5) * 7, x + long, y + (r() - .5) * 4)
      c.stroke()
    }
    // Rubbed to bare wood along the crest (v .5 to .62) and the front outer edge (v .37).
    for (const [y, reach, count] of [[56, 10, 150], [80, 3, 80]]) for (let i = 0; i < count; i++) {
      c.fillStyle = i % 4 ? '#a8743c48' : '#c99a5c60'
      c.fillRect(r() * 512, y + (r() - .5) * reach, 2 + r() * 18, .6 + r() * 2)
    }
    for (let i = 0; i < 45; i++) {
      c.fillStyle = i % 2 ? '#c4955a90' : '#120804b0'
      c.fillRect(r() * 512, r() * 128, 1 + r() * 4, 1 + r() * 2)
    }
    for (let i = 0; i < 900; i++) {
      c.fillStyle = i % 3 ? '#160c0650' : '#b5a58a30'
      c.fillRect(r() * 512, r() * 128, 1, 1)
    }
    // Knocks through the varnish to pale wood, each with a dark lip.
    for (let i = 0; i < 14; i++) {
      const x = r() * 512, y = i % 3 ? 44 + r() * 40 : r() * 128, long = 1.5 + r() * r() * 9
      for (const [dy, tone] of [[1.2, '#100602b0'], [0, '#a27c50a0']] as const) {
        c.fillStyle = tone
        c.beginPath()
        c.ellipse(x, y + dy, long, .8 + long * .18, (i % 5 - 2) * .05, 0, 6.3)
        c.fill()
      }
    }
    // Grey dust settled along the outer edge of the moulding (v near 0, the foot of the canvas).
    for (let i = 0; i < 2200; i++) {
      c.fillStyle = i % 4 ? '#a89e8a48' : '#6e665848'
      c.fillRect(r() * 512, 128 - r() ** 1.6 * 34, 1 + r() * 3, 1 + r())
    }
  })
  // Old brass plate: browned in patches, a little green where damp has sat.
  const tarnish = canvasMap(256, 64, c => {
    const r = random(331)
    c.fillStyle = '#b08c40'
    c.fillRect(0, 0, 256, 64)
    for (let i = 0; i < 130; i++) {
      c.fillStyle = ['#4a321460', '#6a4a1c50', '#e8cc7a40', '#4f6a4a48'][i % 4]
      c.beginPath()
      c.ellipse(r() * 256, r() * 64, 1 + r() * 9, 1 + r() * 4, r() * 3, 0, 6.3)
      c.fill()
    }
  })
  // Brown paper pasted over the back, stained from the damp.
  const kraft = canvasMap(256, 320, c => {
    const r = random(523)
    c.fillStyle = '#8a6c46'
    c.fillRect(0, 0, 256, 320)
    for (let i = 0; i < 2600; i++) {
      c.fillStyle = i % 2 ? '#c8a87830' : '#3a281838'
      c.fillRect(r() * 256, r() * 320, 1 + r() * 4, 1)
    }
    for (let i = 0; i < 14; i++) {
      c.fillStyle = '#4a2c1422'
      c.beginPath()
      c.ellipse(r() * 256, 180 + r() * 140, 8 + r() * 46, 6 + r() * 30, r() * 3, 0, 6.3)
      c.fill()
    }
    c.strokeStyle = '#b89a6a'
    c.lineWidth = 16
    c.strokeRect(12, 12, 232, 296)
  })
  return finishes = {
    // Old varnish: a soft, broken sheen, not a mirror.
    wood: glossy({ map: grain, bumpMap: grain, bumpScale: .9, shininess: 32, specular: '#4c3e2c' }, .06),
    brass: glossy({ map: tarnish, shininess: 90, specular: '#d8bc70' }, .4),
    back: new T.MeshStandardMaterial({ map: kraft, roughness: .93 }),
  }
}

export const frameBrass = () => finish().brass

// Press the beads out of the strip itself. Keep the ends flat for the mitre and run the tarnish
// continuously over the raised crowns. Dimensions in the profile are millimetres.
function pressedTrim(w: number, h: number, brass: T.Material) {
  const profile = [[5, 8], [4.1, 11.6], [3.5, 11.6], [2.5, 11.6], [1.5, 11.6], [.9, 11.6], [0, 6.9]]
  const points: number[] = [], uv: number[] = [], indices: number[] = []
  const r = random(321)
  for (let side = 0; side < 4; side++) {
    const length = side % 2 ? h : w, width = side % 2 ? w : h
    const run = length - .001, count = Math.round(run / .0038), pitch = run / count
    const sign = side < 2 ? 1 : -1
    const start = points.length / 3
    const column = (u: number, rise: number, corner = 0) => {
      const base = points.length / 3
      for (const [j, [offset, height]] of profile.entries()) {
        const along = (u - .5) * (corner ? length : run) + corner * offset * .001
        const out = width / 2 + offset * .001
        const dome = Math.max(0, 1 - ((offset - 2.5) / 1.6) ** 2)
        const z = height * .001 + rise * dome
        if (side % 2) points.push(sign * out, sign * along, z)
        else points.push(sign * along, -sign * out, z)
        uv.push(along / .12 + side * .31, (5 - offset) / 8)
        if (base === start || !j) continue
        const b = base + j, a = b - profile.length
        indices.push(a - 1, b - 1, b, a - 1, b, a)
      }
    }
    column(0, 0, -1)
    for (let i = 0; i < count; i++) {
      const crown = .00125 + r() * .00022
      for (let k = 0; k < 6; k++) {
        const distance = (k / 6 - .5) * pitch
        column((i + k / 6) / count, crown * Math.max(0, 1 - (distance / .0016) ** 2))
      }
    }
    column(1, 0)
    column(1, 0, 1)
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.setIndex(indices)
  shape.computeVertexNormals()
  return new T.Mesh(shape, brass)
}

// The frame round an opening w by h, with its back board. It reaches .02 beyond the opening on every side.
export function mouldedFrame(w: number, h: number) {
  const g = new T.Group(), { wood, brass, back } = finish()
  const section: [number, number][] = [
    [0, -.006], [0, .0075], [.0008, .0105], [.0028, .0135], [.0055, .015],
    [.0075, .0148], [.009, .013], [.011, .01], [.0125, .0108], [.015, .008],
  ]
  g.add(rails(w + .04, h + .04, section, wood), pressedTrim(w, h, brass))
  // Shallow, rounded tack heads rest on the high point of the moulding.
  const head = new T.SphereGeometry(.0026, 12, 8)
  head.rotateX(Math.PI / 2).scale(1, 1, .48)
  const pos = head.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setZ(i, Math.max(0, pos.getZ(i)))
  head.computeVertexNormals()
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    const tack = new T.Mesh(head, brass)
    tack.position.set(x * (w / 2 + .0145), y * (h / 2 + .0145), .01502)
    g.add(tack)
  }
  const board = new T.Mesh(new T.BoxGeometry(w + .036, h + .036, .004), back)
  board.position.z = -.006
  g.add(board)
  // The paper shows from behind.
  const paper = new T.Mesh(new T.PlaneGeometry(w + .034, h + .034), back)
  paper.position.z = -.0082
  paper.rotation.y = Math.PI
  g.add(paper)
  return g
}
