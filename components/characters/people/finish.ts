import * as T from 'three'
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
    for (let k = 0; k < 4; k++) if (/^(hand|grip)/.test(joints[skinIndex.getComponent(i, k)] ?? '')) held += skinWeight.getComponent(i, k)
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
