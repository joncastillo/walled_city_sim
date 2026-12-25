import * as T from 'three'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// Small decals that seat one object each: contact shade under and behind it, runs below it, wet at its foot
// and crumbs around it. Every entry is keyed by the object's tag. Placement is measured in the game; the wear is inferred.
type Kind = 'floor' | 'wall' | 'runs' | 'wet' | 'bits' | 'hair'
// [kind, x, y, z, width, height or depth, yaw of the face that wall pictures look along]
export type Mark = [Kind, number, number, number, number, number, number?]
export const objectMarks: Record<string, Mark[]> = {
  'lane-fold-gate': [['bits', 0.55, 0.01, -5.07, 0.3, 1.25], ['floor', 0.66, 0.009, -5.07, 0.3, 1.3]],
  'lane-gate-metal': [['bits', 0.45, 0.01, -21.45, 0.42, 2.0], ['floor', 0.6, 0.009, -21.45, 0.45, 2.1]],
  'lane-iron-frames': [['bits', -0.2, 0.01, -26.8, 0.5, 1.6], ['wet', -0.3, 0.009, -26.7, 0.6, 1.5]],
  'lane-lattice': [['bits', -0.8, 0.01, -21.7, 0.6, 1.8], ['floor', -0.85, 0.009, -21.7, 0.55, 2.0]],
  'lane-lit-window': [['runs', -1.375, 17.25, -4.4, 0.95, 0.9, 1.5708]],
  'lane-overhang': [['wet', 0.15, 0.012, -5.0, 1.0, 1.6], ['wet', -0.3, 0.013, 1.5, 0.8, 1.2]],
  'lane-upper-window': [['runs', -1.447, 19.677, -3.15, 0.95, 0.95, 1.5708]],
  'lane-wall-patched': [['runs', 1.475, 2.45, -9.4, 1.1, 1.3, -1.5708], ['runs', 1.475, 2.2, -13.2, 0.9, 1.5, -1.5708], ['runs', 1.475, 2.4, -16.2, 1.0, 1.2, -1.5708]],
  'lane-wall-pier': [['runs', 1.485, 2.1, -2.6, 0.4, 1.5, -1.5708], ['runs', -1.485, 2.1, -2.6, 0.4, 1.5, 1.5708]],
  // Water from the head of the repair doorway: down both reveals behind the frame, and down the plaster inside the stall.
  'lane-wall-plaster': [['runs', 1.625, 1.72, -6.827, 0.14, 0.68, 0], ['runs', 1.625, 1.74, -5.603, 0.14, 0.64, 3.1416], ['runs', 1.703, 1.55, -5.3, 0.42, 1.1, 1.5708]],
  'shop-black-telephones': [['floor', 2.22, 0.775, -0.93, 0.78, 0.4]],
  'shop-broom-price': [['floor', 1.43, 0.008, 2.2, 0.46, 0.46]],
  'shop-cigarettes': [['floor', 2.09, 0.8915, 2.36, 0.72, 0.24]],
  'shop-coil-boxes': [['wall', 2.39, 1.38, 0.192, 0.62, 0.22, 0]],
  'shop-dried-shrimp': [['bits', 3.2, 0.008, 0.48, 1.4, 0.34]],
  'shop-end-shutter': [['bits', 23.2, 0.008, 22.9, 1.3, 1.0], ['wet', 23.0, 0.007, 22.7, 1.1, 0.8]],
  'shop-fishball-basket': [['floor', 18.6, 0.004, 18.92, 1.05, 1.05], ['wet', 18.45, 0.007, 18.7, 0.85, 0.75]],
  'shop-ginger': [['bits', 5.5, 0.01, 1.18, 0.35, 0.24]],
  'shop-ice-chest': [['floor', 2.09, 0.004, 2.2, 0.86, 0.58], ['wet', 1.84, 0.006, 1.9, 0.3, 0.26]],
  'shop-jerry-can': [['floor', 19.22, 0.028, 19.61, 0.42, 0.34]],
  'shop-longjing': [['floor', 2.82, 0.8915, 1.36, 0.21, 0.21]],
  'shop-meat-freezer': [['floor', 6.39, 0.004, 1.255, 0.75, 0.95], ['wet', 6.05, 0.006, 1.25, 0.4, 0.6]],
  'shop-milk': [['floor', 6.34, 1.8955, 0.515, 0.34, 0.52]],
  'shop-money-tin': [['wall', 3.13, 2.2, 2.436, 0.45, 0.75, 3.1416]],
  'shop-mosquito-coil': [['floor', 2.59, 0.004, 2.29, 0.28, 0.24], ['bits', 2.59, 0.006, 2.29, 0.22, 0.2]],
  'shop-mung-beans': [['bits', 3.1, 0.007, 0.45, 0.55, 0.28], ['floor', 3.17, 0.004, 0.53, 0.36, 0.32]],
  'shop-net-balls': [['wall', 3.3, 2.15, 2.436, 0.75, 0.8, 3.1416]],
  'shop-open-set': [['floor', 3.32, 0.8535, -6.68, 0.52, 0.38], ['bits', 3.35, 0.855, -6.62, 0.55, 0.36]],
  'shop-pears': [['bits', 5.8, 0.007, 1.22, 0.45, 0.3]],
  'shop-phone-desk': [['floor', 15.6, 0.004, 11.19, 1.1, 1.2], ['bits', 15.5, 0.006, 11.3, 0.8, 0.7]],
  'shop-piecework-table': [['floor', 20.46, 0.004, 21.5, 1.35, 1.25], ['bits', 20.5, 0.006, 21.35, 1.15, 1.0]],
  'shop-provisions-shutter': [['runs', 0.966, 2.6, 0.7, 1.1, 0.45, -1.5708]],
  'shop-radio-cassette': [['floor', 21.73, 0.004, 23.02, 0.8, 0.95]],
  'shop-radios': [['floor', 2.46, 0.262, -6.72, 0.38, 0.26], ['floor', 2.92, 0.262, -6.72, 0.38, 0.26], ['floor', 3.38, 0.262, -6.72, 0.38, 0.26], ['floor', 3.84, 0.262, -6.72, 0.38, 0.26], ['floor', 4.3, 0.262, -6.72, 0.38, 0.26]],
  'shop-repair-bench': [['floor', 3.4, 0.004, -6.7, 2.6, 0.9]],
  'shop-repair-shutter': [['bits', 1.42, 0.007, -6.2, 0.35, 1.2], ['floor', 1.45, 0.006, -6.2, 0.3, 1.3]],
  'shop-repair-stool': [['floor', 3.21, 0.005, -6.13, 0.5, 0.5]],
  'shop-repair-telephone': [['floor', 2.86, 0.8482, -6.84, 0.31, 0.31, -.42]],
  'shop-rice-sacks': [['floor', 5.58, 0.007, 0.33, 0.98, 0.56], ['bits', 5.5, 0.008, 0.55, 0.5, 0.3]],
  'shop-screwdrivers': [['floor', 4.2, 0.8525, -6.56, 0.34, 0.13]],
  'shop-shelves': [['floor', 3.4, 0.006, 0.3, 3.0, 0.36]],
  'shop-standpipe': [['wet', 18.5, 0.008, 15.95, 1.0, 0.85], ['floor', 18.55, 0.009, 15.9, 0.45, 0.4]],
  'shop-story-tin': [['floor', 2.85, 0.677, 1.71, 0.2, 0.13]],
  'shop-tea': [['floor', 2.65, 0.004, 0.5, 0.52, 0.22], ['bits', 2.65, 0.005, 0.55, 0.6, 0.25]],
}

const made = new Map<string, T.Material>()
export function markMaterial(kind: Kind) {
  const look: Kind = kind === 'wall' ? 'floor' : kind
  let found = made.get(look)
  if (found) return found
  const r = random(look.length * 977 + look.charCodeAt(0))
  const map = canvasMap(256, 256, c => {
    if (look === 'floor') {
      // Dense under the body, soft past its edge.
      c.filter = 'blur(22px)'; c.fillStyle = '#000000e0'; c.fillRect(48, 48, 160, 160)
      c.filter = 'blur(8px)'; c.fillStyle = '#00000090'; c.fillRect(62, 62, 132, 132)
    } else if (look === 'runs') for (let i = 0; i < 34; i++) {
      const x = 12 + r() * 232, long = 40 + r() ** 1.5 * 216, wide = 2 + r() * 8
      const fall = c.createLinearGradient(0, 0, 0, long)
      const tone = i % 3 ? '38,26,14' : '112,52,18'
      fall.addColorStop(0, `rgba(${tone},.82)`); fall.addColorStop(1, `rgba(${tone},0)`)
      c.fillStyle = fall; c.fillRect(x, 0, wide, long)
    } else if (look === 'wet') for (let i = 0; i < 26; i++) {
      c.fillStyle = `rgba(12,14,12,${.3 + r() * .4})`
      c.beginPath(); c.ellipse(128 + (r() - .5) * 150, 128 + (r() - .5) * 150, 8 + r() * 42, 6 + r() * 30, r() * 3, 0, 7); c.fill()
    } else if (look === 'hair') for (let i = 0; i < 260; i++) {
      // Snipped locks, short curved strokes where the barber stood.
      const a = r() * 6.3, d = r() * 118, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, turn = r() * 6.3
      c.strokeStyle = i % 9 ? '#0e0a08' : '#6b6560'; c.lineWidth = 1.6
      c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(turn) * 9, y + Math.sin(turn) * 9, x + Math.cos(turn + .9) * 17, y + Math.sin(turn + .9) * 17); c.stroke()
    } else for (let i = 0; i < 170; i++) {
      // Scraps of paper, peel, ash and grit, thickest near the middle.
      const a = r() * 6.3, d = r() ** .8 * 120
      c.fillStyle = ['#cfc3a0', '#a8722c', '#5d6b34', '#2a231a', '#8a3a28', '#8c8678'][i % 6]
      c.save(); c.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); c.rotate(r() * 6)
      c.fillRect(-4, -2, 2 + r() * 9, 1 + r() * 4); c.restore()
    }
  })
  const settings = { map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }
  found = look === 'wet' ? new T.MeshStandardMaterial({ ...settings, roughness: .06, metalness: .2 })
    : look === 'bits' || look === 'hair' ? new T.MeshLambertMaterial({ ...settings, alphaTest: .15 })
    // Stains take the wall's own light: unlit rust glows in a shaded corner. Contact shade stays unlit.
    : look === 'runs' ? new T.MeshLambertMaterial(settings) : new T.MeshBasicMaterial(settings)
  made.set(look, found)
  return found
}

// Solid pieces added where a flat mark was not enough. Each is tagged with the object it belongs to.
type Extra = (put: (geo: T.BufferGeometry, color: string, x: number, y: number, z: number) => T.Mesh) => void
const extras: Record<string, Extra> = {
  'lane-wall-pier': put => {
    // An iron strap bolted round each pier over the cracked cover, holding the lane's cables.
    for (const side of [-1, 1]) {
      const x = side * 1.5
      put(new T.BoxGeometry(.214, .045, .198), '#4a2e1e', x, 1.78, -2.6)
      for (const dz of [-.06, .06]) put(new T.SphereGeometry(.014, 8, 6), '#7a5a40', x - side * .11, 1.78, -2.6 + dz)
      for (const [dz, color] of [[-.035, '#171614'], [.0, '#3a3a36'], [.03, '#171614']] as const) {
        const run = new T.CatmullRomCurve3([[0, 2.5, dz], [-side * .014, 1.78, dz], [-side * .004, 1.3, dz * 1.6], [0, .9, dz * 2.2]].map(([u, v, w]) => new T.Vector3(u, v, w)))
        put(new T.TubeGeometry(run, 20, .008, 5), color, x - side * .118, 0, -2.6)
      }
    }
  },
  'lane-wall-patched': put => {
    // Trowelled repairs with ragged edges, no two the same size or mix, so the wall stops reading as a grid.
    const r = random(6173)
    for (const [y, z, w, h, color] of [[1.9, -9.9, .42, .6, '#6f6a60'], [.7, -11.2, .7, .34, '#59544b'], [2.2, -11.9, .3, .26, '#817b6e'], [1.2, -12.6, .2, .52, '#4e4a43'], [.55, -14.8, .5, .4, '#6a645a'], [1.75, -15.3, .34, .22, '#575249']] as const) {
      const edge = Array.from({ length: 19 }, (_, i) => {
        const a = i / 19 * Math.PI * 2, far = .72 + r() * .42
        return new T.Vector2(Math.cos(a) * w / 2 * far, Math.sin(a) * h / 2 * far)
      })
      put(new T.ExtrudeGeometry(new T.Shape(edge), { depth: .006, bevelEnabled: true, bevelSize: .006, bevelThickness: .003, bevelSegments: 1 }).rotateY(-Math.PI / 2), color, 1.474, y, z)
    }
  },
  // The 7/F stair window of Mei's building: opening z -3.6 to -2.7, y 20.2 to 21.3, wall face x -1.45.
  // Its bars stand at x -1.52 with flat rails in front at y 20.27, 20.75 and 21.23 (mei-building/build.ts).
  // The frame, sill nose and washing are inferred.
  'lane-upper-window': put => {
    const timber = surface('timber'), stone = surface('stone')
    // A painted timber frame set back in the reveal, behind the bars, with one glazing post.
    for (const [y, z, h, w] of [[20.75, -3.578, 1.1, .044], [20.75, -2.722, 1.1, .044], [20.75, -3.055, 1.02, .03],
      [21.277, -3.15, .046, .82], [20.228, -3.15, .056, .82]])
      put(new T.BoxGeometry(.034, h, w), '#5b6b58', -1.575, y, z).material = timber
    // The concrete sill noses out past the render, falling to a drip edge.
    const nose = new T.Shape([[0, 0], [.05, .008], [.052, .05], [0, .066]].map(([x, y]) => new T.Vector2(x, y)))
    put(new T.ExtrudeGeometry(nose, { depth: .98, bevelEnabled: true, bevelSize: .003, bevelThickness: .003, bevelSegments: 1 }),
      '#777667', -1.448, 20.15, -3.64).material = stone
    // A face cloth and a sock hung over the middle rail, each in a gap between two bars so the back passes through.
    put(hung(.136, .2, .37, () => [1, 0]), '#9fb0b4', -1.517, 20.75, -3.225).material = surface('towel')
    // The sock narrows at the ankle, turns out at the heel and ends in a rounded toe.
    put(hung(.078, .08, .29, t => {
      const foot = T.MathUtils.smoothstep(t, .55, .85), toe = Math.max(0, (t - .86) / .14)
      return [(1 - .16 * Math.sin(Math.PI * Math.min(1, t / .65)) + .08 * foot) * Math.sqrt(1 - .75 * toe * toe), .062 * foot]
    }), '#8c4a3c', -1.517, 20.75, -2.885).material = surface('sock')
  },
}
// Cloth over a rail at the origin, running along z: a short flap behind, a fold over the top and a long flap
// in front, a few millimetres thick. 'cut' gives the width factor and sideways shift down the front flap.
function hung(wide: number, back: number, front: number, cut: (t: number) => [number, number]) {
  const around = .019, over = .016, turn = Math.PI * (around + over) / 2, total = back + turn + front
  const rows = 48, cols = 10, half = .0022
  const position: number[] = [], uv: number[] = [], index: number[] = []
  for (const layer of [1, -1]) for (let j = 0; j <= rows; j++) {
    const s = total * j / rows
    let x: number, y: number, nx: number, ny = 0, scale = 1, shift = 0, hang = 0
    if (s < back) { hang = (back - s) / back; x = -around; y = s - back; nx = -1 }
    else if (s < back + turn) {
      const a = Math.PI * (1 - (s - back) / turn)
      x = around * Math.cos(a); y = over * Math.sin(a); nx = Math.cos(a); ny = Math.sin(a)
    } else { hang = (s - back - turn) / front; x = around; y = -hang * front; nx = 1; [scale, shift] = cut(hang) }
    for (let i = 0; i <= cols; i++) {
      const u = i / cols - .5
      // Folds open towards the hem and only ever swing away from the bars.
      const fold = Math.sign(nx) * hang * (.007 * (1 + Math.sin(u * 11 + hang * 2.5)) + .004 * hang)
      const sag = hang > .9 ? .009 * Math.sin(u * 7 + 1) * (hang - .9) * 10 : 0
      position.push(x + (s < back || s >= back + turn ? fold : 0) + nx * half * layer, y + sag + ny * half * layer, u * wide * scale + shift)
      uv.push(u + .5, j / rows)
    }
  }
  const row = cols + 1, skin = row * (rows + 1)
  const quad = (a: number, b: number, c: number, d: number) => index.push(a, b, c, c, b, d)
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * row + i
    quad(a, a + 1, a + row, a + row + 1)
    quad(skin + a + 1, skin + a, skin + a + row + 1, skin + a + row)
  }
  // Close the two hems and the two sides so no edge is paper thin.
  for (let i = 0; i < cols; i++) {
    const end = rows * row
    quad(i + 1, i, skin + i + 1, skin + i)
    quad(end + i, end + i + 1, skin + end + i, skin + end + i + 1)
  }
  for (let j = 0; j < rows; j++) {
    const a = j * row, b = a + cols
    quad(a, a + row, skin + a, skin + a + row)
    quad(b + row, b, skin + b + row, skin + b)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}
// The window's own weathered surfaces. The canvas top is the sock's toe and the face cloth's front hem.
type Surface = 'timber' | 'stone' | 'towel' | 'sock'
const surfaces = new Map<Surface, T.Material>()
function surface(kind: Surface) {
  let found = surfaces.get(kind)
  if (found) return found
  const r = random(6200 + kind.length * 7 + kind.charCodeAt(1))
  const map = canvasMap(128, 256, c => {
    const fill = (color: string, x: number, y: number, w: number, h: number) => { c.fillStyle = color; c.fillRect(x, y, w, h) }
    fill({ timber: '#5b6b58', stone: '#817f70', towel: '#a9b8b8', sock: '#86483b' }[kind], 0, 0, 128, 256)
    if (kind === 'towel') for (const [y, h] of [[18, 9], [32, 3], [40, 3]]) fill('#8e4f4acc', 0, y, 128, h)
    if (kind === 'sock') {
      // Knit ribs, a darned heel and toe, and the ribbed cuff at the back.
      for (let x = 0; x < 128; x += 7) fill('#00000026', x, 0, 3, 256)
      fill('#5d362fcc', 0, 0, 128, 30); fill('#5d362f99', 0, 38, 128, 30)
      for (let y = 214; y < 256; y += 6) fill('#d9c6a830', 0, y, 128, 2)
    }
    // Loops of pile, grit in the concrete, or paint split along the grain.
    for (let i = 0; i < 2600; i++) fill(i % 2 ? '#1d180f2e' : '#f2ead024', r() * 128, r() * 256, 1 + r() * 2,
      kind === 'timber' ? 4 + r() * 22 : 1 + r() * 2)
    if (kind === 'timber') for (let i = 0; i < 60; i++) fill(i % 3 ? '#77654acc' : '#3b3023cc', r() * 128, r() * 256, 1 + r() * 7, 2 + r() * 14)
    // Dirt settles low on the frame and sill; washing greys unevenly.
    for (let i = 0; i < 40; i++) fill('#3a301f12', r() * 128 - 20, r() * 256 - 20, 12 + r() * 45, 12 + r() * 60)
  })
  if (kind === 'stone') {
    map.wrapS = map.wrapT = T.RepeatWrapping
    map.repeat.set(3, 3)
  }
  found = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: kind === 'timber' ? .6 : 1.2,
    roughness: kind === 'timber' ? .72 : .95, side: T.DoubleSide })
  surfaces.set(kind, found)
  return found
}
const coats = new Map<string, T.Material>()
const coat = (color: string) => {
  if (!coats.has(color)) coats.set(color, new T.MeshStandardMaterial({ color, roughness: .92, side: T.DoubleSide }))
  return coats.get(color)!
}

export function objectWear() {
  const root = new T.Group()
  const plane = new T.PlaneGeometry(1, 1)
  for (const [id, marks] of Object.entries(objectMarks)) for (const [kind, x, y, z, w, h, yaw = 0] of marks) {
    const mark = new T.Mesh(plane, markMaterial(kind))
    mark.position.set(x, y, z)
    if (kind === 'wall' || kind === 'runs') mark.rotation.y = yaw
    else mark.rotation.set(-Math.PI / 2, 0, yaw)
    mark.scale.set(w, h, 1)
    mark.userData.doc = id
    mark.userData.excludeFromBake = true
    root.add(mark)
  }
  for (const [id, build] of Object.entries(extras)) build((geo, color, x, y, z) => {
    const mesh = new T.Mesh(geo, coat(color))
    mesh.position.set(x, y, z)
    mesh.userData.doc = id
    mesh.userData.excludeFromBake = true
    root.add(mesh)
    return mesh
  })
  return root
}
