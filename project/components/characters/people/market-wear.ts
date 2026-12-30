import * as T from 'three'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'
import type { Person } from '.'

// Things market people wear and shoulder. Put them on before posing: each is fitted to the body standing straight
// and then carried by its bone. The figure's feet are at the origin and it faces -z.
export type Wear = 'apron' | 'towel' | 'hat' | 'pouch' | 'watch'

const made = new Map<string, T.MeshStandardMaterial>()
function cloth(key: string, base: string, draw?: (c: CanvasRenderingContext2D, r: () => number) => void) {
  let m = made.get(key)
  if (!m) made.set(key, m = new T.MeshStandardMaterial({ roughness: .92, side: T.DoubleSide, map: canvasMap(256, 256, c => {
    const r = random(key.length * 131 + key.charCodeAt(0))
    c.fillStyle = base; c.fillRect(0, 0, 256, 256)
    for (let i = 0; i < 256; i += 3) { c.fillStyle = 'rgba(30,22,12,.14)'; c.fillRect(i, 0, 1, 256); c.fillStyle = 'rgba(255,248,226,.1)'; c.fillRect(0, i, 256, 1) }
    draw?.(c, r)
    for (let i = 0; i < 60; i++) {
      const x = r() * 256, y = 70 + r() * 186, s = 4 + r() * 24, stain = c.createRadialGradient(x, y, 0, x, y, s)
      stain.addColorStop(0, 'rgba(60,40,18,.25)'); stain.addColorStop(1, 'rgba(60,40,18,0)')
      c.fillStyle = stain; c.fillRect(x - s, y - s, s * 2, s * 2)
    }
  }) }))
  return m
}
const hessian = () => cloth('hessian', '#9a8058', (c, r) => {
  for (let i = 0; i < 256; i += 6) { c.fillStyle = 'rgba(60,42,20,.3)'; c.fillRect(i, 0, 2, 256); c.fillRect(0, i, 256, 2) }
  for (let i = 0; i < 700; i++) { c.fillStyle = r() < .5 ? 'rgba(220,196,150,.3)' : 'rgba(50,34,16,.3)'; c.fillRect(r() * 256, r() * 256, 1 + r() * 9, 1) }
  c.fillStyle = 'rgba(122,30,20,.75)'; c.font = '900 56px "KaiTi", "Noto Serif CJK TC", serif'; c.textAlign = 'center'; c.fillText('\u6cf0\u7c73', 128, 116)
  c.font = '700 22px Arial'; c.fillText('50 CATTIES', 128, 150)
})

// A sheet wrapped part way round the front of the trunk: radius and height at each level from the top down.
function wrap(levels: [y: number, half: number, depth: number, arc: number][], fold = 0) {
  const across = 20, pos: number[] = [], uv: number[] = [], index: number[] = []
  levels.forEach(([y, half, depth, arc], j) => {
    for (let i = 0; i <= across; i++) {
      const u = i / across, a = (u - .5) * arc
      const ripple = fold * (j / (levels.length - 1)) * Math.sin(u * 23)
      pos.push(Math.sin(a) * half / Math.sin(Math.min(arc / 2, Math.PI / 2)), y, -Math.cos(a) * depth - ripple)
      uv.push(u, 1 - j / (levels.length - 1))
      if (i && j) { const q = j * (across + 1) + i; index.push(q - across - 2, q - 1, q - across - 1, q - across - 1, q - 1, q) }
    }
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export function dressFor(man: Person, wear: Wear[], seed: number) {
  const { model, bones } = man, r = random(seed * 17 + 3)
  model.updateMatrixWorld(true)
  const at = (bone: T.Object3D) => model.worldToLocal(bone.getWorldPosition(new T.Vector3()))
  const hip = at(bones.hips), head = at(bones.head)
  const put = (bone: T.Object3D, o: T.Object3D) => { model.add(o); o.updateMatrixWorld(true); bone.attach(o) }
  for (const item of wear) {
    if (item === 'apron') {
      const g = new T.Group(), colour = ['#3f4a5c', '#8a8268', '#5a3f34'][seed % 3], m = cloth('apron' + colour, colour)
      const waist = hip.y + .08
      g.add(new T.Mesh(wrap([[waist, .18, .168, 2.5], [waist - .14, .2, .185, 2.3], [waist - .34, .19, .18, 2], [waist - .52, .19, .185, 1.9]], .012), m))
      // The tape round the waist, knotted behind.
      g.add(new T.Mesh(new T.TorusGeometry(.15, .005, 6, 36).rotateX(Math.PI / 2).scale(1.18, 1.4, 1.08).translate(0, waist, 0), m))
      for (const s of [-1, 1]) wire(g, [[s * .015, waist, .14], [s * .05, waist - .08, .15], [s * .06, waist - .2, .14]], .006, m)
      put(bones.hips, g)
    } else if (item === 'towel') {
      const m = cloth('towel', '#d8d2c0', c => { c.fillStyle = '#a8443a'; c.fillRect(0, 196, 256, 14); c.fillRect(0, 220, 256, 6) })
      put(bones.torso, new T.Mesh(towel(head.y, 7 + (r() + r()) * 9), m))
    } else if (item === 'hat') {
      // A woven straw hat with a low crown and a wide brim.
      const m = cloth('straw', '#b99a5c', c => { for (let y = 0; y < 256; y += 9) for (let x = (y / 9 % 2) * 6; x < 256; x += 12) { c.fillStyle = 'rgba(90,64,24,.45)'; c.fillRect(x, y, 6, 4) } })
      const hat = new T.Mesh(new T.LatheGeometry([[0, .09], [.06, .086], [.095, .066], [.108, .022], [.118, .004], [.19, -.022], [.235, -.042], [.232, -.049]].map(([a, b]) => new T.Vector2(a, b)), 32), m)
      hat.position.set(0, head.y + .15, .002)
      hat.rotation.set(.08, 0, (r() - .5) * .12)
      put(bones.head, hat)
    } else if (item === 'pouch') {
      // The takings, in a canvas pouch on a belt.
      const g = new T.Group(), m = cloth('pouch', '#4c4632'), y = hip.y + .08
      g.add(new T.Mesh(new T.TorusGeometry(.15, .005, 6, 36).rotateX(Math.PI / 2).scale(1.16, 1.6, 1.02).translate(0, y, 0), m))
      const bag = new T.Mesh(new T.SphereGeometry(.075, 16, 10).scale(1, .72, .42), m)
      bag.position.set(.07, y - .045, -.162)
      g.add(bag)
      const flap = new T.Mesh(new T.BoxGeometry(.14, .035, .012), m)
      flap.position.set(.07, y - .018, -.196)
      g.add(flap)
      put(bones.hips, g)
    } else {
      const band = new T.Mesh(new T.TorusGeometry(.029, .0045, 6, 20).rotateX(Math.PI / 2), new T.MeshStandardMaterial({ color: '#8d8f8a', roughness: .3, metalness: .8 }))
      band.position.copy(at(bones.handL)).y += .02
      put(bones.elbowL, band)
    }
  }
}

/** A filled gunny sack with its neck tied, lying along z with the neck toward -z, its middle at the origin. */
export function gunnySack() {
  const g = new T.Group()
  const body = new T.LatheGeometry([[0, -.27], [.1, -.265], [.155, -.22], [.168, -.08], [.16, .08], [.13, .18], [.06, .235], [.03, .25], [.042, .285], [.055, .305], [0, .3]].map(([a, b]) => new T.Vector2(a, b)), 28)
  body.rotateX(-Math.PI / 2)
  const p = body.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i)
    // Lumpy with what is in it, and flattened where it bears on the shoulder.
    const lump = 1 + .07 * Math.sin(x * 33 + z * 19) + .05 * Math.sin(y * 41 - z * 27)
    p.setXYZ(i, x * lump, y < 0 ? y * .62 * lump : y * .9 * lump, z)
  }
  body.computeVertexNormals()
  g.add(new T.Mesh(body, hessian()))
  g.add(new T.Mesh(new T.TorusGeometry(.033, .008, 6, 18).translate(0, 0, -.252), cloth('twine', '#6b5530')))
  return g
}

// One folded strip across the nape and down the two sides of the chest.
// The edge curves give the towel width as it rolls over each shoulder.
function towel(head: number, offset: number) {
  const geometry = new T.BufferGeometry()
  const position: number[] = [], uv: number[] = [], index: number[] = []
  const scale = head / 1.458
  const across = 10, rows = 30
  for (const side of [-1, 1]) {
    const end = 302 + side * offset
    const centre = new T.CatmullRomCurve3([
      [0, 38, 62], [48, 39, 48], [66, 47, 17], [70, 56, -28], [67, 79, -70],
      [55, 119, -93], [51, 173, -114], [55, 224, -126], [61, end, -129],
    ].map(([x, y, z]) => new T.Vector3(x * side, -y, z)))
    const start = position.length / 3
    for (let i = 0; i <= rows; i++) {
      const t = i / rows
      const at = centre.getPoint(t), down = centre.getTangent(t)
      const roll = T.MathUtils.smoothstep(t, .09, .47) * Math.PI / 2
      const width = new T.Vector3(side * Math.sin(roll), Math.cos(roll), 0).projectOnPlane(down).normalize()
      const out = width.clone().cross(down).multiplyScalar(side)
      const half = 17 + 10 * T.MathUtils.smoothstep(t, .37, .9)
      for (let j = 0; j <= across; j++) {
        const u = j / across, w = 2 * u - 1
        const ridge = 2.7 * Math.cos(10 * w + t * 4) + 2.2 * w * w
        const p = at.clone().addScaledVector(width, half * w).addScaledVector(out, ridge)
        position.push(.001 * scale * p.x, head + .001 * scale * p.y, .001 * scale * p.z)
        uv.push(u, 1 - t)
        if (i === 0 || j === 0) continue
        const a = start + i * (across + 1) + j, b = a - across - 1
        if (side > 0) index.push(b - 1, b, a, b - 1, a, a - 1)
        else index.push(b - 1, a, b, b - 1, a - 1, a)
      }
    }
  }
  geometry.setIndex(index)
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.computeVertexNormals()
  return geometry
}
