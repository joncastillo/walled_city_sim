import * as T from 'three'
import { random, wire } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

let skins: T.MeshStandardMaterial[] | undefined

// Rose red rind in small raised scales, some with the green shoulder of fruit picked a day early.
function rinds() {
  return skins ??= ['#c8323a', '#b0283a', '#cf5a3a', '#9c3430'].map((ground, n) => {
    const r = random(881 + n)
    const paint = (relief: boolean) => (c: CanvasRenderingContext2D) => {
      c.fillStyle = relief ? '#404040' : ground
      c.fillRect(0, 0, 128, 128)
      if (!relief && n === 2) for (const [x, y] of [[30, 40], [95, 92]]) {
        const g = c.createRadialGradient(x, y, 2, x, y, 36)
        g.addColorStop(0, '#a9a84ad0'); g.addColorStop(1, '#a9a84a00')
        c.fillStyle = g; c.fillRect(0, 0, 128, 128)
      }
      // Eight by eight scales, staggered and wrapped so the picture tiles.
      for (let row = 0; row < 8; row++) for (let col = 0; col < 8; col++) {
        const x = col * 16 + (row % 2) * 8 + (r() - .5) * 3, y = row * 16 + (r() - .5) * 3
        for (const dx of [-128, 0, 128]) for (const dy of [-128, 0, 128]) {
          const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, 8.5)
          g.addColorStop(0, relief ? '#ffffff' : '#f08a6a90')
          g.addColorStop(.6, relief ? '#9a9a9a' : '#d0404000')
          g.addColorStop(1, relief ? '#40404000' : '#4a0c1490')
          c.fillStyle = g
          c.beginPath(); c.arc(x + dx, y + dy, 8.5, 0, 7); c.fill()
        }
      }
    }
    const map = canvasMap(128, 128, paint(false)), bump = canvasMap(128, 128, paint(true))
    bump.colorSpace = T.NoColorSpace
    for (const t of [map, bump]) t.wrapS = t.wrapT = T.RepeatWrapping
    return new T.MeshStandardMaterial({ map, bumpMap: bump, bumpScale: 2.2, roughness: .62, envMapIntensity: .35,
      emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .1 })
  })
}

// New rinds on the modelled fruit, projected straight through each piece so no seam shows.
export function lycheeSkins(fruit: T.Object3D[]) {
  const r = random(2903)
  for (const piece of fruit) piece.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const at = part.geometry.attributes.position, uv = new Float32Array(at.count * 2)
    for (let i = 0; i < at.count; i++) uv.set([(at.getX(i) + .7 * at.getZ(i)) / .036, (at.getY(i) + .5 * at.getZ(i) - .3 * at.getX(i)) / .036], i * 2)
    part.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
    part.material = rinds()[Math.floor(r() * 4)]
  })
}

// Brown stalks joining fruit into bunches, and one peeled to show it is sweet.
export function lycheeStalks(g: T.Group, x: number, y: number, z: number) {
  const r = random(6011), wood = new T.MeshLambertMaterial({ color: '#7a5a30' })
  for (let n = 0; n < 9; n++) {
    // A forked sprig: the cut end lifts, the fruit stems run down into the heap.
    const cx = x + (r() - .5) * .28, cz = z + (r() - .5) * .2, cy = y + .094, turn = r() * 6.3
    const at = (along: number, side: number, up: number): [number, number, number] =>
      [cx + Math.cos(turn) * along - Math.sin(turn) * side, cy + up, cz + Math.sin(turn) * along + Math.cos(turn) * side]
    wire(g, [at(-.038, .004, .022), at(-.012, -.003, .012), at(0, 0, .004)], .0024, wood)
    for (const [along, side] of [[.026, .012], [.03, -.014], [.012, .022]])
      wire(g, [at(0, 0, .004), at(along * .5, side * .6, .006), at(along, side, -.012)], .0013, wood)
  }
  const flesh = new T.Mesh(new T.SphereGeometry(.017, 16, 12), new T.MeshPhongMaterial({ color: '#d9cfc0', shininess: 100, emissive: '#1a1712' }))
  flesh.position.set(x + .11, y + .108, z - .1)
  g.add(flesh)
  const husk = new T.Mesh(new T.SphereGeometry(.0198, 18, 10, 0, 6.3, Math.PI * .42, Math.PI * .58), new T.MeshStandardMaterial({ color: '#b8303a', roughness: .7, side: T.DoubleSide }))
  husk.position.copy(flesh.position)
  g.add(husk)
}
