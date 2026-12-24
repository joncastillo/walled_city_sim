import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../engine/objects'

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

// The shop's mark sits on the front of a bag, a quarter of the way round its picture.
function mark(c: CanvasRenderingContext2D) {
  c.fillStyle = c.strokeStyle = '#8c201acc'
  c.textAlign = 'center'
  c.font = 'bold 30px "Microsoft JhengHei", "Noto Serif CJK TC", serif'
  c.fillText('\u8FB2\u8A18\u8FA6\u9928', 128, 146)
  c.font = 'bold 11px sans-serif'
  c.fillText('THANK YOU', 128, 164)
  c.lineWidth = 2
  c.strokeRect(62, 116, 132, 56)
}

export type Film = 'red' | 'white' | 'striped' | 'paper' | 'pink' | 'blue'
const base: Record<Film, string> = { red: '#a8382e', white: '#d9d4c4', striped: '#dcd6c6', paper: '#a5845a', pink: '#c58a86', blue: '#587a9a' }
const made = new Map<Film, T.MeshStandardMaterial>()

export function film(kind: Film) {
  let material = made.get(kind)
  if (material) return material
  const paper = kind === 'paper'
  const map = canvasMap(512, 256, c => {
    c.fillStyle = base[kind]
    c.fillRect(0, 0, 512, 256)
    if (kind === 'striped') {
      c.fillStyle = '#a43a30d0'
      for (let x = 0; x < 512; x += 42) c.fillRect(x, 0, 18, 256)
    }
    if (kind === 'white' || paper) mark(c)
    creased(c, kind.length * 71 + kind.charCodeAt(0), paper ? .16 : .24)
    // Grime gathers toward the bottom.
    const low = c.createLinearGradient(0, 130, 0, 256)
    low.addColorStop(0, '#30201000')
    low.addColorStop(1, '#30201048')
    c.fillStyle = low
    c.fillRect(0, 0, 512, 256)
  })
  material = new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: paper ? .8 : 1.6, roughness: paper ? .92 : .36, side: T.DoubleSide })
  made.set(kind, material)
  return material
}
