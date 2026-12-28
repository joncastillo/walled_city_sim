import * as T from 'three'
import { random } from '../../engine/objects'

// Soft grime decals for walls, ceilings and floors. Each kind is a grey alpha map drawn from a fixed seed,
// tinted per use, so every room shows the same stain in the same way and nothing is stored as a picture.
export type StainKind = 'run' | 'smudge' | 'splash' | 'scuff' | 'soot'
export type Facing = 'x+' | 'x-' | 'z+' | 'z-' | 'y+' | 'y-'

const sizes: Record<StainKind, [number, number]> = { run: [128, 512], smudge: [256, 256], splash: [256, 256], scuff: [512, 128], soot: [256, 256] }
const alphas = new Map<StainKind, T.CanvasTexture>()
const materials = new Map<string, T.MeshStandardMaterial>()

function draw(kind: StainKind, c: CanvasRenderingContext2D, w: number, h: number) {
  const r = random({ run: 11, smudge: 23, splash: 37, scuff: 41, soot: 59 }[kind])
  c.fillStyle = '#000'
  c.fillRect(0, 0, w, h)
  const blob = (x: number, y: number, rx: number, a: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, rx)
    g.addColorStop(0, 'rgba(255,255,255,' + a + ')')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    c.fillStyle = g
    c.fillRect(x - rx, y - rx, rx * 2, rx * 2)
  }
  if (kind === 'run') {
    for (let i = 0; i < 9; i++) {
      const x = 14 + r() * (w - 28), len = h * (.3 + r() * .7), width = 2 + r() * 7
      const g = c.createLinearGradient(0, 0, 0, len)
      g.addColorStop(0, 'rgba(255,255,255,.75)')
      g.addColorStop(.6, 'rgba(255,255,255,' + (.25 + r() * .3) + ')')
      g.addColorStop(1, 'rgba(255,255,255,0)')
      c.fillStyle = g
      c.fillRect(x - width / 2, 0, width, len)
      blob(x, len * .9, 6 + r() * 6, .35)
    }
    blob(w / 2, 0, w * .7, .55)
  } else if (kind === 'smudge') {
    for (let i = 0; i < 9; i++) blob(w * (.25 + r() * .5), h * (.25 + r() * .5), 40 + r() * 70, .16 + r() * .2)
  } else if (kind === 'splash') {
    for (let i = 0; i < 320; i++) {
      const d = r() ** 1.6, a = r() * 6.3
      c.fillStyle = 'rgba(255,255,255,' + (.25 + r() * .6) + ')'
      c.beginPath()
      c.arc(w / 2 + Math.cos(a) * d * w * .48, h / 2 + Math.sin(a) * d * h * .48, .6 + r() * (2.6 - d * 1.5), 0, 7)
      c.fill()
    }
  } else if (kind === 'scuff') {
    c.lineCap = 'round'
    for (let i = 0; i < 26; i++) {
      c.strokeStyle = 'rgba(255,255,255,' + (.1 + r() * .35) + ')'
      c.lineWidth = 1 + r() * 4
      const y = h * (.15 + r() * .7), x = r() * w * .5
      c.beginPath()
      c.moveTo(x, y)
      c.lineTo(x + w * (.2 + r() * .5), y + (r() - .5) * 10)
      c.stroke()
    }
    blob(w / 2, h / 2, w * .45, .16)
  } else {
    blob(0, 0, w, .95)
    for (let i = 0; i < 260; i++) blob(r() * w * .8, r() * h * .8, 2 + r() * 5, .3 * (1 - Math.hypot(0, 0)))
  }
}

function alpha(kind: StainKind) {
  let map = alphas.get(kind)
  if (!map) {
    const [w, h] = sizes[kind]
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    draw(kind, canvas.getContext('2d')!, w, h)
    map = new T.CanvasTexture(canvas)
    map.anisotropy = 4
    alphas.set(kind, map)
  }
  return map
}

const turn: Record<Facing, [number, number, number]> = {
  'z+': [0, 0, 0], 'z-': [0, Math.PI, 0], 'x+': [0, Math.PI / 2, 0], 'x-': [0, -Math.PI / 2, 0],
  'y+': [-Math.PI / 2, 0, 0], 'y-': [Math.PI / 2, 0, 0],
}

// Place one stain of size [width, height] at a point on a surface that faces the given way.
export function stain(parent: T.Object3D, kind: StainKind, at: [number, number, number], size: [number, number],
  facing: Facing, tint = '#3a3126', opacity = .5, spin = 0) {
  const key = kind + tint + opacity
  if (!materials.has(key)) {
    materials.set(key, new T.MeshStandardMaterial({
      color: tint, alphaMap: alpha(kind), transparent: true, opacity, depthWrite: false,
      userData: { chunkNoCollision: true },
      roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    }))
  }
  const mesh = new T.Mesh(new T.PlaneGeometry(size[0], size[1]), materials.get(key)!)
  mesh.position.set(...at)
  mesh.quaternion.setFromEuler(new T.Euler(...turn[facing]))
  mesh.rotateZ(spin)
  mesh.userData.excludeFromBake = true
  parent.add(mesh)
  return mesh
}
