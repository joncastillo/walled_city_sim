import * as T from 'three'
import necklines from './necklines.json'

// The shirt and neck are open surfaces. Even a good portrait can leave
// daylight between them when the chin lifts. Join their actual boundary
// edges with a narrow strip. The shirt end follows the shirt weights,
// the neck end follows the head, including after a close-up has loaded.
// tools/faces/necklines.py records negative indices for shirt vertices.
type Ring = { head: number, shirt: number, triangles: number[][] }
export function neckline(head: T.Mesh, underJacket = false) {
  if (!(head instanceof T.SkinnedMesh) || !head.parent) return
  const name = head.name.slice(0, -4)
  const ring = (necklines as Record<string, Ring>)[name]
  const shirt = head.parent.getObjectByName(name + 'Top')
  if (!ring || !(shirt instanceof T.SkinnedMesh) || ring.head !== head.geometry.attributes.position.count ||
      ring.shirt !== shirt.geometry.attributes.position.count) return

  const skin = head.material as T.MeshPhysicalMaterial
  const finish = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: skin.roughness })
  const geometry = new T.BufferGeometry()
  geometry.userData.live = true
  const size = ring.triangles.length * 3
  const points = new T.BufferAttribute(new Float32Array(size * 3), 3)
  const normal = new T.BufferAttribute(new Float32Array(size * 3), 3)
  const uv = new T.BufferAttribute(new Float32Array(size * 2), 2)
  const joints = new T.BufferAttribute(new Uint16Array(size * 4), 4)
  const weights = new T.BufferAttribute(new Float32Array(size * 4), 4)
  geometry.setAttribute('position', points).setAttribute('normal', normal).setAttribute('uv', uv)
  geometry.setAttribute('skinIndex', joints).setAttribute('skinWeight', weights)
  const chest = (shirt.material as T.Material).userData.chest as T.Color | undefined
  if (chest) {
    const weight = ring.triangles.flat().map(i => i < 0 ? 1 : 0)
    geometry.setAttribute('join', new T.Float32BufferAttribute(weight, 1))
    finish.onBeforeCompile = shader => {
      shader.uniforms.chest = { value: chest }
      shader.vertexShader = 'attribute float join; varying float collar;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n collar = join;')
      shader.fragmentShader = 'uniform vec3 chest; varying float collar;\n' + shader.fragmentShader
        .replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, chest, collar);')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= 1. - collar;')
    }
  }
  const seam = new T.SkinnedMesh(geometry, finish)
  seam.name = name + 'Neckline'
  seam.bind(head.skeleton, head.bindMatrix)
  seam.frustumCulled = false
  head.parent.add(seam)

  const cloth = shirt.geometry.attributes
  let ready = false
  function fit() {
    finish.color.copy(skin.color)
    finish.emissive.copy(skin.emissive)
    finish.emissiveMap = skin.emissiveMap
    finish.map = skin.map
    finish.needsUpdate = true
    const neck = head.geometry.attributes
    let offset = 0
    for (const triangle of ring.triangles) {
      const edge = triangle.find(index => index >= 0)!
      for (const index of triangle) {
        const attr = index < 0 ? cloth : neck
        const source = index < 0 ? ~index : index
        const shade = index < 0 ? edge : source
        const p = attr.position
        // A replacement coat has a lower, narrower opening than the
        // original shirt. Carry the nape underneath its turned collar.
        if (index < 0 && underJacket) {
          if (!ready) points.setXYZ(offset, .78 * p.getX(source), p.getY(source) - .045, .78 * p.getZ(source) + .0022)
        } else if (index >= 0 || !ready) points.setXYZ(offset, p.getX(source), p.getY(source), p.getZ(source))
        if (!ready) {
          const ids = attr.skinIndex, blend = attr.skinWeight
          joints.setXYZW(offset, ids.getX(source), ids.getY(source), ids.getZ(source), ids.getW(source))
          weights.setXYZW(offset, blend.getX(source), blend.getY(source), blend.getZ(source), blend.getW(source))
        }
        uv.setXY(offset, neck.uv.getX(shade), neck.uv.getY(shade))
        if (index < 0 && chest) {
          if (!ready) normal.setXYZ(offset, cloth.normal.getX(source), cloth.normal.getY(source), cloth.normal.getZ(source))
        } else normal.setXYZ(offset, neck.normal.getX(shade), neck.normal.getY(shade), neck.normal.getZ(shade))
        offset++
      }
    }
    points.needsUpdate = uv.needsUpdate = normal.needsUpdate = true
    ready = true
  }
  fit()
  return fit
}

// The stock tops end below the collarbone. A buttoned coat ends higher,
// so the low, flared part of the neck mesh needs to sit inside the coat.
// Keep the crown and the separate hair islands in their original shape.
export function tuckCollar(geometry: T.BufferGeometry, clerk: boolean) {
  const { position, uv } = geometry.attributes
  const top = clerk ? 1.465 : 1.333
  const centre = clerk ? .011 : .063
  for (let i = 0; i < position.count; i++) {
    const y = position.getY(i)
    if (y > top + .032 || (!clerk && (uv.getY(i) < .585 || uv.getY(i) > .707))) continue
    const x = position.getX(i), z = position.getZ(i) - centre
    const radius = Math.hypot(x, z)
    if (radius <= .045) continue
    const w = 1 - T.MathUtils.smoothstep(y, top - .007, top + .032)
    const scale = T.MathUtils.lerp(1, .045 / radius, w)
    position.setXYZ(i, scale * x, y, centre + scale * z)
  }
}
