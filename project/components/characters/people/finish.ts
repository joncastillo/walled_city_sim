import * as T from 'three'
import vestShoulders from './vest-shoulders.json'
import type { Joint } from './skeleton'

// Optional finishes for a figure seen close: bare forearms in the figure's own skin colour, and dark leather shoes.

// The mean colour of the figure's hands, read from its limb picture, in linear light.
export function handTone(geometry: T.BufferGeometry, map: T.Texture, joints: Joint[]) {
  const image = map.image as CanvasImageSource & { width: number, height: number }
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d', { willReadFrequently: true })!
  c.drawImage(image, 0, 0, 256, 256)
  const pixels = c.getImageData(0, 0, 256, 256).data
  const { uv, skinIndex, skinWeight } = geometry.attributes, sum = [0, 0, 0]
  let count = 0
  const wrap = (v: number) => Math.min(255, Math.floor((v - Math.floor(v)) * 256))
  for (let i = 0; i < uv.count; i++) {
    let held = 0
    for (let k = 0; k < 4; k++) if (/^(hand|grip|thumb0)/.test(joints[skinIndex.getComponent(i, k)] ?? '')) held += skinWeight.getComponent(i, k)
    if (held < .7) continue
    const at = (wrap(map.flipY ? 1 - uv.getY(i) : uv.getY(i)) * 256 + wrap(uv.getX(i))) * 4
    for (let k = 0; k < 3; k++) sum[k] += pixels[at + k]
    count++
  }
  return count ? new T.Color().setRGB(sum[0] / count / 255, sum[1] / count / 255, sum[2] / count / 255, T.SRGBColorSpace) : null
}

// Paint whatever lies below the ankle as polished, creased leather with a darker welt along the sole.
export function leatherShoes(material: T.MeshPhysicalMaterial, color: string) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey(), tone = new T.Color(color)
  material.customProgramCacheKey = () => key + '-shoes'
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer)
    shader.uniforms.leather = { value: tone }
    shader.vertexShader = 'varying vec3 foot;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfoot = position;')
    shader.fragmentShader = 'varying vec3 foot; uniform vec3 leather;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        float shod = 1.0 - smoothstep(.082, .09, foot.y);
        float grain = fract(sin(dot(floor(foot * 900.0), vec3(12.99, 78.23, 37.71))) * 43758.55);
        float crease = smoothstep(.75, 1.0, sin(foot.z * 260.0 + sin(foot.x * 190.0)));
        diffuseColor.rgb = mix(diffuseColor.rgb, leather * (.86 + .28 * grain) * (foot.y < .022 ? .45 : 1.0 + crease * .5), shod);
        roughnessFactor = mix(roughnessFactor, foot.y < .022 ? .85 : .38 + .2 * grain, shod);`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= 1.0 - shod;')
  }
}

// A shirt painted as a singlet leaves its collar and sleeve rolls standing on what is now bare skin. Press the collar
// to the neck and draw each sleeve in to the shape of an arm.
export function barePressed(source: T.BufferGeometry, joints: Joint[], rest: Map<Joint, T.Vector3>, vest?: 'shorts' | 'trousers') {
  const geometry = source.clone()
  const { position, skinIndex, skinWeight } = geometry.attributes
  const p = new T.Vector3(), on = new T.Vector3(), line = new T.Line3(), neck = rest.get('neck')!
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    let arm = 0, side = 'L'
    for (let k = 0; k < 4; k++) {
      const joint = joints[skinIndex.getComponent(i, k)]
      if (joint && /^(arm|elbow|hand)/.test(joint)) { arm += skinWeight.getComponent(i, k); side = joint.slice(-1) }
    }
    if (arm > .6) {
      // Nearest point on shoulder to elbow, or elbow to wrist, and the girth an arm has there.
      const shoulder = rest.get(`arm${side}` as Joint)!, elbow = rest.get(`elbow${side}` as Joint)!, hand = rest.get(`hand${side}` as Joint)!
      let best = Infinity, girth = 0, pull = 0
      for (const [from, to, a, b] of [[shoulder, elbow, .056, .037], [elbow, hand, .042, .027]] as const) {
        line.set(from, to)
        const t = line.closestPointToPointParameter(p, true), q = line.at(t, new T.Vector3()), far = q.distanceTo(p)
        if (far < best) {
          best = far; on.copy(q)
          const lower = from === elbow
          girth = lower ? T.MathUtils.lerp(a, b, T.MathUtils.smoothstep(t, .2, 1)) : T.MathUtils.lerp(a, b, t)
          // The shoulder keeps its own shape.
          pull = lower ? (t > .93 ? 0 : .9) : .85 * T.MathUtils.smoothstep(t, .2, .55)
        }
      }
      p.sub(on).setLength(T.MathUtils.lerp(best, girth, pull)).add(on)
      position.setXYZ(i, p.x, p.y, p.z)
    } else if (p.y > neck.y - .005) {
      const x = p.x - neck.x, z = p.z - neck.z, far = Math.hypot(x, z)
      if (far > .056) position.setXYZ(i, neck.x + x / far * .056, p.y - (p.y - neck.y + .005) * .5, neck.z + z / far * .056)
    }
  }
  if (vest) {
    // The work shirts use the same porter template. Coordinates from
    // tools/faces/vest_shoulders.py are in tenths of a millimetre.
    const cut = geometry.attributes.tailor, vestHeight = vest === 'shorts' ? 1.74 : 1.68
    for (const [i, x, y, z] of vestShoulders) {
      position.setXYZ(i, x / 10000, y / 10000, z / 10000)
      cut.setXYZ(i, Math.abs(x) / 10000, y / (10000 * vestHeight), z / 10000)
    }
  }
  geometry.computeVertexNormals()
  return geometry
}

// Some cast shirts and both shoes share one material. Strip only the
// shirt, then close the narrow split across the vamp where the two
// differently simplified surfaces meet. Both halves follow the ankle.
export function removeShirt(model: T.Group, shirt: T.SkinnedMesh) {
  const { position } = shirt.geometry.attributes, faces = shirt.geometry.index?.array
  const panels: number[] = []
  if (faces) for (let i = 0; i < faces.length; i += 3) {
    const a = faces[i], b = faces[i + 1], c = faces[i + 2]
    if (Math.max(position.getY(a), position.getY(b), position.getY(c)) < .15) panels.push(a, b, c)
  }
  if (!panels.length) {
    model.remove(shirt)
    return
  }
  const limbs = model.getObjectByName(shirt.name.slice(0, -3) + 'Limbs')
  shirt.name = 'shoePanels'
  shirt.geometry = shirt.geometry.clone().setIndex(panels)
  if (!(limbs instanceof T.SkinnedMesh)) return
  const inside = limbs.geometry.attributes.position, outside = shirt.geometry.attributes.position
  const low: number[] = []
  for (let i = 0; i < inside.count; i++) if (inside.getY(i) < .075) low.push(i)
  const a = new T.Vector3(), b = new T.Vector3()
  for (const i of new Set(panels)) {
    if (outside.getY(i) >= .072) continue
    a.fromBufferAttribute(outside, i)
    let distance = .003 ** 2
    for (const j of low) {
      const d = b.fromBufferAttribute(inside, j).distanceToSquared(a)
      if (d >= distance) continue
      distance = d
      outside.setXYZ(i, b.x, b.y, b.z)
      if (!d) break
    }
  }
}
