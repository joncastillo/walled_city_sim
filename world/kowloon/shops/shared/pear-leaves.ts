import * as T from 'three'
import { fruitLeaves } from '../../../../components/retail/fruit-packing'
import { random } from '../../../../engine/objects'
import { canvasMap } from '../../../../materials/canvas-map'

// A few leaves still on the stalks, as they come down from the north.
export function pearLeaves(g: T.Group, x: number, y: number, z: number) {
  fruitLeaves(g, [x, y + .072, z], [.3, .2], random(5077), 7)
}

let skins: T.MeshStandardMaterial[] | undefined

// Snow pears are pale straw yellow, freckled with russet pores, some still green and some bruised.
function snowPear() {
  return skins ??= ['#dcc66e', '#cfc26a', '#d9b45c'].map((ground, n) => {
    const r = random(311 + n)
    const map = canvasMap(256, 256, c => {
      c.fillStyle = ground
      c.fillRect(0, 0, 256, 256)
      // Soft patches and freckles, wrapped so the picture tiles.
      const spot = (x: number, y: number, size: number, colour: string, soft: boolean) => {
        for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
          if (soft) {
            const g = c.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, size)
            g.addColorStop(0, colour); g.addColorStop(1, colour.slice(0, 7) + '00')
            c.fillStyle = g
          } else c.fillStyle = colour
          c.beginPath(); c.arc(x + dx, y + dy, size, 0, 7); c.fill()
        }
      }
      for (let i = 0; i < 14; i++) spot(r() * 256, r() * 256, 24 + r() * 40, ['#eede9080', '#a8b05060', '#c8904a50'][i % 3], true)
      for (let i = 0; i < 1500; i++) spot(r() * 256, r() * 256, .6 + r() * r() * 1.9, '#8a5a2ab0', false)
      for (let i = 0; i < 2; i++) spot(r() * 256, r() * 256, 7 + r() * 8, '#6a421ec0', true)
    })
    map.wrapS = map.wrapT = T.RepeatWrapping
    return new T.MeshStandardMaterial({ map, roughness: .48, envMapIntensity: .4, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: .09 })
  })
}

// The new skin is projected straight through each modelled pear, so no seam shows.
export function pearSkins(fruit: T.Object3D[]) {
  const r = random(733)
  for (const piece of fruit) piece.traverse(part => {
    if (!(part instanceof T.Mesh)) return
    const at = part.geometry.attributes.position, uv = new Float32Array(at.count * 2)
    for (let i = 0; i < at.count; i++) uv.set([(at.getX(i) + .6 * at.getZ(i)) / .11, (at.getY(i) + .45 * at.getZ(i) - .3 * at.getX(i)) / .11], i * 2)
    part.geometry.setAttribute('uv', new T.BufferAttribute(uv, 2))
    part.material = snowPear()[Math.floor(r() * 3)]
  })
}
