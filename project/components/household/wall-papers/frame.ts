// A small moulded picture frame: worn dark wood, a tarnished brass bead and a pasted paper back. Metres, centred on
// the origin, facing +Z.
import * as T from 'three'
import { random, rod } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import { glossy } from '../../../materials/shop-reflection'

// Four mitred rails of one moulded section. `steps` run from the outer back edge inwards: [inset, height].
// The texture runs along each rail (u, one repeat in .25 m) and across the section (v, one repeat in .04 m).
export function rails(w: number, h: number, steps: [number, number][], material: T.Material) {
  const corners = ([inset, z]: [number, number]) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [x * (w / 2 - inset), y * (h / 2 - inset), z])
  const points: number[] = [], uv: number[] = []
  let across = 0
  for (let i = 1; i < steps.length; i++) {
    const a = corners(steps[i - 1]), b = corners(steps[i])
    const from = across / .04
    across += Math.hypot(steps[i][0] - steps[i - 1][0], steps[i][1] - steps[i - 1][1])
    const to = across / .04
    for (let s = 0; s < 4; s++) {
      const n = (s + 1) % 4
      for (const [p, v] of [[a[s], from], [a[n], from], [b[n], to], [a[s], from], [b[n], to], [b[s], to]] as [number[], number][]) {
        points.push(...p)
        // Each rail is cut from a different part of the length.
        uv.push(p[s % 2] / .25 + s * .29, v)
      }
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shape.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shape.computeVertexNormals()
  return new T.Mesh(shape, material)
}

let finishes: { wood: T.Material, brass: T.Material, back: T.Material, joint: T.Material } | undefined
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
    joint: new T.MeshStandardMaterial({ color: '#160b05', roughness: 1 }),
  }
}

export const frameBrass = () => finish().brass

// The frame round an opening `w` by `h`, with its back board. It reaches .02 beyond the opening on every side.
export function mouldedFrame(w: number, h: number) {
  const g = new T.Group(), { wood, brass, back, joint } = finish()
  const section: [number, number][] = [[0, -.006], [0, .0075], [.0008, .0105], [.0028, .0135], [.0055, .015], [.0075, .0148], [.009, .013], [.011, .01], [.0125, .0108], [.015, .008]]
  g.add(rails(w + .04, h + .04, section, wood))
  g.add(rails(w + .01, h + .01, [[0, .008], [.0015, .012], [.0035, .012], [.005, .003]], brass))
  // The mitre joints have opened a hair.
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (let i = 2; i < section.length; i++) {
    const [a, b] = [section[i - 1], section[i]].map(([inset, z]): [number, number, number] => [x * (w / 2 + .02 - inset), y * (h / 2 + .02 - inset), z])
    rod(g, a, b, .00022, joint, 3)
  }
  // A row of pressed beads on the brass.
  const across = Math.round((w + .005) / .0038), up = Math.round((h + .005) / .0038)
  const beads = new T.InstancedMesh(new T.SphereGeometry(.00155, 6, 4), brass, (across + up) * 2), at = new T.Matrix4()
  let n = 0
  for (const s of [-1, 1]) {
    for (let i = 0; i < across; i++) beads.setMatrixAt(n++, at.makeTranslation(s * (i / across - .5) * (w + .005), s * (h + .005) / 2, .012))
    for (let i = 0; i < up; i++) beads.setMatrixAt(n++, at.makeTranslation(-s * (w + .005) / 2, s * (i / up - .5) * (h + .005), .012))
  }
  g.add(beads)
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
