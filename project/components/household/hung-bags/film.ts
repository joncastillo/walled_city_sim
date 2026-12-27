import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// The skins of the bags. Creases are painted into the colour and pressed in as relief.
function creased(c: CanvasRenderingContext2D, seed: number, strength: number) {
  const r = random(seed)
  for (let i = 0; i < 260; i++) {
    let x = r() * 512, y = r() * 256
    c.strokeStyle = i % 2 ? `rgba(255,255,255,${r() * strength})` : `rgba(20,10,5,${r() * strength})`
    c.lineWidth = .6 + r() * r() * 5
    c.beginPath()
    c.moveTo(x, y)
    for (let k = 0; k < 3; k++) c.lineTo(x += (r() - .5) * 36, y += (r() - .2) * 30)
    c.stroke()
  }
}

export type Film = 'red' | 'white' | 'striped' | 'paper' | 'pink' | 'blue'
const base: Record<Film, string> = { red: '#a8382e', white: '#d9d4c4', striped: '#dcd6c6', paper: '#a5845a', pink: '#c58a86', blue: '#587a9a' }
// How much one layer of each skin hides. Thin film lets its load show; creases and grime painted over it hide more.
const cover: Record<Film, number> = { red: .76, white: .6, striped: .56, paper: 1, pink: .62, blue: .68 }
const made = new Map<Film, T.MeshStandardMaterial>()

export function film(kind: Film) {
  let material = made.get(kind)
  if (material) return material
  const paper = kind === 'paper'
  const map = canvasMap(512, 256, c => {
    c.fillStyle = base[kind]
    c.globalAlpha = cover[kind]
    c.fillRect(0, 0, 512, 256)
    c.globalAlpha = 1
    if (kind === 'striped') {
      c.fillStyle = '#a43a30d0'
      for (let x = 0; x < 512; x += 42) c.fillRect(x, 0, 18, 256)
    }
    creased(c, kind.length * 71 + kind.charCodeAt(0), paper ? .16 : .24)
    // Grime gathers toward the bottom.
    const low = c.createLinearGradient(0, 130, 0, 256)
    low.addColorStop(0, '#30201000')
    low.addColorStop(1, '#30201048')
    c.fillStyle = low
    c.fillRect(0, 0, 512, 256)
  })
  material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: paper ? .8 : 1.6, roughness: paper ? .92 : .36, side: T.DoubleSide, transparent: !paper, depthWrite: paper })
  made.set(kind, material)
  return material
}

// The shop's mark. It is cut out rather than blended, so it stays in front of the see-through film.
let ink: T.MeshStandardMaterial | undefined
function printing() {
  if (ink) return ink
  const map = canvasMap(384, 256, c => {
    c.fillStyle = c.strokeStyle = '#8c201a'
    c.textAlign = 'center'
    c.font = 'bold 76px "Microsoft JhengHei", "Noto Serif CJK TC", serif'
    c.fillText('\u8FB2\u8A18\u8FA6\u9928', 192, 122, 336)
    c.font = 'bold 36px sans-serif'
    c.fillText('THANK YOU', 192, 178)
    c.lineWidth = 7
    c.strokeRect(10, 36, 364, 176)
    // Ink rubbed off along the creases.
    const r = random(83)
    c.globalCompositeOperation = 'destination-out'
    c.lineWidth = 2.5
    for (let i = 0; i < 90; i++) {
      const x = r() * 384, y = r() * 256
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + (r() - .5) * 40, y + (r() - .3) * 34)
      c.stroke()
    }
  })
  map.wrapS = map.wrapT = T.ClampToEdgeWrapping
  return ink = new T.MeshStandardMaterial({ map, alphaTest: .45, roughness: .5, polygonOffset: true, polygonOffsetFactor: -2 })
}

// The mark printed on the front of a bag: a copy of the faces turned toward +Z, mapped flat from the front so it
// follows the creases and never runs round the sides. `wide`, `high` and `middle` are in the shape's own units.
export function frontPrint(shape: T.BufferGeometry, wide: number, high: number, middle = 0) {
  const flat = shape.index ? shape.toNonIndexed() : shape
  const at = flat.attributes.position, normal = flat.attributes.normal
  const places: number[] = [], normals: number[] = [], uvs: number[] = []
  for (let i = 0; i < at.count; i += 3) {
    if (![i, i + 1, i + 2].every(k => at.getZ(k) > 0 && normal.getZ(k) > .35)) continue
    for (let k = i; k < i + 3; k++) {
      places.push(at.getX(k), at.getY(k), at.getZ(k))
      normals.push(normal.getX(k), normal.getY(k), normal.getZ(k))
      uvs.push(at.getX(k) / wide + .5, (at.getY(k) - middle) / high + .5)
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(places, 3))
  geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  return new T.Mesh(geometry, printing())
}
