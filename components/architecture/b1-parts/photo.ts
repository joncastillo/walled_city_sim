import * as T from 'three'
import { scanCatalog, type ScanId } from '../../../materials/scan-catalog'
import { scan } from '../../../materials/scans'
import { artWash } from '../../../materials/art-wash'
import { fine, fineSpan, type FineKind } from '../../../materials/fine'

/** Scan or fine texture, tint, roughness and metalness for a part material of a given name. */
export type PhotoFinish = [ScanId | FineKind, string, number?, number?]

// The ironwork, stone and rag of the stair parts, shared so no part is left a flat colour.
export const stairFinishes: Record<string, PhotoFinish> = {
  'door-iron': ['rusty_metal_02', '#8d857a', .6, .5],
  'frame-iron': ['rusty_metal_02', '#9a9082', .6, .5],
  'window-iron': ['rusty_metal_02', '#9a9082', .6, .5],
  'pipe-iron': ['rusty_metal_02', '#8a8074', .6, .5],
  'frame-sill': ['concrete_floor_worn_001', '#8f8a7e', .85],
  'frame-brick': ['cracked_concrete_wall', '#8a8276', .95],
  'pipe-lagging': ['plastered_wall', '#8c826e', .97],
  nosing: ['concrete_floor_worn_001', '#e8e0d0', .65],
}

const made = new Map<string, T.MeshStandardMaterial>()

// The project's tiling photo materials, box projected in metres over each named part.
export function photoParts(group: T.Object3D, finishes: Record<string, PhotoFinish> = stairFinishes) {
  group.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    // Materials without a name are picked out by their colour.
    const own = o.material as T.MeshStandardMaterial
    const name = own.name || (own.color ? '#' + own.color.getHexString() : ''), spec = finishes[name]
    if (!spec) return
    const [id, tint, roughness = .85, metalness = 0] = spec
    const geo: T.BufferGeometry = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    const at = geo.attributes.position, span = id in fineSpan ? fineSpan[id as FineKind] : scanCatalog[id as ScanId].spanM ?? 1
    const uv = new Float32Array(at.count * 2)
    const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), n = new T.Vector3()
    for (let i = 0; i < at.count; i += 3) {
      a.fromBufferAttribute(at, i); b.fromBufferAttribute(at, i + 1); c.fromBufferAttribute(at, i + 2)
      T.Triangle.getNormal(a, b, c, n)
      const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z)
      for (const [k, p] of [a, b, c].entries()) {
        uv[(i + k) * 2] = (x > y && x > z ? p.z : p.x) / span
        uv[(i + k) * 2 + 1] = (y > x && y >= z ? p.z : p.y) / span
      }
    }
    geo.setAttribute('uv', new T.BufferAttribute(uv, 2))
    geo.deleteAttribute('tangent')
    o.geometry = geo
    const key = [name, id, tint, !!geo.attributes.color].join()
    let finish = made.get(key)
    if (!finish) {
      finish = new T.MeshStandardMaterial({ ...(id in fineSpan ? { map: fine(id as FineKind) } : scan(id as ScanId)), color: tint, roughness, metalness, vertexColors: !!geo.attributes.color })
      finish.name = name
      // Rust runs down the paint and iron of the stair's pipes (materials/art-wash.ts).
      if (name === 'pipe-paint' || name === 'pipe-iron') artWash(finish, { name: 'stpipe', tile: .7, mean: [.695, .631, .594], amount: .8 })
      made.set(key, finish)
    }
    o.material = finish
  })
}
