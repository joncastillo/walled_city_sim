import * as T from 'three'
import { random } from '../../../../../engine/objects'
import { noise } from '../../../../components/architecture/wall-decay/noise'

// The thin coat hanging below the back wall. Keep its coordinates local to the upper box
// so the cement grain continues over the join. The brown bed starts 4 mm behind the face.
export function brokenEdge(render: T.Mesh, width: number) {
  const r = random(1404)
  const { x: centre, y: middle, z: depth } = render.position
  const top = .55 - .00015 - middle, front = .868 - depth
  const points: number[] = [], uv: number[] = [], indices: number[] = []
  const shade: number[] = [], colours: number[] = [], shadowIndices: number[] = []
  const steps = Math.ceil((width - .008) / .005)

  for (let i = 0; i <= steps; i++) {
    const x = (width - .008) * (i / steps - .5), u = centre + x
    const drop = .007 + .11 * T.MathUtils.smoothstep(noise(u * 6.5, 3), .35, .8)
      + .024 * noise(u * 22, 5) + .012 * noise(u * 60, 9) + .006 * r()
    const bottom = top - drop
    // Thin flakes lose more of their face. A blunt lip projects further and shades more of the bed.
    const loss = .7 * noise(u * 39, 8) + .3 * r()
    const recess = .0002 + .0019 * loss
    const bevel = .001 + .003 * loss + .001 * r()
    const back = front + .0037
    const profile = [
      [top, front], [bottom + bevel, front + .0003 * loss],
      [bottom, front + recess], [bottom + .0006, back], [top, back],
    ]
    const count = profile.length, start = i * count
    for (const [y, z] of profile) {
      points.push(x, y, z)
      uv.push(.5 - x / width, (y - top) / 2.45)
    }
    if (i > 0) {
      for (let j = 0; j < count; j++) {
        const a = start + j, b = start + (j + 1) % count
        indices.push(a - count, a, b, a - count, b, b - count)
      }
    }
    if (i === 0 || i === steps) {
      for (let j = 0; j < count - 2; j++) {
        const a = start + j, end = start + count - 1
        if (i === 0) indices.push(end, a, a + 1)
        else indices.push(end, a + 1, a)
      }
    }

    // Short contact shadow with a softer outer falloff, just ahead of the grime.
    const reach = .006 + .011 * (1 - loss)
    for (const [offset, alpha] of [[0, .76 - .22 * loss], [reach * .24, .26], [reach, 0]]) {
      shade.push(x, bottom - offset, .867 - depth)
      colours.push(.012, .008, .005, alpha)
    }
    if (i > 0) for (const a of [3 * i, 3 * i + 1]) {
      shadowIndices.push(a - 3, a, a + 1, a - 3, a + 1, a - 2)
    }
  }

  const coat = new T.BufferGeometry()
  coat.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  coat.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  coat.setIndex(indices)
  // Separate the facets so the underside does not round off the flat wall above it.
  const chipped = coat.toNonIndexed()
  chipped.computeVertexNormals()
  const skirt = new T.Mesh(chipped, render.material)
  skirt.position.copy(render.position)

  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(shade, 3))
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 4))
  geometry.setIndex(shadowIndices)
  geometry.computeVertexNormals()
  const shadow = new T.Mesh(geometry, new T.MeshStandardMaterial({
    vertexColors: true, transparent: true, depthWrite: false, roughness: 1,
  }))
  shadow.position.copy(render.position)
  return [skirt, shadow]
}
