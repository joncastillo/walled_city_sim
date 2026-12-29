import * as T from 'three'
import { rod } from '../../../../engine/objects'

// Dimensions in metres. Local +Z faces the street. The back of the case is at zero.
// The folds, edge returns and fixings are estimates within the photographed outlines.
type Slot = [number, number, number, number]
export const tileWidth = .92, tileHeight = .9
export const iron = '#3d3a34'

export function panelFinish(map: T.Texture, width: number, height: number) {
  return {
    width, height,
    tin: new T.MeshStandardMaterial({ map, roughness: .64, metalness: .1 }),
    enamel: new T.MeshStandardMaterial({ map, roughness: .38, metalness: .04 }),
    cloth: new T.MeshStandardMaterial({ map, roughness: .96, side: T.DoubleSide }),
  }
}

export function hangPanel(group: T.Group, finish: ReturnType<typeof panelFinish>, slot: Slot,
  width: number, height: number, kind: 'tiles' | 'hex' | 'cola' | undefined, cloth: boolean, enamel: boolean, count: number) {
  const [left, top, sw, sh] = slot
  const paint = enamel ? finish.enamel : finish.tin

  function mapFace(geo: T.BufferGeometry, area: Slot) {
    const [x, y, w, h] = area
    const { position, uv } = geo.attributes
    for (let i = 0; i < position.count; i++) {
      // The last strip of the sheet is bare dark metal for the back and returns.
      // ExtrudeGeometry has flat normals per triangle. Keep each bevel triangle
      // entirely on the painted patch so it cannot sample other signs.
      if (geo.attributes.normal.getZ(i) <= 0) {
        uv.setXY(i, .5, 8 / finish.height)
        continue
      }
      const u = position.getX(i) / w + .5, v = .5 - position.getY(i) / h
      const sx = left + sw * x / width + .5 + u * (sw * w / width - 1)
      const sy = top + sh * y / height + .5 + v * (sh * h / height - 1)
      uv.setXY(i, sx / finish.width, 1 - sy / finish.height)
    }
  }

  if (cloth) {
    const sheet = new T.PlaneGeometry(width, height, 24, 5)
    const p = sheet.attributes.position
    mapFace(sheet, [0, 0, width, height])
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) / width, v = .5 - p.getY(i) / height
      const slack = Math.cos(Math.PI * u)
      p.setY(i, p.getY(i) - .018 * slack * v)
      p.setZ(i, .002 + v * slack * (.011 + .009 * Math.sin(24 * u + v)))
    }
    sheet.computeVertexNormals()
    group.add(new T.Mesh(sheet, finish.cloth))
    return
  }

  function plate(area: Slot, depth: number, offset: number, hex = false) {
    const [x, y, w, h] = area
    const bevel = Math.min(.005, depth * .25)
    const a = w / 2 - bevel, b = h / 2 - bevel
    const outline = hex
      ? Array.from({ length: 6 }, (_, i) => new T.Vector2(a * Math.cos(i * Math.PI / 3), b * Math.sin(i * Math.PI / 3)))
      : [new T.Vector2(-a, -b), new T.Vector2(a, -b), new T.Vector2(a, b), new T.Vector2(-a, b)]
    const geo = new T.ExtrudeGeometry(new T.Shape(outline), {
      depth: depth - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2,
    })
    mapFace(geo, area)
    const mesh = new T.Mesh(geo, paint)
    mesh.position.set(x + w / 2 - width / 2, height / 2 - y - h / 2, offset + bevel)
    group.add(mesh)
    if (hex) return
    // Match the four rust runs on weatherBoard's 224-unit canvas.
    const unit = Math.max(w, h) / 224
    for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
      const px = mesh.position.x + dx * (w / 2 - 9 * unit)
      const py = mesh.position.y + dy * (h / 2 - 8 * unit)
      const z = offset + depth + .0006
      rod(group, [px, py, z], [px, py, z + .005], .009, iron, 6)
    }
  }

  if (kind === 'tiles') {
    const step = height / count
    const back = new T.Mesh(new T.BoxGeometry(width, height, .027), new T.MeshStandardMaterial({ color: iron }))
    back.position.z = .0135
    group.add(back)
    for (let j = 0; j < count; j++) {
      plate([width * (1 - tileWidth) / 2, step * (j + (1 - tileHeight) / 2), width * tileWidth, step * tileHeight], .012, .028)
    }
  } else {
    plate([0, 0, width, height], .04, 0, kind === 'hex')
  }
}
