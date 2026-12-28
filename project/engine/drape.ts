import { sceneImage } from '../../engine/scene-image'
import * as T from 'three'
import { textureURL } from '../../engine/quality'
import { hold } from '../materials/painted'

// Wrap paintings of five straight views around a model. Each face takes the view it points at most.
// Plain materials are replaced, while glowing lamps and drawn labels keep their own.
export type View = 'left' | 'right' | 'front' | 'back' | 'top'

const sheets = new Map<string, T.Texture>()

function sheet(url: string) {
  if (!sheets.has(url)) {
    const map = new T.Texture()
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    hold(sceneImage(url).then(image => { map.image = image; map.needsUpdate = true }))
    sheets.set(url, map)
  }
  return sheets.get(url)!
}

function facing(n: T.Vector3): View {
  const x = Math.abs(n.x), y = Math.abs(n.y), z = Math.abs(n.z)
  if (y > x && y > z) return 'top'
  return z >= x ? n.z > 0 ? 'left' : 'right' : n.x > 0 ? 'front' : 'back'
}

// Where a point falls in each painting, matching an upright camera on that side of the bounds.
function place(view: View, p: T.Vector3, box: T.Box3, size: T.Vector3): [number, number] {
  const x = (p.x - box.min.x) / size.x, y = (p.y - box.min.y) / size.y, z = (p.z - box.min.z) / size.z
  if (view === 'left') return [x, y]
  if (view === 'right') return [1 - x, y]
  if (view === 'front') return [1 - z, y]
  if (view === 'back') return [z, y]
  return [x, 1 - z]
}

/** files maps paths ending in name-view.webp or name-view-phone.webp to their URLs. */
export function drape(model: T.Group, files: Record<string, string>, name: string) {
  model.updateMatrixWorld(true)
  const box = new T.Box3().setFromObject(model), size = box.getSize(new T.Vector3())
  const out = new T.Group()
  const parts = new Map<string, { look: T.Material, at: number[], normal: number[], uv: number[] }>()
  const corner = [new T.Vector3(), new T.Vector3(), new T.Vector3()], face = new T.Triangle(), n = new T.Vector3()
  model.traverse(object => {
    if (!(object instanceof T.Mesh)) return
    const look = object.material as T.MeshPhongMaterial
    const geometry = (object.geometry.index ? object.geometry.toNonIndexed() : object.geometry.clone()).applyMatrix4(object.matrixWorld)
    if (look instanceof T.MeshBasicMaterial || (look.map as T.CanvasTexture | null)?.isCanvasTexture) {
      out.add(new T.Mesh(geometry, look))
      return
    }
    const at = geometry.getAttribute('position'), normal = geometry.getAttribute('normal')
    for (let i = 0; i < at.count; i += 3) {
      corner.forEach((c, k) => c.fromBufferAttribute(at, i + k))
      const view = facing(face.set(corner[0], corner[1], corner[2]).getNormal(n))
      const key = look.uuid + view
      if (!parts.has(key)) {
        const skin = look.clone()
        const file = name+'-'+view+'.webp'
        skin.map = sheet(textureURL(file,files['./paint/'+file]))
        skin.color.set('#ffffff')
        parts.set(key, { look: skin, at: [], normal: [], uv: [] })
      }
      const part = parts.get(key)!
      corner.forEach((c, k) => {
        part.at.push(c.x, c.y, c.z)
        part.normal.push(normal.getX(i + k), normal.getY(i + k), normal.getZ(i + k))
        part.uv.push(...place(view, c, box, size))
      })
    }
    geometry.dispose()
  })
  for (const { look, at, normal, uv } of parts.values()) {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(at, 3))
    geometry.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    out.add(new T.Mesh(geometry, look))
  }
  return out
}
