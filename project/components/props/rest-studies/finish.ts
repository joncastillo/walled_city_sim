import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { random, type XYZ } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// Weathered finishes and fittings shared by the things that stand out on the roofs.

const made = new Map<string, T.MeshStandardMaterial>()
type Draw = (c: CanvasRenderingContext2D, r: () => number) => void
function surface(key: string, seed: number, draw: Draw, roughness: number, metalness = 0) {
  let material = made.get(key)
  if (!material) {
    const map = canvasMap(256, 256, c => draw(c, random(seed)))
    map.wrapS = map.wrapT = T.RepeatWrapping
    material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: .6, roughness, metalness })
    made.set(key, material)
  }
  return material
}
function blot(c: CanvasRenderingContext2D, x: number, y: number, size: number, rgb: string, alpha: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, size)
  g.addColorStop(0, `rgba(${rgb},${alpha})`)
  g.addColorStop(1, `rgba(${rgb},0)`)
  c.fillStyle = g
  c.fillRect(x - size, y - size, size * 2, size * 2)
}
function speckle(c: CanvasRenderingContext2D, r: () => number, count: number) {
  for (let i = 0; i < count; i++) {
    c.fillStyle = r() < .5 ? 'rgba(0,0,0,.13)' : 'rgba(255,255,255,.1)'
    c.fillRect(r() * 256, r() * 256, 1 + r() * 2, 1 + r() * 2)
  }
}

// Old paint over steel: chalked by the sun, chipped to brown rust, with runs under the chips.
export const paintedSteel = (paint: string, rust = 1, seed = 5) => surface('steel' + paint + rust, seed, (c, r) => {
  c.fillStyle = paint
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 60; i++) blot(c, r() * 256, r() * 256, 8 + r() * 40, r() < .5 ? '210,205,190' : '30,28,24', .16)
  for (let i = 0; i < 40 * rust; i++) {
    const x = r() * 256, y = r() * 256, size = 2 + r() * r() * 11
    const run = c.createLinearGradient(0, y, 0, y + size * 7)
    run.addColorStop(0, 'rgba(120,62,24,.45)')
    run.addColorStop(1, 'rgba(120,62,24,0)')
    c.fillStyle = run
    c.fillRect(x - size * .35, y, size * .7, size * 7)
    for (let k = 0; k < 14; k++) {
      c.fillStyle = ['#5a2e16', '#7a4220', '#96592a', '#3c2314'][k % 4]
      c.beginPath()
      c.ellipse(x + (r() - .5) * size * 1.8, y + (r() - .5) * size, size * r() * .7 + 1, size * r() * .45 + 1, r() * 3, 0, 7)
      c.fill()
    }
  }
  speckle(c, r, 1800)
}, .62, .25)

// Sun-greyed board, the grain running along U, rubbed pale and brown where it is used.
export const oldTimber = (tone: string, seed = 8) => surface('timber' + tone, seed, (c, r) => {
  c.fillStyle = tone
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 190; i++) {
    const y = r() * 256, x = r() * 256
    c.strokeStyle = r() < .7 ? `rgba(45,28,14,${.12 + r() * .35})` : 'rgba(215,200,170,.22)'
    c.lineWidth = .6 + r() * r() * 2.4
    c.beginPath()
    c.moveTo(x - 90, y)
    c.bezierCurveTo(x - 30, y + (r() - .5) * 7, x + 30, y + (r() - .5) * 7, x + 100, y + (r() - .5) * 5)
    c.stroke()
  }
  for (let i = 0; i < 4; i++) blot(c, r() * 256, r() * 256, 7 + r() * 8, '40,22,10', .7)
  blot(c, 128, 128, 90, '214,190,150', .4)
  speckle(c, r, 900)
}, .8)

// Cast concrete left out in the rain: pitted, stained and mossy in places.
export const oldConcrete = (tone: string, seed = 9) => surface('concrete' + tone, seed, (c, r) => {
  c.fillStyle = tone
  c.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 90; i++) blot(c, r() * 256, r() * 256, 5 + r() * 34, r() < .6 ? '52,48,40' : '205,200,184', .2)
  for (let i = 0; i < 14; i++) blot(c, r() * 256, r() * 256, 6 + r() * 20, '62,78,42', .32)
  for (let i = 0; i < 160; i++) {
    c.fillStyle = 'rgba(35,30,24,.55)'
    c.beginPath(); c.arc(r() * 256, r() * 256, .6 + r() * r() * 2.6, 0, 7); c.fill()
  }
  speckle(c, r, 2600)
}, .95)

const flats = new Map<string, T.Material>()
// A mark on the floor under a thing: a scuff, a rust ring or a water stain, fading out at its edge.
export function floorMark(w: number, d: number, rgb: string, alpha = .5, seed = 3) {
  const key = rgb + alpha + seed
  let material = flats.get(key)
  if (!material) {
    material = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
      map: canvasMap(128, 128, c => {
        const r = random(seed)
        for (let i = 0; i < 70; i++) {
          const a = r() * 6.3, far = r() * 40
          blot(c, 64 + Math.cos(a) * far, 64 + Math.sin(a) * far, 6 + r() * 16, rgb, alpha * (.25 + r() * .5))
        }
      }) })
    // The game's light does not reach this material, so it only ever darkens what it lies on.
    flats.set(key, material)
  }
  const mark = new T.Mesh(new T.PlaneGeometry(w, d), material)
  mark.rotation.x = -Math.PI / 2
  mark.position.y = .003
  mark.userData.contact = true
  return mark
}

// A rope laid in two strands that wind about each other.
export function rope(p: T.Object3D, points: XYZ[], radius: number, material: T.Material) {
  const path = new T.CatmullRomCurve3(points.map(v => new T.Vector3(...v)))
  const length = path.getLength(), steps = Math.ceil(length * 90)
  const frames = path.computeFrenetFrames(steps)
  for (const phase of [0, Math.PI]) {
    const strand = Array.from({ length: steps + 1 }, (_, i) => {
      const a = phase + i / steps * length / (radius * 9) * Math.PI * 2
      return path.getPointAt(i / steps)
        .addScaledVector(frames.normals[i], Math.cos(a) * radius * .55)
        .addScaledVector(frames.binormals[i], Math.sin(a) * radius * .55)
    })
    p.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(strand), steps, radius * .66, 5), material))
  }
}

// Joins the still meshes of one prop by material, so a detailed thing costs a few draws. Cloth that sways and
// anything marked keep stays on its own.
export function joined(g: T.Group) {
  g.updateMatrixWorld(true)
  const back = g.matrixWorld.clone().invert(), sets = new Map<T.Material, T.BufferGeometry[]>(), gone: T.Mesh[] = []
  g.traverse(o => {
    if (!(o instanceof T.Mesh) || Array.isArray(o.material) || o.geometry.userData.live || o.userData.keep || o.userData.contact) return
    let geometry: T.BufferGeometry = o.geometry.clone().applyMatrix4(new T.Matrix4().multiplyMatrices(back, o.matrixWorld))
    if (geometry.index) geometry = geometry.toNonIndexed()
    const wanted = ['position', 'normal', 'uv', ...(o.material as T.Material).vertexColors ? ['color'] : []]
    for (const name of Object.keys(geometry.attributes)) if (!wanted.includes(name)) geometry.deleteAttribute(name)
    geometry.clearGroups()
    sets.set(o.material, [...sets.get(o.material) ?? [], geometry])
    gone.push(o)
  })
  for (const mesh of gone) mesh.removeFromParent()
  for (const [material, parts] of sets) g.add(new T.Mesh(mergeGeometries(parts), material))
  return g
}
