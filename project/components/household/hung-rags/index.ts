import * as T from 'three'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Sacking and old cloth slung over a hook, in metres. x, y is the middle of the piece and z its standoff.
export type Rag = { x: number, y: number, z: number, wide: number, tall: number, tone: string, phase: number, hessian?: boolean }

// An open crisscross weave for hessian, a closer twill for cloth; both stained, with loose threads at the hem.
function weave(tone: string, hessian: boolean, seed: number) {
  const r = random(seed)
  return canvasMap(256, 512, c => {
    c.fillStyle = tone; c.fillRect(0, 0, 256, 512)
    const pitch = hessian ? 6 : 3
    // Threads in short irregular lengths, thick and thin, so no line runs straight down the whole cloth.
    const thread = () => r() < .55 ? 'rgba(40,26,10,' + (.1 + r() * .22) + ')' : 'rgba(255,232,180,' + (.05 + r() * .12) + ')'
    for (let x = 0; x < 256; x += pitch) for (let y = -r() * 30, long = 0; y < 512; y += long) { long = 8 + r() * 46; c.fillStyle = thread(); c.fillRect(x + r() * 1.5, y, pitch * (.3 + r() * .35), long) }
    for (let y = 0; y < 512; y += pitch) for (let x = -r() * 30, long = 0; x < 256; x += long) { long = 8 + r() * 46; c.fillStyle = thread(); c.fillRect(x, y + r() * 1.5, long, pitch * (.3 + r() * .35)) }
    for (let i = 0; i < 70; i++) {
      const x = r() * 256, y = r() * 512, R = 8 + r() * r() * 70, g = c.createRadialGradient(x, y, 0, x, y, R)
      g.addColorStop(0, i % 4 ? 'rgba(52,36,18,.3)' : 'rgba(228,214,170,.2)'); g.addColorStop(1, 'rgba(80,60,30,0)')
      c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2)
    }
    // Grime where it has wiped hands and brushed the wall, and a stitched hem.
    const foot = c.createLinearGradient(0, 330, 0, 512)
    foot.addColorStop(0, 'rgba(30,22,12,0)'); foot.addColorStop(1, 'rgba(30,22,12,.5)')
    c.fillStyle = foot; c.fillRect(0, 330, 256, 182)
    c.fillStyle = 'rgba(48,34,18,.55)'
    for (let x = 4; x < 252; x += 9) c.fillRect(x, 484 + r() * 2, 5, 2)
    // Torn and frayed lower edge: cut gaps between the trailing threads.
    c.globalCompositeOperation = 'destination-out'
    for (let x = 0; x < 256; x += 2 + r() * 3) c.fillRect(x, 512 - (4 + r() * r() * 30), 1 + r() * 2, 40)
    for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(30 + r() * 196, 120 + r() * 340, 1 + r() * 4, 2 + r() * 9, r(), 0, 7); c.fill() }
    c.globalCompositeOperation = 'source-over'
  })
}

export function hungRags(o: T.Object3D, rags: readonly Rag[], seed = 61) {
  rags.forEach(({ x, y, z, wide, tall, tone, phase, hessian = false }, n) => {
    const geometry = new T.PlaneGeometry(wide, tall, 28, 40), at = geometry.attributes.position
    for (let i = 0; i < at.count; i++) {
      const u = at.getX(i) / wide, v = Math.max(0, .5 - at.getY(i) / tall)
      // Gathered at the hook, then falling in folds that widen and drift.
      const spread = .3 + .7 * Math.min(1, v * 1.8) ** .7
      const fold = Math.sin(u * 19 + phase + Math.sin(v * 3 + phase) * 1.4) * (.012 + .016 * v)
      const crease = Math.sin(u * 7 - v * 13 + phase) * .006
      at.setXYZ(i, at.getX(i) * spread + Math.sin(v * 6 + phase) * .016 + fold * .3,
        at.getY(i) - (1 - v) * u * u * .2 + Math.sin(u * 11 + phase) * .025 * v * v, fold + crease + Math.sin(v * 2.6) * .012)
    }
    geometry.computeVertexNormals()
    const map = weave(tone, hessian, seed + n)
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ map, bumpMap: map, bumpScale: hessian ? 1.8 : 1.2,
      roughness: .96, side: T.DoubleSide, alphaTest: .5 }))
    mesh.position.set(x, y, z)
    mesh.rotation.z = (phase - 2) * .03
    o.add(mesh)
  })
}
