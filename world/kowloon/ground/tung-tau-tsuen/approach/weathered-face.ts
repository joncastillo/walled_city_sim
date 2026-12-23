import * as T from 'three'
import { box, random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../../materials/canvas-map'

// Age on a tall back wall, drawn over the render: floor slab edges, water runs below the sills and
// patches where the render was made good in another mix. Pictures are painted once and shared.
let shared: { bands: T.Material, runs: T.Material[], patches: T.Material[] } | undefined

function pictures() {
  if (shared) return shared
  const r = random(6007)
  const decal = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) =>
    new T.MeshLambertMaterial({ map: canvasMap(w, h, draw), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  const run = () => decal(128, 256, c => {
    c.clearRect(0, 0, 128, 256)
    for (let i = 0; i < 60; i++) {
      const x = 8 + r() * 112, long = 20 + r() ** 1.6 * 230, fade = c.createLinearGradient(0, 0, 0, long)
      const tone = r() < .2 ? '96,62,38' : r() < .35 ? '150,146,132' : '14,13,11'
      fade.addColorStop(0, 'rgba(' + tone + ',' + (.25 + r() * .35) + ')')
      fade.addColorStop(1, 'rgba(' + tone + ',0)')
      c.fillStyle = fade
      c.fillRect(x, 0, 1 + r() * r() * 10, long)
    }
  })
  const patch = (tone: string) => decal(256, 256, c => {
    c.clearRect(0, 0, 256, 256)
    c.fillStyle = 'rgba(' + tone + ',.62)'
    c.beginPath()
    for (let i = 0; i < 26; i++) {
      // A rough square, its corners knocked about by the trowel.
      const a = i / 26 * 6.283, k = 104 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))) * (.78 + r() * .2)
      c.lineTo(128 + Math.cos(a) * Math.min(k, 126), 128 + Math.sin(a) * Math.min(k, 126))
    }
    c.fill()
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 2400; i++) {
      c.fillStyle = r() < .5 ? 'rgba(30,26,20,.25)' : 'rgba(220,214,196,.16)'
      c.fillRect(r() * 256, r() * 256, 1 + r() * 5, 1 + r() * 3)
    }
  })
  return shared = {
    bands: new T.MeshLambertMaterial({ color: '#77736a' }),
    runs: [run(), run(), run()],
    patches: [patch('168,162,146'), patch('74,70,62'), patch('128,108,88')],
  }
}

export type Sill = { u: number, y: number, width: number }

// `face` looks along its own +Z, centred on its length, with its foot at y = 0.
export function weatherFace(face: T.Object3D, length: number, height: number, pitch: number, sills: Sill[], seed: number) {
  const { bands, runs, patches } = pictures(), r = random(6203 + seed)
  const lay = (material: T.Material, x: number, y: number, w: number, h: number, out: number) => {
    const sheet = new T.Mesh(new T.PlaneGeometry(w, h), material)
    sheet.position.set(x, y, out)
    face.add(sheet)
  }
  for (const { u, y, width } of sills) {
    const long = .45 + r() * .85
    lay(runs[Math.floor(r() * 3)], u + (r() - .5) * .1, y - long / 2, width + .1, long, .004)
    if (r() < .2) {
      const w = Math.min(.5 + r() * .7, length - .2)
      lay(patches[Math.floor(r() * 3)], Math.max(-length / 2 + w / 2, Math.min(length / 2 - w / 2, u + (r() - .5) * 2.4)), y + .3 + r() * 1.2, w, .4 + r() * .6, .006)
    }
  }
  if (!sills.length) return
  // Each floor slab shows as a slightly proud line under the next row of windows.
  const first = Math.min(...sills.map(s => s.y))
  for (let y = first - .45; y < height - .3; y += pitch) box(face, [0, y, .009], [length, .085, .018], bands)
}
