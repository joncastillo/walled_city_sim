import * as T from 'three'
import type { Person } from '.'
import { workClothes } from './work-clothes'
import { childProfile } from './children'
import { handTone } from './finish'
import type { Joint } from './skeleton'
import { canvasMap } from '../../../materials/canvas-map'
import { random } from '../../../../engine/objects'

// Summer street clothes added to a standing figure before it is posed: printed shirts, shorts with bare legs under
// a sleeved shirt, and skirts. The cast's clothes are plain, so prints are worked into the shirt's own shader from
// where each point lies on the unposed body, and stay put on the cloth when the figure moves.
export type Print = 'plaid' | 'stripe' | 'floral' | 'smallFloral' | 'bands'
const prints: Record<Print, string> = {
  plaid: 'float a = step(.62, fract(q.x * 24.0)), b = step(.62, fract(q.y * 24.0)); diffuseColor.rgb *= 1.0 - .2 * a - .2 * b; diffuseColor.r *= 1.0 - .12 * step(.9, fract(q.y * 8.5));',
  stripe: 'diffuseColor.rgb *= 1.0 - .34 * step(.55, fract(q.x * 46.0));',
  smallFloral: `
    vec2 cloth = q.xy * 31.0;
    cloth.x += .42 * step(1.0, mod(floor(cloth.y), 2.0));
    vec2 petal = fract(cloth) - .5;
    float angle = atan(petal.y, petal.x);
    float d = length(petal) + .094 * sin(angle * 5.0);
    float edge = max(.024, fwidth(d));
    float flower = 1.0 - smoothstep(.23 - edge, .23 + edge, d);
    vec3 dye = mix(vec3(.36, .392, .37), vec3(.50, .482, .386),
      .5 + .5 * sin(floor(cloth.y) * 1.7 + floor(cloth.x) * 2.3));
    diffuseColor.rgb = mix(diffuseColor.rgb, dye, .87 * flower);
    diffuseColor.rgb *= 1.0 - .29 * flower * (1.0 - smoothstep(.048, .082, length(petal)));
  `,
  bands: 'diffuseColor.rgb *= 1.0 - .72 * step(.56, fract(q.y * 19.0));',
  floral: 'vec2 c = vec2(q.x, q.y) * 19.0; c.x += .5 * step(1.0, mod(c.y, 2.0)); vec2 f = fract(c) - .5; float d = length(f) + .12 * sin(atan(f.y, f.x) * 5.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.72, .7, .64), step(d, .3)); diffuseColor.rgb *= 1.0 - .3 * step(d, .09);',
}

function parts(body: Person, slot: 'Top' | 'Bottom') {
  const found: T.SkinnedMesh[] = []
  body.model.traverse(part => { if (part instanceof T.SkinnedMesh && part.name.endsWith(slot)) found.push(part) })
  return found
}

export function printed(body: Person, print: Print) {
  for (const mesh of parts(body, 'Top')) {
    const material = mesh.material as T.MeshPhysicalMaterial
    const before = material.onBeforeCompile, key = material.customProgramCacheKey()
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer)
      shader.vertexShader = 'varying vec3 vPrint;\n' + shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPrint = position;')
      // A fitted blouse carries its dye in the vertices. Print after
      // that dye has been applied, so the petals remain pale on blue.
      const layer = material.vertexColors ? '#include <color_fragment>' : '#include <map_fragment>'
      shader.fragmentShader = 'varying vec3 vPrint;\n' + shader.fragmentShader.replace(layer, layer + `
        { vec3 q = vPrint; ${prints[print]} }`)
    }
    material.customProgramCacheKey = () => key + 'print-' + print
  }
}

// The figure's own skin, so bared legs match the hands.
function hands(body: Person) {
  let tone: T.Color | null = null
  body.model.traverse(part => {
    if (!(part instanceof T.SkinnedMesh) || !part.name.endsWith('Limbs')) return
    const { map, color } = part.material as T.MeshPhysicalMaterial
    if (map) {
      tone = handTone(part.geometry, map, part.skeleton.bones.map(b => b.name.slice(b.name.lastIndexOf('_') + 1) as Joint))
      if (part.name === 'boyLimbs') tone?.multiply(color)
    }
  })
  // The trousers carry none of the soft fill the arms have, so the tone is lifted to meet them.
  return (tone ?? new T.Color('#b27e5e')).multiplyScalar(1.3)
}

// White cotton in the sun stays white: the cast's shirt pictures are mid grey, so a pale shirt is lifted.
export function brightShirt(body: Person) {
  for (const mesh of parts(body, 'Top')) {
    const { color } = mesh.material as T.MeshPhysicalMaterial
    if (color.r > .5 && color.g > .5) color.multiplyScalar(1.55)
  }
}

// Shorts under an ordinary shirt: the trousers are cut above the knee and the calf narrowed to bare skin.
export function shorts(body: Person, skin = hands(body)) {
  const face = body.model.getObjectByName('boyHead')?.userData.face
  const child = face ? childProfile(face) : undefined
  const boyLegs = !child ? undefined : child.trainers ? 'socks' : 'bare'
  for (const mesh of parts(body, 'Bottom')) {
    const material = mesh.material as T.MeshPhysicalMaterial
    mesh.geometry = workClothes(mesh.geometry, material, true, { tone: skin, childHeight: child?.height, boyLegs })
  }
}

let weave: T.Texture | undefined
function cotton() {
  return weave ??= canvasMap(128, 128, c => {
    const r = random(808)
    c.fillStyle = '#d8d6d0'; c.fillRect(0, 0, 128, 128)
    for (let i = 0; i < 128; i += 2) { c.fillStyle = 'rgba(40,34,26,.12)'; c.fillRect(i, 0, 1, 128); c.fillRect(0, i, 128, 1) }
    for (let i = 0; i < 160; i++) { c.fillStyle = r() < .5 ? 'rgba(60,45,25,.1)' : 'rgba(255,250,235,.16)'; c.fillRect(r() * 128, r() * 128, 2 + r() * 6, 2 + r() * 5) }
  })
}

// A gathered skirt from the waist to the knee, hung from the hips. The legs below it are bared to match. Put it on
// before posing; the hem is cut wide enough to clear a walking step.
export function skirt(body: Person, color: string, skin = hands(body), long = .5) {
  shorts(body, skin)
  const { model, bones } = body
  model.updateMatrixWorld(true)
  const waist = model.worldToLocal(bones.hips.getWorldPosition(new T.Vector3())).y + .09
  const around = 48, down = 8, position: number[] = [], uv: number[] = [], index: number[] = []
  for (let j = 0; j <= down; j++) {
    const t = j / down, spread = Math.pow(t, .7)
    for (let i = 0; i <= around; i++) {
      const a = i / around * Math.PI * 2, fold = 1 + .06 * t * Math.sin(a * 11) + .025 * t * Math.sin(a * 5 + 2)
      position.push(Math.sin(a) * (.147 + .085 * spread) * fold, waist - long * t, Math.cos(a) * (.118 + .09 * spread) * fold + .006)
      uv.push(i / around * 4, t * 2)
      if (i && j) { const q = j * (around + 1) + i; index.push(q - around - 2, q - 1, q - around - 1, q - around - 1, q - 1, q) }
    }
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  const map = cotton()
  map.wrapS = map.wrapT = T.RepeatWrapping
  const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color, map, roughness: .9, side: T.DoubleSide }))
  mesh.name = 'skirt'
  const band = new T.Mesh(new T.TorusGeometry(.147, .007, 6, 40).rotateX(Math.PI / 2).scale(1, 1, .81).translate(0, waist, .006), mesh.material)
  for (const piece of [mesh, band]) { model.add(piece); piece.updateMatrixWorld(true); bones.hips.attach(piece) }
}
