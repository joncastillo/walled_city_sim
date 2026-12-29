import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'
import { windowWashing } from './window-washing'
import { repairDoor, workshop } from '../../shops/shared/workshop-plan'
import { headLeak } from './head-leak'
import { pearScraps } from './pear-scraps'

// Small decals that seat one object each: contact shade under and behind it, runs below it, wet at its foot
// and crumbs around it. Every entry is keyed by the object's tag. Placement is measured in the game; the wear is inferred.
type Kind = 'floor' | 'wall' | 'runs' | 'wet' | 'bits' | 'hair' | 'leak' | 'condensation'
// [kind, x, y, z, width, height or depth, yaw of the face that wall pictures look along]
export type Mark = [Kind, number, number, number, number, number, number?]
export const objectMarks: Record<string, Mark[]> = {
  'lane-fold-gate': [['bits', 0.55, 0.01, -5.07, 0.3, 1.25], ['floor', 0.66, 0.009, -5.07, 0.3, 1.3]],
  'lane-gate-metal': [['bits', 0.45, 0.01, -21.45, 0.42, 2.0], ['floor', 0.6, 0.009, -21.45, 0.45, 2.1]],
  'lane-iron-frames': [['bits', -0.2, 0.01, -26.8, 0.5, 1.6], ['wet', -0.3, 0.009, -26.7, 0.6, 1.5]],
  'lane-lattice': [['bits', -0.8, 0.01, -21.7, 0.6, 1.8], ['floor', -0.85, 0.009, -21.7, 0.55, 2.0]],
  'lane-lit-window': [['runs', -1.375, 17.25, -4.4, 0.95, 0.9, 1.5708]],
  'lane-overhang': [['wet', 0.15, 0.012, -5.0, 1.0, 1.6], ['wet', -0.3, 0.013, 1.5, 0.8, 1.2]],
  'lane-wall-patched': [['runs', 1.475, 2.45, -9.4, 1.1, 1.3, -1.5708], ['runs', 1.475, 2.2, -13.2, 0.9, 1.5, -1.5708], ['runs', 1.475, 2.4, -16.2, 1.0, 1.2, -1.5708]],
  // Stay behind the stops and just under the hairline cracks, which sit 2.2 mm off the plaster.
  'lane-wall-plaster': [
    ['leak', 1.62, 1.759, repairDoor[0] + .001, .11, .68, 0],
    ['leak', 1.62, 1.779, repairDoor[1] - .001, .11, .64, Math.PI],
    ['leak', workshop.front + .001, 1.56, repairDoor[1] + .26, .36, 1.08, Math.PI / 2],
  ],
  'shop-black-telephones': [['floor', 2.22, 0.775, -0.93, 0.78, 0.4]],
  'shop-broom-price': [['floor', 1.43, 0.008, 2.2, 0.46, 0.46]],
  'shop-cigarettes': [['floor', 2.09, 0.8915, 2.36, 0.72, 0.24]],
  'shop-coil-boxes': [['wall', 2.39, 1.38, 0.192, 0.62, 0.22, 0]],
  'shop-end-shutter': [['bits', 23.2, 0.008, 22.9, 1.3, 1.0], ['wet', 23.0, 0.007, 22.7, 1.1, 0.8]],
  'shop-fishball-basket': [['floor', 18.6, 0.004, 18.92, 1.05, 1.05], ['wet', 18.45, 0.007, 18.7, 0.85, 0.75]],
  'shop-ginger': [['bits', 5.5, 0.01, 1.18, 0.35, 0.24]],
  'shop-ice-chest': [['floor', 2.09, 0.004, 2.2, 0.86, 0.58], ['wet', 1.84, 0.006, 1.9, 0.3, 0.26]],
  'shop-jerry-can': [['floor', 19.227, 0.0074, 19.643, 0.46, 0.25, -0.894]],
  'shop-longjing': [['floor', 2.82, 0.8915, 1.36, 0.21, 0.21]],
  'shop-meat-freezer': [['floor', 6.35, 0.004, 1.235, 0.7, 0.84], ['condensation', 5.98, 0.006, 1.12, 0.28, 0.35]],
  'shop-milk': [['floor', 6.34, 1.8955, 0.515, 0.34, 0.52]],
  'shop-mung-beans': [['floor', 3.17, 0.00012, 0.53, 0.36, 0.32]],
  'shop-net-balls': [['wall', 3.3, 2.15, 2.436, 0.75, 0.8, 3.1416]],
  'shop-open-set': [['floor', 3.32, 0.8535, -6.68, 0.52, 0.38], ['bits', 3.35, 0.855, -6.62, 0.55, 0.36]],
  'shop-phone-desk': [['floor', 15.6, 0.004, 11.19, 1.1, 1.2], ['bits', 15.5, 0.006, 11.3, 0.8, 0.7]],
  'shop-provisions-shutter': [['runs', 0.966, 2.6, 0.7, 1.1, 0.45, -1.5708]],
  'shop-radio-cassette': [['floor', 21.73, 0.004, 23.02, 0.8, 0.95]],
  'shop-radios': [['floor', 2.46, 0.262, -6.72, 0.38, 0.26], ['floor', 2.92, 0.262, -6.72, 0.38, 0.26], ['floor', 3.38, 0.262, -6.72, 0.38, 0.26], ['floor', 3.84, 0.262, -6.72, 0.38, 0.26], ['floor', 4.3, 0.262, -6.72, 0.38, 0.26]],
  'shop-repair-bench': [['floor', 3.4, 0.004, -6.7, 2.6, 0.9]],
  // Contact shade under the two channel shoes, on the bay's raised floor. The grit there is solid (rolled-shutter).
  'shop-repair-shutter': [['floor', 1.266, 0.0793, -6.765, 0.12, 0.12], ['floor', 1.266, 0.0793, -5.655, 0.1, 0.1]],
  'shop-repair-stool': [['floor', 3.21, 0.005, -6.13, 0.5, 0.5]],
  'shop-shelves': [['floor', 3.4, 0.006, 0.3, 3.0, 0.36]],
  // The standpipe pool and contact shade follow the mortar in south/walk/standpipe-fittings.
  'shop-repair-telephone': [['floor', 2.86, 0.8482, -6.84, 0.31, 0.31, -.42]],
  'shop-standpipe': [['wet', 18.5, 0.008, 15.95, 1.0, 0.85], ['floor', 18.55, 0.009, 15.9, 0.45, 0.4]],
  'shop-story-tin': [['floor', 2.846, 0.67515, 1.718, 0.166, 0.084, .19]],
}

// A shallow pool spreads from under the front lip into the gap beside the produce rack.
function freezerWater(c: CanvasRenderingContext2D, r: () => number) {
  c.beginPath()
  for (let i = 0; i < 128; i++) {
    const a = i * Math.PI / 64
    const radius = 1 + .12 * Math.sin(3 * a) + .08 * Math.cos(7 * a) + .04 * Math.sin(13 * a) + r() * .05
    c.lineTo(152 + 73 * radius * Math.cos(a), 128 + 72 * radius * Math.sin(a))
  }
  c.closePath()
  c.lineWidth = 9
  c.strokeStyle = '#392d1d32'
  c.stroke()
  c.fillStyle = '#1a211e78'
  c.fill()
  for (let i = 0; i < 38; i++) {
    const a = r() * Math.PI * 2
    const x = 136 + (96 + r() * 20) * Math.cos(a)
    const y = 128 + (84 + r() * 26) * Math.sin(a)
    c.beginPath()
    c.ellipse(x, y, 1 + r() ** 2 * 6, 1 + r() * 3, a, 0, Math.PI * 2)
    c.fill()
  }
}

const made = new Map<string, T.Material>()
export function markMaterial(kind: Kind, width = .11, height = .68, yaw = 0) {
  if (kind === 'leak') {
    const key = `leak-${width}-${height}-${yaw}`
    if (!made.has(key)) made.set(key, headLeak(width, height, 626 + Math.round(yaw * 2)))
    return made.get(key)!
  }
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
    } else if (look === 'condensation') freezerWater(c, r)
    else if (look === 'wet') for (let i = 0; i < 26; i++) {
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
  found = look === 'condensation' ? new T.MeshStandardMaterial({ ...settings, roughness: .14 })
    : look === 'wet' ? new T.MeshStandardMaterial({ ...settings, roughness: .06, metalness: .2 })
    : look === 'bits' || look === 'hair' ? new T.MeshLambertMaterial({ ...settings, alphaTest: .15 })
    // Stains take the wall's own light: unlit rust glows in a shaded corner. Contact shade stays unlit.
    : look === 'runs' ? new T.MeshLambertMaterial(settings) : new T.MeshBasicMaterial(settings)
  made.set(look, found)
  return found
}

// Solid pieces added where a flat mark was not enough. Each is tagged with the object it belongs to.
type Extra = (put: (geo: T.BufferGeometry, finish: string | T.Material, x: number, y: number, z: number) => T.Mesh) => void
const extras: Record<string, Extra> = {
  'shop-pears': put => {
    const { scraps, finish, shade } = pearScraps()
    put(scraps, finish, 5.8, 0, 1.22)
    put(new T.PlaneGeometry(.32, .16).rotateX(-Math.PI / 2), shade, 5.8, .0006, 1.22)
  },
  'lane-wall-patched': put => {
    // Trowelled repairs with ragged edges, no two the same size or mix, so the wall stops reading as a grid.
    const r = random(6173)
    for (const [y, z, w, h, color] of [[1.9, -9.9, .42, .6, '#6f6a60'], [2.2, -11.9, .3, .26, '#817b6e'], [1.2, -12.6, .2, .52, '#4e4a43'], [.55, -14.8, .5, .4, '#6a645a'], [1.75, -15.3, .34, .22, '#575249']] as const) {
      const edge = Array.from({ length: 19 }, (_, i) => {
        const a = i / 19 * Math.PI * 2, far = .72 + r() * .42
        return new T.Vector2(Math.cos(a) * w / 2 * far, Math.sin(a) * h / 2 * far)
      })
      put(new T.ExtrudeGeometry(new T.Shape(edge), { depth: .006, bevelEnabled: true, bevelSize: .006, bevelThickness: .003, bevelSegments: 1 }).rotateY(-Math.PI / 2), color, 1.474, y, z)
    }
  },
  // The stair window with a face cloth and a sock drying on its bars (window-washing.ts).
  'lane-upper-window': put => windowWashing((geometry, material) => put(geometry, material, 0, 0, 0)),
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
    const mark = new T.Mesh(plane, markMaterial(kind, w, h, yaw))
    mark.position.set(x, y, z)
    if (kind === 'wall' || kind === 'runs' || kind === 'leak') mark.rotation.y = yaw
    else mark.rotation.set(-Math.PI / 2, 0, yaw)
    mark.scale.set(w, h, 1)
    mark.userData.doc = id
    mark.userData.excludeFromBake = true
    root.add(mark)
  }
  for (const [id, build] of Object.entries(extras)) build((geo, finish, x, y, z) => {
    const mesh = new T.Mesh(geo, typeof finish === 'string' ? coat(finish) : finish)
    mesh.position.set(x, y, z)
    mesh.userData.doc = id
    mesh.userData.excludeFromBake = true
    root.add(mesh)
    return mesh
  })
  return root
}
