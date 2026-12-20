import * as T from 'three'
import { rod, random } from '../../../engine/objects'
import { canvasMap } from '../../../materials/canvas-map'

// A short flight of patched, worn stair treads that climbs toward -z, with a threshold slab
// at its foot (y = 0, z = 0). Every tread is chipped, so no edge is a ruled line.
export function wornSteps(o: T.Object3D, { width = 1, steps = 6, rise = .19, going = .26, seed = 12 } = {}) {
  const r = random(seed)
  const stone = (base: string, roughness: number) => new T.MeshStandardMaterial({ roughness, map: canvasMap(512, 512, c => {
    c.fillStyle = base; c.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 260; i++) { const x = r() * 512, y = r() * 512, R = 5 + r() * r() * 80, g = c.createRadialGradient(x, y, 0, x, y, R); g.addColorStop(0, i % 3 ? 'rgba(30,22,14,.34)' : 'rgba(208,200,184,.3)'); g.addColorStop(1, 'rgba(100,90,80,0)'); c.fillStyle = g; c.fillRect(x - R, y - R, R * 2, R * 2) }
    for (let i = 0; i < 5000; i++) { c.fillStyle = i % 2 ? 'rgba(20,14,8,.4)' : 'rgba(225,218,204,.25)'; c.fillRect(r() * 512, r() * 512, 2, 2) }
    c.strokeStyle = 'rgba(18,14,10,.7)'; c.lineWidth = 2
    for (let i = 0; i < 7; i++) { let x = r() * 512, y = r() * 512; c.beginPath(); c.moveTo(x, y); for (let j = 0; j < 7; j++) c.lineTo(x += (r() - .5) * 70, y += r() * 36); c.stroke() }
  }) })
  const tops = [stone('#78746c', .55), stone('#66605a', .45), stone('#807c74', .7)], face = stone('#56524c', .9), dirt = stone('#453522', .95)
  // A block whose front top edge is bitten and sagging.
  const slab = (w: number, h: number, d: number, mat: T.Material, wear: number) => {
    const g = new T.BoxGeometry(w, h, d, 18, 2, 4), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.sin(x * 17.3 + z * 29.1 + w * 7) * .5 + Math.sin(x * 41.7 + d * 11 + z * 13) * .5
      if (y > h * .4) p.setY(i, y - wear * (.5 - .5 * Math.cos(x / w * 5)) * .6 + k * wear * .45)
      if (z > d * .4) p.setZ(i, z + k * wear * (y > h * .4 ? 1.3 : .6))
    }
    g.computeVertexNormals()
    return new T.Mesh(g, mat)
  }
  for (let i = 0; i < steps; i++) {
    const y = rise * (i + 1), z = -going * i - .2
    const riser = slab(width, y - .04, going, face, .012); riser.position.set(0, (y - .04) / 2, z - going / 2); o.add(riser)
    const tread = slab(width, .045, going + .05, tops[i % 3], .02); tread.position.set((r() - .5) * .02, y - .022, z - going / 2 + .012); tread.rotation.y = (r() - .5) * .05; o.add(tread)
    for (let j = 0; j < 14; j++) {
      const bit = new T.Mesh(new T.IcosahedronGeometry(.006 + r() * r() * .024, 0), j % 3 ? dirt : face)
      bit.position.set((r() - .5) * width * .96, y - rise + .005, z + .012 + r() * .03); bit.scale.y = .45; o.add(bit)
    }
  }
  const sill = slab(width * 1.15, .09, .34, tops[0], .026); sill.position.set(0, .0, .02); o.add(sill)
  // The crack across the threshold and a patch of spilt ochre on the second tread.
  const crack = new T.MeshStandardMaterial({ color: '#120e0a', roughness: 1 })
  let x = .02, z = -.14
  for (let i = 0; i < 6; i++) { const nx = x + (r() - .4) * .06, nz = z + .058; rod(o, [x, .047, z], [nx, .047, nz], .0045, crack, 5); x = nx; z = nz }
  const spill = new T.MeshStandardMaterial({ color: '#9a7a2a', roughness: .5 })
  for (let i = 0; i < 26; i++) { const blot = new T.Mesh(new T.CircleGeometry(.008 + r() * r() * .034, 7).rotateX(-Math.PI / 2), spill); blot.position.set(.1 + (r() - .5) * .18, rise * 2 + .004 + i * .00005, -going - .25 + (r() - .5) * .1); o.add(blot) }
}
