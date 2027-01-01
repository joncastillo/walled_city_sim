import * as T from 'three'
import { mergeStatic } from '../../../../engine/static-batch'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// The flat dirt under a patch of sweepings: the ground-in dust, and the soft shade that seats each piece.

// Dust and black grease ground into the floor, banked round the heaps, drawn out by the broom and gone by the
// patch's edges. Metres; heaps are in the patch's frame.
export function sweepingsFilm(wide: number, deep: number, heaps: [number, number][], seed: number, lift: number) {
  const k = 440, w = Math.round(wide * k), h = Math.round(deep * k)
  const map = canvasMap(w, h, c => {
    const r = random(seed + 41)
    const blot = (x: number, y: number, size: number, tone: string, alpha: number, squash = 1, turn = 0) => {
      c.save()
      c.translate(x, y)
      c.rotate(turn)
      c.scale(1, squash)
      const soft = c.createRadialGradient(0, 0, 0, 0, 0, size)
      soft.addColorStop(0, `rgba(${tone},${alpha})`)
      soft.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = soft
      c.fillRect(-size, -size, size * 2, size * 2)
      c.restore()
    }
    // A spot well inside the sheet, leaning to the back.
    const inside = (): [number, number] => [w / 2 + (r() + r() - 1) * w * .36, h * (.18 + r() ** 1.5 * .62)]
    for (let i = 0; i < 90; i++) blot(...inside(), 14 + r() * 46, '22,17,11', .06 + r() * .16, .4 + r() * .6, r() * 3)
    for (const [hx, hz] of heaps) for (let i = 0; i < 12; i++) {
      const x = (hx + wide / 2) * k + (r() - .5) * 46, y = (hz + deep / 2) * k + (r() - .5) * 34
      blot(x, y, 10 + r() * 26, i % 3 ? '18,13,8' : '108,90,64', .12 + r() * .22, .5 + r() * .5, r() * 3)
    }
    // The broom's strokes: fine arcs of dust left behind.
    c.lineCap = 'round'
    for (let i = 0; i < 150; i++) {
      const [x, y] = inside(), radius = 40 + r() * 90, a = 1.2 + r() * .5
      c.strokeStyle = i % 3 ? `rgba(20,15,9,${.08 + r() * .14})` : `rgba(150,130,98,${.06 + r() * .12})`
      c.lineWidth = .5 + r() * 1.4
      c.beginPath()
      c.arc(x - Math.cos(a) * radius, y - Math.sin(a) * radius, radius, a - .15 - r() * .2, a + .15)
      c.stroke()
    }
    for (let i = 0; i < w * h / 90; i++) {
      const [x, y] = inside()
      c.fillStyle = i % 9 ? `rgba(16,12,8,${.2 + r() * .45})` : `rgba(156,140,112,${.2 + r() * .4})`
      c.fillRect(x + (r() - .5) * 40, y + (r() - .5) * 30, .6 + r() * 1.4, .6 + r() * 1.2)
    }
    // Feather the sheet's own edges, so it never ends in a line.
    c.globalCompositeOperation = 'destination-out'
    for (const [x0, y0, x1, y1] of [[0, 0, w * .12, 0], [w, 0, w * .88, 0], [0, 0, 0, h * .16], [0, h, 0, h * .8]]) {
      const fade = c.createLinearGradient(x0, y0, x1, y1)
      fade.addColorStop(0, 'rgba(0,0,0,1)')
      fade.addColorStop(1, 'rgba(0,0,0,0)')
      c.fillStyle = fade
      c.fillRect(0, 0, w, h)
    }
  }, false, 384)
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  const film = new T.Mesh(new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2),
    new T.MeshStandardMaterial({ map, roughness: .66, transparent: true, depthWrite: false }))
  film.position.y = lift
  film.userData.contact = true
  return film
}

export type Shade = [x: number, z: number, wide: number, deep: number, yaw: number]
let shade: T.Material | undefined
export function sweepingsShadows(spots: Shade[], lift: number) {
  shade ??= new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasMap(64, 64, c => {
    const soft = c.createRadialGradient(32, 32, 0, 32, 32, 32)
    soft.addColorStop(0, 'rgba(6,4,2,.7)')
    soft.addColorStop(.55, 'rgba(6,4,2,.4)')
    soft.addColorStop(1, 'rgba(6,4,2,0)')
    c.fillStyle = soft
    c.fillRect(0, 0, 64, 64)
  }) })
  // Each lies a whisker above the last, so no two share a plane.
  // Stay within the layer even on a crowded patch.
  const step = .0001 / spots.length
  const quads = spots.map(([x, z, wide, deep, yaw], i) =>
    new T.PlaneGeometry(wide, deep).rotateX(-Math.PI / 2).rotateY(yaw).translate(x, i * step, z))
  const mesh = new T.Mesh(mergeStatic(quads), shade)
  quads.forEach(quad => quad.dispose())
  mesh.position.y = lift
  mesh.userData.contact = true
  return mesh
}
